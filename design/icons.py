"""Делает иконки приложения из той же картинки, что и главный экран. Запуск: python design/icons.py"""
from pathlib import Path
from PIL import Image, ImageEnhance

ROOT = Path(__file__).resolve().parent.parent
SKY = Image.open(ROOT / "design/nebula/cosmos.webp").convert("RGB")
CX, CY = 600, 1050            # центр дыры, пикселей
OUT = ROOT / "public/icons"
OUT.mkdir(parents=True, exist_ok=True)


def icon(name, size, half):
    """half: сколько картинки вокруг центра попадает в иконку. У maskable больше: края может срезать Android."""
    cut = SKY.crop((CX - half, CY - half, CX + half, CY + half))
    ImageEnhance.Brightness(cut.resize((size, size), Image.LANCZOS)).enhance(1.12).save(OUT / name, optimize=True)


icon("apple-touch-icon.png", 180, 270)
icon("icon-192.png", 192, 270)
icon("icon-512.png", 512, 270)
icon("icon-maskable-512.png", 512, 340)
