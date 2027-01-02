import CryptoKit
import Foundation
import JavaScriptCore
import SQLite3

/// Where an answer goes as it is being written. Called on the engine's own thread.
protocol Answering: AnyObject {
    func begin(status: Int, headers: [String: String])
    func part(_ data: Data)
    func file(status: Int, headers: [String: String], path: String)
    func finish()
}

/// Runs the workspace itself on this phone: the same program the computer runs, with iOS in place of Node.
final class Engine: NSObject {
    static let shared = Engine()
    static let folder = URL.applicationSupportDirectory.appending(path: "Workspace")
    var changed: () -> Void = {}

    private var thread: Thread!
    private var loop: CFRunLoop!
    private var context: JSContext!
    private var program: JSValue!
    private var timers: [Int: Timer] = [:]
    private var waiting: [Int: Answering] = [:]
    private var databases: [Database] = []
    private var count = 0
    private(set) var failure: String?

    private override init() {
        super.init()
        let ready = DispatchSemaphore(value: 0)
        thread = Thread { [unowned self] in
            loop = CFRunLoopGetCurrent()
            RunLoop.current.add(Port(), forMode: .default)
            begin()
            ready.signal()
            while true { autoreleasepool { _ = RunLoop.current.run(mode: .default, before: .distantFuture) } }
        }
        thread.stackSize = 8 << 20
        thread.qualityOfService = .userInitiated
        thread.start()
        ready.wait()
    }

    func perform(_ work: @escaping () -> Void) {
        CFRunLoopPerformBlock(loop, CFRunLoopMode.defaultMode.rawValue) { autoreleasepool(invoking: work) }
        CFRunLoopWakeUp(loop)
    }

