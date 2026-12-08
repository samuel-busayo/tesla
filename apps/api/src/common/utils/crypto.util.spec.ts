import { decryptSecret, encryptSecret, sha256Hex, timingSafeEqualHex } from './crypto.util';

describe('crypto.util', () => {
  const key = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

  it('encrypts and decrypts secrets round-trip using AES-256-GCM', () => {
    const secret = 'JBSWY3DPEHPK3PXP';
    const cipher = encryptSecret(secret, key);
    expect(cipher).not.toContain(secret);
    expect(cipher.split(':')).toHaveLength(3);
    expect(decryptSecret(cipher, key)).toBe(secret);
  });

  it('rejects tampered ciphertext', () => {
    const cipher = encryptSecret('MY_SECRET', key);
    const parts = cipher.split(':');
    parts[2] = parts[2].slice(0, -2) + 'ff';
    expect(() => decryptSecret(parts.join(':'), key)).toThrow();
  });

  it('compares hex hashes in constant time', () => {
    const a = sha256Hex('token-1');
    const b = sha256Hex('token-1');
    const c = sha256Hex('token-2');
    expect(timingSafeEqualHex(a, b)).toBe(true);
    expect(timingSafeEqualHex(a, c)).toBe(false);
  });
});

