#!/usr/bin/env python3
"""Make QYZ4U couple-pass unlock codes.

Usage:  python3 tools/make-unlock-codes.py BATCH_NAME COUNT OUT_FILE
Writes the plain codes to OUT_FILE (keep it private, never commit it) and prints the
JavaScript line to paste into unlock.js under HASHES. Only SHA-256 hashes ship in the app,
so the app can check a code without containing the code itself.

A code is 16 characters from an alphabet without look-alike characters (no 0/O, 1/I/L),
shown as QYZ-XXXX-XXXX-XXXX-XXXX (about 79 bits of randomness).
"""
import hashlib, secrets, sys
ALPH = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'
SALT = 'qyz4u-pass-v1:'
def make():
    raw = ''.join(secrets.choice(ALPH) for _ in range(16))
    return raw, 'QYZ-' + '-'.join(raw[i:i+4] for i in range(0, 16, 4))
def h(raw): return hashlib.sha256((SALT + raw).encode()).hexdigest()
if __name__ == '__main__':
    batch, n, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
    codes = [make() for _ in range(n)]
    with open(out, 'a') as f:
        for raw, shown in codes: f.write(f'{batch}\t{shown}\n')
    print(f"  '{batch}': [" + ', '.join(f"'{h(r)}'" for r, _ in codes) + '],')