    func ask(_ method: String, _ address: String, headers: [String: String], body: Data?, answer: Answering) {
        perform { [self] in
            guard program != nil else {
                answer.begin(status: 500, headers: ["content-type": "application/json"])
                answer.part(Data(#"{"error":"The workspace could not start. Your records are still on this phone."}"#.utf8))
                return answer.finish()
            }
            count += 1
            waiting[count] = answer
            program.invokeMethod("handle", withArguments: [count, method, address, text(headers), body.map(buffer) ?? NSNull()])
        }
    }

    func wake() { perform { [self] in _ = program?.invokeMethod("wake", withArguments: []) } }

    // MARK: What the program can ask of the phone

    private func begin() {
        try? FileManager.default.createDirectory(at: Self.folder, withIntermediateDirectories: true)
        context = JSContext()
        context.exceptionHandler = { [weak self] _, error in
            let words = "\(error?.toString() ?? "") \(error?.objectForKeyedSubscript("stack")?.toString() ?? "")"
            self?.failure = words
            NSLog("EVERFORWARD engine: %@", words)
        }
        let native = JSValue(newObjectIn: context)!
        func offer(_ name: String, _ block: Any) { native.setObject(block, forKeyedSubscript: name as NSString) }

        native.setObject(["EVERFORWARD_PHONE": "1", "EVERFORWARD_ORIGIN": Pages.origin, "EVERFORWARD_DB": Self.folder.appending(path: "everforward.sqlite").path], forKeyedSubscript: "settings" as NSString)
        offer("log", { level, words in if level == "error" { NSLog("EVERFORWARD: %@", words) } } as @convention(block) (String, String) -> Void)
        offer("changed", { [weak self] in DispatchQueue.main.async { self?.changed() } } as @convention(block) () -> Void)
        offer("timer", { [weak self] id, wait, again in
            self?.timers[id] = Timer.scheduledTimer(withTimeInterval: max(0.001, wait / 1000), repeats: again) { [weak self] _ in
                if !again { self?.timers[id] = nil }
                _ = self?.program?.invokeMethod("fire", withArguments: [id])
            }
        } as @convention(block) (Int, Double, Bool) -> Void)
        offer("stopTimer", { [weak self] id in self?.timers.removeValue(forKey: id)?.invalidate() } as @convention(block) (Int) -> Void)

        offer("encode", { [unowned self] words in buffer(Data(words.utf8)) } as @convention(block) (String) -> JSValue)
        offer("decode", { [unowned self] value, name in Self.encoding(name).flatMap { String(data: bytes(value), encoding: $0) } ?? String(decoding: bytes(value), as: UTF8.self) } as @convention(block) (JSValue, String) -> String)
        offer("knows", { name in Self.encoding(name) != nil } as @convention(block) (String) -> Bool)
        offer("base64", { [unowned self] value in bytes(value).base64EncodedString() } as @convention(block) (JSValue) -> String)
        offer("fromBase64", { [unowned self] words in buffer(Data(base64Encoded: words, options: .ignoreUnknownCharacters) ?? Data()) } as @convention(block) (String) -> JSValue)
        offer("randomBytes", { [unowned self] size in
            var data = Data(count: size)
            let done = data.withUnsafeMutableBytes { SecRandomCopyBytes(kSecRandomDefault, size, $0.baseAddress!) }
            precondition(done == errSecSuccess)
            return buffer(data)
        } as @convention(block) (Int) -> JSValue)
        offer("sha256", { [unowned self] value in buffer(Data(SHA256.hash(data: bytes(value)))) } as @convention(block) (JSValue) -> JSValue)
        offer("argon2", { [unowned self] message, nonce, memory, passes, length, done in
            let password = [UInt8](bytes(message)), salt = [UInt8](bytes(nonce))
            DispatchQueue.global(qos: .userInitiated).async {
                let key = Data(Argon2.id(password: password, salt: salt, memory: memory, passes: passes, length: length))
                self.perform { done.call(withArguments: [self.buffer(key)]) }
            }
        } as @convention(block) (JSValue, JSValue, Int, Int, Int, JSValue) -> Void)

        offer("openDatabase", { [unowned self] path in
            guard let made = Database(path) else { return -1 }
            databases.append(made)
            return databases.count - 1
        } as @convention(block) (String) -> Int)
        offer("runSql", { [unowned self] handle, sql in databases[handle].run(sql) } as @convention(block) (Int, String) -> String)
        offer("sql", { [unowned self] handle, sql, values, all in databases[handle].ask(sql, values, all: all) } as @convention(block) (Int, String, String, Bool) -> String)

        let disk = FileManager.default
        offer("makeFolder", { path in (try? disk.createDirectory(atPath: path, withIntermediateDirectories: true)) != nil } as @convention(block) (String) -> Bool)
        offer("exists", { path in disk.fileExists(atPath: path) } as @convention(block) (String) -> Bool)
        offer("remove", { path in (try? disk.removeItem(atPath: path)) != nil } as @convention(block) (String) -> Bool)
        offer("move", { from, to in rename(from, to) == 0 } as @convention(block) (String, String) -> Bool)
        offer("readFile", { [unowned self] path in (try? Data(contentsOf: URL(filePath: path))).map(buffer) ?? JSValue(nullIn: context) } as @convention(block) (String) -> JSValue)
        offer("readHead", { [unowned self] path, size in
            guard let file = FileHandle(forReadingAtPath: path) else { return JSValue(nullIn: context) }
            defer { try? file.close() }
            return buffer((try? file.read(upToCount: size)) ?? Data())
        } as @convention(block) (String, Int) -> JSValue)
        offer("writeFile", { [unowned self] path, value, append in
            let data = bytes(value)
            if !append { return (try? data.write(to: URL(filePath: path))) != nil }
            guard let file = FileHandle(forWritingAtPath: path) else { return false }
            defer { try? file.close() }
            return (try? file.seekToEnd()) != nil && (try? file.write(contentsOf: data)) != nil
        } as @convention(block) (String, JSValue, Bool) -> Bool)

        offer("resolveHost", { [unowned self] host, done in
            DispatchQueue.global().async {
                let found = Network.addresses(of: host)
                self.perform { done.call(withArguments: [self.text(found)]) }
            }
        } as @convention(block) (String, JSValue) -> Void)
        offer("http", { [unowned self] request, body, done in
            let data = body.isNull || body.isUndefined ? nil : bytes(body)
            Network.shared.send(request, body: data) { head, bytes in
                self.perform { done.call(withArguments: [self.text(head), bytes.map(self.buffer) ?? NSNull()]) }
            }
        } as @convention(block) (String, JSValue, JSValue) -> Void)

        offer("answer", { [unowned self] id, status, headers in waiting[id]?.begin(status: status, headers: Self.headers(headers)) } as @convention(block) (Int, Int, String) -> Void)
        offer("answerPart", { [unowned self] id, value in waiting[id]?.part(value.isString ? Data(value.toString().utf8) : bytes(value)) } as @convention(block) (Int, JSValue) -> Void)
        offer("answerEnd", { [unowned self] id in waiting.removeValue(forKey: id)?.finish() } as @convention(block) (Int) -> Void)
        offer("answerFile", { [unowned self] id, status, headers, path in waiting.removeValue(forKey: id)?.file(status: status, headers: Self.headers(headers), path: path) } as @convention(block) (Int, Int, String, String) -> Void)
        context.setObject(native, forKeyedSubscript: "native" as NSString)

        guard let file = Bundle.main.url(forResource: "offline/engine", withExtension: "js"), let code = try? String(contentsOf: file, encoding: .utf8) else { failure = "The engine is missing."; return }
        context.evaluateScript(code, withSourceURL: file)
        if failure == nil { program = context.objectForKeyedSubscript("everforward") }
    }

    private static func encoding(_ name: String) -> String.Encoding? {
        let found = CFStringConvertIANACharSetNameToEncoding(name as CFString)
        return found == kCFStringEncodingInvalidId ? nil : String.Encoding(rawValue: CFStringConvertEncodingToNSStringEncoding(found))
    }
    private static func headers(_ text: String) -> [String: String] { (try? JSONSerialization.jsonObject(with: Data(text.utf8)) as? [String: String]) ?? [:] }
    private func text(_ value: Any) -> String { (try? JSONSerialization.data(withJSONObject: value)).map { String(decoding: $0, as: UTF8.self) } ?? "{}" }

    private func buffer(_ data: Data) -> JSValue {
        let memory = UnsafeMutableRawPointer.allocate(byteCount: max(1, data.count), alignment: 16)
        data.copyBytes(to: memory.assumingMemoryBound(to: UInt8.self), count: data.count)
        let made = JSObjectMakeArrayBufferWithBytesNoCopy(context.jsGlobalContextRef, memory, data.count, { pointer, _ in pointer?.deallocate() }, nil, nil)
        return JSValue(jsValueRef: made, in: context)
    }
    private func bytes(_ value: JSValue) -> Data {
        guard let object = JSValueToObject(context.jsGlobalContextRef, value.jsValueRef, nil),
              let start = JSObjectGetArrayBufferBytesPtr(context.jsGlobalContextRef, object, nil) else { return Data() }
        return Data(bytes: start, count: JSObjectGetArrayBufferByteLength(context.jsGlobalContextRef, object, nil))
    }
}

/// SQLite as it comes with iOS. Questions and answers travel as JSON, which the engine reads much faster than single values.
private final class Database {
    private var handle: OpaquePointer?
    private var prepared: [String: OpaquePointer] = [:]
    private static let copied = unsafeBitCast(-1, to: sqlite3_destructor_type.self)

    init?(_ path: String) {
        guard sqlite3_open_v2(path, &handle, SQLITE_OPEN_READWRITE | SQLITE_OPEN_CREATE | SQLITE_OPEN_FULLMUTEX, nil) == SQLITE_OK else { return nil }
    }
    private var problem: String { String(cString: sqlite3_errmsg(handle)) }

    func run(_ sql: String) -> String { sqlite3_exec(handle, sql, nil, nil, nil) == SQLITE_OK ? "" : problem }

    func ask(_ sql: String, _ values: String, all: Bool) -> String {
        func write(_ value: [String: Any]) -> String { (try? JSONSerialization.data(withJSONObject: value)).map { String(decoding: $0, as: UTF8.self) } ?? #"{"error":"The answer could not be written."}"# }
        var statement = prepared[sql]
        if statement == nil {
            guard sqlite3_prepare_v2(handle, sql, -1, &statement, nil) == SQLITE_OK else { return write(["error": problem]) }
            prepared[sql] = statement
        }
        defer { sqlite3_reset(statement); sqlite3_clear_bindings(statement) }
        let given = (try? JSONSerialization.jsonObject(with: Data(values.utf8), options: .fragmentsAllowed) as? [Any]) ?? []
        for (index, value) in given.enumerated() {
            let at = Int32(index + 1), done: Int32
            switch value {
            case let words as String:
                done = words.utf8.withContiguousStorageIfAvailable { sqlite3_bind_text(statement, at, UnsafeRawPointer($0.baseAddress)?.assumingMemoryBound(to: CChar.self) ?? UnsafePointer(bitPattern: 1), Int32($0.count), Self.copied) }
                    ?? sqlite3_bind_text(statement, at, words, Int32(words.utf8.count), Self.copied)
            case let number as NSNumber:
                done = CFNumberIsFloatType(number) ? sqlite3_bind_double(statement, at, number.doubleValue) : sqlite3_bind_int64(statement, at, number.int64Value)
            case let blob as [String: String]:
                let data = Data(base64Encoded: blob["bytes"] ?? "") ?? Data()
                done = data.isEmpty ? sqlite3_bind_zeroblob(statement, at, 0) : data.withUnsafeBytes { sqlite3_bind_blob(statement, at, $0.baseAddress, Int32(data.count), Self.copied) }
            default: done = sqlite3_bind_null(statement, at)
            }
            if done != SQLITE_OK { return write(["error": problem]) }
        }
        let before = sqlite3_total_changes64(handle), columns = sqlite3_column_count(statement)
        var rows: [[String: Any]] = []
        while true {
            let step = sqlite3_step(statement)
            if step == SQLITE_DONE { break }
            guard step == SQLITE_ROW else { return write(["error": problem]) }
            var row: [String: Any] = [:]
            for index in 0..<columns {
                let name = String(cString: sqlite3_column_name(statement, index))
                switch sqlite3_column_type(statement, index) {
                case SQLITE_INTEGER: row[name] = sqlite3_column_int64(statement, index)
                case SQLITE_FLOAT: row[name] = sqlite3_column_double(statement, index)
                case SQLITE_TEXT:
                    let length = Int(sqlite3_column_bytes(statement, index))
                    row[name] = String(decoding: UnsafeBufferPointer(start: sqlite3_column_text(statement, index), count: length), as: UTF8.self)
                case SQLITE_BLOB:
                    let length = Int(sqlite3_column_bytes(statement, index))
                    row[name] = ["bytes": length == 0 ? "" : Data(bytes: sqlite3_column_blob(statement, index), count: length).base64EncodedString()]
                default: row[name] = NSNull()
                }
            }
            rows.append(row)
            if !all { break }
        }
        let changes = sqlite3_total_changes64(handle) == before ? 0 : Int(sqlite3_changes64(handle))
        return write(["rows": rows, "changes": changes, "last": sqlite3_last_insert_rowid(handle)])
    }
}
