globalThis.TextEncoder??=class{encoding='utf-8';encode(text=''){return new Uint8Array(native.encode(String(text)));}};
globalThis.TextDecoder??=class{
  constructor(name='utf-8'){this.encoding=String(name).toLowerCase();if(!native.knows(this.encoding))throw new RangeError('Unknown encoding');}
  decode(bytes){if(!bytes)return '';const view=bytes instanceof ArrayBuffer?new Uint8Array(bytes):new Uint8Array(bytes.buffer,bytes.byteOffset,bytes.byteLength);return native.decode(view.slice().buffer,this.encoding).replace(/^\ufeff/,'');}
};
// The address reader only asks whether a value is one of these. On the phone nothing ever is.
globalThis.SharedArrayBuffer??=class{get byteLength(){throw new TypeError('Not shared');}get growable(){throw new TypeError('Not shared');}};
