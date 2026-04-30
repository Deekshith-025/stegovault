# FILE: backend/app/core/image_metrics.py
"""
Image Quality Metrics
=====================
Computes PSNR, MSE, and per-channel histograms between
the original cover image and the stego image.
"""
import numpy as np
from PIL import Image
from typing import Dict, Any, Tuple


def _to_rgb_array(img: Image.Image) -> np.ndarray:
    return np.array(img.convert("RGB"), dtype=np.float64)


def compute_mse(original: Image.Image, stego: Image.Image) -> float:
    """Mean Squared Error between two images (lower = better)."""
    orig = _to_rgb_array(original)
    steg = _to_rgb_array(stego)
    return float(np.mean((orig - steg) ** 2))


def compute_psnr(original: Image.Image, stego: Image.Image) -> float:
    """
    Peak Signal-to-Noise Ratio in dB (higher = better, ∞ if identical).
    Typical acceptable range: > 30 dB; LSB embedding usually yields > 50 dB.
    """
    mse = compute_mse(original, stego)
    if mse == 0:
        return float("inf")
    return float(10 * np.log10((255.0 ** 2) / mse))


def compute_histogram(img: Image.Image, bins: int = 256) -> Dict[str, Any]:
    """
    Per-channel histogram for a RGB image.
    Returns dict: {r: [...], g: [...], b: [...], labels: [...]}
    """
    arr = np.array(img.convert("RGB"), dtype=np.uint8)
    labels = list(range(bins))
    r_hist, _ = np.histogram(arr[:, :, 0].flatten(), bins=bins, range=(0, 255))
    g_hist, _ = np.histogram(arr[:, :, 1].flatten(), bins=bins, range=(0, 255))
    b_hist, _ = np.histogram(arr[:, :, 2].flatten(), bins=bins, range=(0, 255))
    return {
        "r": r_hist.tolist(),
        "g": g_hist.tolist(),
        "b": b_hist.tolist(),
        "labels": labels,
    }


def compute_all_metrics(
    original: Image.Image,
    stego: Image.Image,
    payload_bytes: int,
    capacity_bytes: int,
) -> Dict[str, Any]:
    """Aggregate all metrics into a single dict."""
    mse = compute_mse(original, stego)
    psnr = compute_psnr(original, stego)
    embed_ratio = round(payload_bytes / capacity_bytes, 6) if capacity_bytes > 0 else 0.0
    w, h = original.size
    return {
        "psnr": round(psnr, 4) if psnr != float("inf") else 999.9999,
        "mse": round(mse, 6),
        "payload_bytes": payload_bytes,
        "capacity_bytes": capacity_bytes,
        "embed_ratio": embed_ratio,
        "image_width": w,
        "image_height": h,
        "histogram_original": compute_histogram(original),
        "histogram_stego": compute_histogram(stego),
    }
