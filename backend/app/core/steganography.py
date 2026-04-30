# FILE: backend/app/core/steganography.py
"""
LSB Steganography Engine
========================
Payload header (all big-endian):
  [0:4]   Magic bytes  b'STGX'
  [4]     Version      0x01
  [5]     Payload type 0x01=TEXT  0x02=FILE
  [6:8]   Filename length (uint16)
  [8:8+fn_len]  Original filename (UTF-8)
  [8+fn_len : 8+fn_len+4]  Encrypted payload length (uint32)
  [8+fn_len+4 : ...]  Encrypted payload bytes

The entire encrypted payload already contains salt+nonce+tag+ciphertext
from the crypto module, so no extra salt storage is needed in header.
"""
import struct
import numpy as np
from PIL import Image
from io import BytesIO
from typing import Tuple

MAGIC = b'STGX'
VERSION = 0x01
TYPE_TEXT = 0x01
TYPE_FILE = 0x02


# ── Capacity helpers ──────────────────────────────────────────────────────────

def image_capacity_bytes(img: Image.Image) -> int:
    """Max bytes embeddable in image using 1-LSB per channel."""
    arr = np.array(img)
    total_channels = arr.size  # pixels * channels (RGB=3, RGBA=4)
    # We use only RGB channels (skip alpha)
    if img.mode == "RGBA":
        w, h = img.size
        total_channels = w * h * 3
    return total_channels // 8


# ── Payload builder / parser ──────────────────────────────────────────────────

def build_payload(encrypted_data: bytes, payload_type: int, original_filename: str = "") -> bytes:
    """Pack header + encrypted data into raw bytes for embedding."""
    fn_bytes = original_filename.encode("utf-8")
    fn_len = len(fn_bytes)
    header = (
        MAGIC
        + bytes([VERSION, payload_type])
        + struct.pack(">H", fn_len)
        + fn_bytes
        + struct.pack(">I", len(encrypted_data))
    )
    return header + encrypted_data


def parse_payload(raw: bytes) -> Tuple[int, str, bytes]:
    """
    Parse raw bytes back into (payload_type, original_filename, encrypted_data).
    Raises ValueError on magic/version mismatch.
    """
    if raw[:4] != MAGIC:
        raise ValueError("Invalid magic bytes — not a steganographic image or wrong format.")
    if raw[4] != VERSION:
        raise ValueError(f"Unsupported payload version: {raw[4]}")
    payload_type = raw[5]
    fn_len = struct.unpack(">H", raw[6:8])[0]
    offset = 8
    original_filename = raw[offset: offset + fn_len].decode("utf-8")
    offset += fn_len
    enc_len = struct.unpack(">I", raw[offset: offset + 4])[0]
    offset += 4
    encrypted_data = raw[offset: offset + enc_len]
    return payload_type, original_filename, encrypted_data


# ── LSB Embed ────────────────────────────────────────────────────────────────

def embed(img: Image.Image, payload_bytes: bytes) -> Image.Image:
    """
    Embed payload_bytes into img using 1-LSB per RGB channel.
    Returns a new image object (does not modify original).
    Raises ValueError if image lacks capacity.
    """
    # Always work in RGB; preserve alpha separately
    has_alpha = img.mode == "RGBA"
    if has_alpha:
        alpha_channel = np.array(img)[:, :, 3]
        img_rgb = img.convert("RGB")
    else:
        img_rgb = img.convert("RGB")

    arr = np.array(img_rgb, dtype=np.uint8)
    h, w, c = arr.shape  # c == 3

    capacity = (h * w * c) // 8
    if len(payload_bytes) > capacity:
        raise ValueError(
            f"Payload too large: {len(payload_bytes)} bytes required but image capacity is only {capacity} bytes."
        )

    # Flatten to 1-D array of uint8
    flat = arr.flatten().copy()

    # Convert payload to bit stream
    bits = np.unpackbits(np.frombuffer(payload_bytes, dtype=np.uint8))
    n_bits = len(bits)

    # Embed: clear LSB then set it
    flat[:n_bits] = (flat[:n_bits] & 0xFE) | bits

    stego_arr = flat.reshape(h, w, c)
    stego_rgb = Image.fromarray(stego_arr.astype(np.uint8), "RGB")

    if has_alpha:
        stego_rgba = stego_rgb.convert("RGBA")
        stego_arr_rgba = np.array(stego_rgba)
        stego_arr_rgba[:, :, 3] = alpha_channel
        return Image.fromarray(stego_arr_rgba, "RGBA")

    return stego_rgb


def extract(stego_img: Image.Image) -> bytes:
    """
    Extract the full embedded payload from a stego image.
    Reads just enough bits to reconstruct the header, then reads the payload.
    """
    has_alpha = stego_img.mode == "RGBA"
    img_rgb = stego_img.convert("RGB")
    arr = np.array(img_rgb, dtype=np.uint8)
    flat = arr.flatten()

    # We need at least the header. Header min size = 4+1+1+2+0+4 = 12 bytes = 96 bits
    # Read enough bits to figure out total length, then read rest.
    # Strategy: read all LSBs, then slice needed portion.
    lsb_bits = (flat & 1).astype(np.uint8)
    # Pack bits back to bytes
    # Pad to multiple of 8
    pad = (8 - len(lsb_bits) % 8) % 8
    if pad:
        lsb_bits = np.concatenate([lsb_bits, np.zeros(pad, dtype=np.uint8)])
    raw = np.packbits(lsb_bits).tobytes()
    return raw


def extract_and_parse(stego_img: Image.Image) -> Tuple[int, str, bytes]:
    """Convenience wrapper: extract raw bytes then parse the payload header."""
    raw = extract(stego_img)
    return parse_payload(raw)


# ── Image I/O helpers ─────────────────────────────────────────────────────────

def open_image(file_bytes: bytes) -> Image.Image:
    """Open image from bytes. Validates format."""
    try:
        img = Image.open(BytesIO(file_bytes))
        img.load()
        return img
    except Exception as e:
        raise ValueError(f"Cannot open image: {e}")


def image_to_png_bytes(img: Image.Image) -> bytes:
    """Serialize image to lossless PNG bytes."""
    buf = BytesIO()
    img.save(buf, format="PNG", optimize=False)
    buf.seek(0)
    return buf.read()
