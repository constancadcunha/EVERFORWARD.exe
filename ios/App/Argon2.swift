import Foundation

/// Argon2id with one lane (RFC 9106), because iOS has no password hash of its own that matches the one on the computer.
enum Argon2 {
    private static let start: [UInt64] = [0x6a09e667f3bcc908, 0xbb67ae8584caa73b, 0x3c6ef372fe94f82b, 0xa54ff53a5f1d36f1, 0x510e527fade682d1, 0x9b05688c2b3e6c1f, 0x1f83d9abfb41bd6b, 0x5be0cd19137e2179]
    private static let order: [[Int]] = [
        [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], [14, 10, 4, 8, 9, 15, 13, 6, 1, 12, 0, 2, 11, 7, 5, 3],
        [11, 8, 12, 0, 5, 2, 15, 13, 10, 14, 3, 6, 7, 1, 9, 4], [7, 9, 3, 1, 13, 12, 11, 14, 2, 6, 5, 10, 4, 0, 15, 8],
        [9, 0, 5, 7, 2, 4, 10, 15, 14, 1, 11, 12, 6, 8, 3, 13], [2, 12, 6, 10, 0, 11, 8, 3, 4, 13, 7, 5, 15, 14, 1, 9],
        [12, 5, 1, 15, 14, 13, 4, 10, 0, 7, 6, 3, 9, 2, 8, 11], [13, 11, 7, 14, 12, 1, 3, 9, 5, 0, 15, 4, 8, 6, 2, 10],
        [6, 15, 14, 9, 11, 3, 0, 8, 12, 2, 13, 7, 1, 4, 10, 5], [10, 2, 8, 4, 7, 6, 1, 5, 15, 11, 9, 14, 3, 12, 13, 0]
    ]

    static func blake2b(_ input: [UInt8], _ length: Int) -> [UInt8] {
        var state = start
        state[0] ^= 0x01010000 ^ UInt64(length)
        var offset = 0
        repeat {
            let size = min(128, input.count - offset), last = offset + size == input.count
            var words = [UInt64](repeating: 0, count: 16)
            for index in 0..<size { words[index / 8] |= UInt64(input[offset + index]) << UInt64(8 * (index % 8)) }
            offset += size
            var v = state + start
            v[12] ^= UInt64(offset)
            if last { v[14] = ~v[14] }
            func mix(_ a: Int, _ b: Int, _ c: Int, _ d: Int, _ x: UInt64, _ y: UInt64) {
                v[a] = v[a] &+ v[b] &+ x; v[d] = turn(v[d] ^ v[a], 32); v[c] = v[c] &+ v[d]; v[b] = turn(v[b] ^ v[c], 24)
                v[a] = v[a] &+ v[b] &+ y; v[d] = turn(v[d] ^ v[a], 16); v[c] = v[c] &+ v[d]; v[b] = turn(v[b] ^ v[c], 63)
            }
            for round in 0..<12 {
                let s = order[round % 10]
                mix(0, 4, 8, 12, words[s[0]], words[s[1]]); mix(1, 5, 9, 13, words[s[2]], words[s[3]])
                mix(2, 6, 10, 14, words[s[4]], words[s[5]]); mix(3, 7, 11, 15, words[s[6]], words[s[7]])
                mix(0, 5, 10, 15, words[s[8]], words[s[9]]); mix(1, 6, 11, 12, words[s[10]], words[s[11]])
                mix(2, 7, 8, 13, words[s[12]], words[s[13]]); mix(3, 4, 9, 14, words[s[14]], words[s[15]])
            }
            for index in 0..<8 { state[index] ^= v[index] ^ v[index + 8] }
        } while offset < input.count
        return Array(state.flatMap(bytes).prefix(length))
    }

    private static func long(_ input: [UInt8], _ length: Int) -> [UInt8] {
        let full = bytes(UInt32(length)) + input
        if length <= 64 { return blake2b(full, length) }
        var part = blake2b(full, 64), result = Array(part.prefix(32))
        while length - result.count > 64 { part = blake2b(part, 64); result += part.prefix(32) }
        return result + blake2b(part, length - result.count)
    }

    private static func bytes<T: FixedWidthInteger>(_ value: T) -> [UInt8] { withUnsafeBytes(of: value.littleEndian, Array.init) }
    @inline(__always) private static func turn(_ value: UInt64, _ by: UInt64) -> UInt64 { (value >> by) | (value << (64 - by)) }

    private typealias Block = UnsafeMutablePointer<UInt64>

