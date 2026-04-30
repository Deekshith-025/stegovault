# FILE: backend/app/core/crypto.py
"""
Hybrid Cryptography Module
===========================
Key derivation : PBKDF2-HMAC-SHA256 (310,000 iterations) + 16-byte random salt
Encryption     : AES-256-GCM (authenticated encryption, 12-byte nonce)
Payload format : [salt(16)] + [nonce(12)] + [tag(16)] + [ciphertext]
"""
import os
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

SALT_SIZE = 16
NONCE_SIZE = 12
KEY_SIZE = 32   # 256-bit AES key
PBKDF2_ITERATIONS = 310_000


def _derive_key(password: str, salt: bytes) -> bytes:
    """Derive a 256-bit key from password + salt using PBKDF2-HMAC-SHA256."""
    kdf = PBKDF2HMAC(
        algorithm=hashes.SHA256(),
        length=KEY_SIZE,
        salt=salt,
        iterations=PBKDF2_ITERATIONS,
    )
    return kdf.derive(password.encode("utf-8"))


def encrypt(plaintext: bytes, password: str) -> bytes:
    """
    Encrypt plaintext bytes with a password.
    Returns: salt(16) + nonce(12) + tag(16) + ciphertext
    """
    salt = os.urandom(SALT_SIZE)
    nonce = os.urandom(NONCE_SIZE)
    key = _derive_key(password, salt)
    aesgcm = AESGCM(key)
    # AESGCM.encrypt returns ciphertext + tag (tag appended)
    ciphertext_with_tag = aesgcm.encrypt(nonce, plaintext, None)
    return salt + nonce + ciphertext_with_tag


def decrypt(blob: bytes, password: str) -> bytes:
    """
    Decrypt a blob produced by encrypt().
    Raises ValueError on wrong password / corrupted data.
    """
    if len(blob) < SALT_SIZE + NONCE_SIZE + 16:
        raise ValueError("Payload too short — corrupted or invalid stego image.")
    salt = blob[:SALT_SIZE]
    nonce = blob[SALT_SIZE: SALT_SIZE + NONCE_SIZE]
    ciphertext_with_tag = blob[SALT_SIZE + NONCE_SIZE:]
    key = _derive_key(password, salt)
    aesgcm = AESGCM(key)
    try:
        return aesgcm.decrypt(nonce, ciphertext_with_tag, None)
    except Exception:
        raise ValueError("Decryption failed — incorrect password or corrupted data.")
