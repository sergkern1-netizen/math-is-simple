"""Собирает prototype.html: вкладывает в страницу tokens.css, шрифты и картинку. Запуск: python build.py"""
import base64, re
from pathlib import Path

D = Path(__file__).resolve().parent.parent
b64 = lambda p: base64.b64encode(p.read_bytes()).decode()

fonts = (D / "fonts/fonts.css").read_text(encoding="utf8")
fonts = re.sub(r"url\('\./([^']+)'\)", lambda m: f"url(data:font/woff2;base64,{b64(D / 'fonts' / m[1])})", fonts)
html = (D / "src/prototype.src.html").read_text(encoding="utf8")
html = html.replace("/*FONTS*/", fonts).replace("/*TOKENS*/", (D / "tokens.css").read_text(encoding="utf8"))
html = html.replace("/*COSMOS*/", "data:image/webp;base64," + b64(D / "nebula/cosmos.webp"))
(D / "prototype.html").write_text(html, encoding="utf8", newline="\n")
print("prototype.html", round((D / "prototype.html").stat().st_size / 1024), "KB")
