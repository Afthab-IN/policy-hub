import { describe, expect, it } from 'vitest';
import { canonicalJson, canonicalize, contentHash, shortHash } from './hash';
import { sha256Hex } from './sha256';

describe('sha256', () => {
  it('matches the NIST test vectors', () => {
    expect(sha256Hex('')).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    expect(sha256Hex('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    expect(sha256Hex('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq')).toBe(
      '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1',
    );
  });

  it('handles inputs around the 55/56/64 byte padding boundaries and multi-block messages', () => {
    expect(sha256Hex('a'.repeat(55))).toBe(
      '9f4390f8d30c2dd92ec9f095b65e2b9ae9b0a925a5258e241c9f1e910f734318',
    );
    expect(sha256Hex('a'.repeat(56))).toBe(
      'b35439a4ac6f0948b6d6f9e3c6af0f5f590ce20f1bde7090ef7970686ec6738a',
    );
    expect(sha256Hex('a'.repeat(64))).toBe(
      'ffe054fe7ae0cb6dc65c3af9b61d5209f439851db43d0ba5997337df154668eb',
    );
    expect(sha256Hex('a'.repeat(1000))).toBe(
      '41edece42d63e8d9bf515a9ba6932e1c20cbc9f5a5d134645adb5db1b9737ea3',
    );
  });

  it('hashes UTF-8 bytes, not UTF-16 code units', () => {
    // "é" is two bytes in UTF-8 (c3 a9). Reference value from shasum -a 256.
    expect(sha256Hex('\u00e9')).toBe('4a99557e4033c3539de2eb65472017cad5f9557f7a0625a09f1c3f6e2ba69c4c');
    expect(sha256Hex('Renée')).not.toBe(sha256Hex('Renee'));
  });
});

describe('content hash', () => {
  const text = '## Purpose\n\nLock your screen.\n';

  it('is the sha256 of the canonical text', () => {
    expect(contentHash(text)).toBe(sha256Hex(canonicalize(text)));
    expect(contentHash(text)).toMatch(/^[0-9a-f]{64}$/);
  });

  it('ignores line endings, trailing spaces, extra blank lines and the final newline', () => {
    const messy = '## Purpose  \r\n\r\n\r\n\r\nLock your screen.\t';
    expect(contentHash(messy)).toBe(contentHash(text));
  });

  it('treats composed and decomposed accents as the same text', () => {
    expect(contentHash('Ren\u00e9e')).toBe(contentHash('Rene\u0301e'));
  });

  it('changes when any visible character changes', () => {
    expect(contentHash(text.replace('Lock', 'lock'))).not.toBe(contentHash(text));
    expect(contentHash(text.replace('screen.', 'screen'))).not.toBe(contentHash(text));
    expect(contentHash(text.replace('your screen', 'your  screen'))).not.toBe(contentHash(text));
  });

  it('shortens for display but keeps both ends', () => {
    const h = contentHash(text);
    expect(shortHash(h)).toBe(`sha256:${h.slice(0, 10)}…${h.slice(-4)}`);
  });
});

describe('canonical JSON', () => {
  it('sorts keys at every level and drops undefined', () => {
    expect(canonicalJson({ b: 1, a: { d: [3, { z: 1, y: 2 }], c: undefined } })).toBe(
      '{"a":{"d":[3,{"y":2,"z":1}]},"b":1}',
    );
  });

  it('gives the same string for the same data in any key order', () => {
    expect(canonicalJson({ x: 1, y: [1, 2] })).toBe(canonicalJson({ y: [1, 2], x: 1 }));
    expect(canonicalJson({ y: [2, 1] })).not.toBe(canonicalJson({ y: [1, 2] }));
  });
});