    @inline(__always) private static func half(_ p: Block, _ a: Int, _ b: Int, _ c: Int, _ d: Int, _ r1: UInt64, _ r2: UInt64) {
        p[a] = p[a] &+ p[b] &+ 2 &* (p[a] & 0xffffffff) &* (p[b] & 0xffffffff)
        p[d] = turn(p[d] ^ p[a], r1)
        p[c] = p[c] &+ p[d] &+ 2 &* (p[c] & 0xffffffff) &* (p[d] & 0xffffffff)
        p[b] = turn(p[b] ^ p[c], r2)
    }
    @inline(__always) private static func quarter(_ p: Block, _ a: Int, _ b: Int, _ c: Int, _ d: Int) { half(p, a, b, c, d, 32, 24); half(p, a, b, c, d, 16, 63) }
    @inline(__always) private static func permute(_ p: Block, _ at: Int, _ step: Int, _ pair: Int) {
        @inline(__always) func i(_ n: Int) -> Int { at + (n / 2) * step + (n % 2) * pair }
        quarter(p, i(0), i(4), i(8), i(12)); quarter(p, i(1), i(5), i(9), i(13)); quarter(p, i(2), i(6), i(10), i(14)); quarter(p, i(3), i(7), i(11), i(15))
        quarter(p, i(0), i(5), i(10), i(15)); quarter(p, i(1), i(6), i(11), i(12)); quarter(p, i(2), i(7), i(8), i(13)); quarter(p, i(3), i(4), i(9), i(14))
    }
    /// Mixes two blocks into a third. From the second pass on, the old contents stay part of the result.
    private static func fill(_ x: Block, _ y: Block, _ out: Block, _ work: Block, keep: Bool) {
        for i in 0..<128 { let value = x[i] ^ y[i]; work[i] = value; out[i] = keep ? out[i] ^ value : value }
        for row in 0..<8 { permute(work, row * 16, 2, 1) }
        for column in 0..<8 { permute(work, column * 2, 16, 1) }
        for i in 0..<128 { out[i] ^= work[i] }
    }

    static func id(password: [UInt8], salt: [UInt8], memory: Int, passes: Int, length: Int) -> [UInt8] {
        let blocks = max(8, memory / 4 * 4), segment = blocks / 4
        var first: [UInt8] = []
        for value in [1, length, memory, passes, 0x13, 2] { first += bytes(UInt32(value)) }
        for part in [password, salt, [], []] { first += bytes(UInt32(part.count)) + part }
        let seed = blake2b(first, 64)
        let all = Block.allocate(capacity: blocks * 128), work = Block.allocate(capacity: 128 * 4)
        all.initialize(repeating: 0, count: blocks * 128); work.initialize(repeating: 0, count: 128 * 4)
        defer { all.update(repeating: 0, count: blocks * 128); all.deallocate(); work.deallocate() }
        for index in 0..<2 {
            let bytes = long(seed + Self.bytes(UInt32(index)) + Self.bytes(UInt32(0)), 1024)
            bytes.withUnsafeBytes { raw in for word in 0..<128 { all[index * 128 + word] = UInt64(littleEndian: raw.loadUnaligned(fromByteOffset: word * 8, as: UInt64.self)) } }
        }
        let zero = work + 128, input = work + 256, addresses = work + 384
        for pass in 0..<passes {
            for slice in 0..<4 {
                // The first half of the first pass reads memory in an order that says nothing about the password.
                let blind = pass == 0 && slice < 2
                if blind {
                    input.update(repeating: 0, count: 128)
                    input[0] = UInt64(pass); input[2] = UInt64(slice); input[3] = UInt64(blocks); input[4] = UInt64(passes); input[5] = 2
                }
                for index in 0..<segment {
                    if blind, index % 128 == 0 { input[6] += 1; fill(zero, input, addresses, work, keep: false); fill(zero, addresses, addresses, work, keep: false) }
                    let here = slice * segment + index
                    if pass == 0 && here < 2 { continue }
                    let previous = here == 0 ? blocks - 1 : here - 1
                    let random = blind ? addresses[index % 128] : all[previous * 128]
                    let area = pass == 0 ? here - 1 : blocks - segment + index - 1
                    let j = random & 0xffffffff, x = (j * j) >> 32, relative = area - 1 - Int((UInt64(area) * x) >> 32)
                    let origin = pass == 0 || slice == 3 ? 0 : (slice + 1) * segment
                    fill(all + previous * 128, all + ((origin + relative) % blocks) * 128, all + here * 128, work, keep: pass > 0)
                }
            }
        }
        return long((0..<128).flatMap { bytes(all[(blocks - 1) * 128 + $0]) }, length)
    }
}
