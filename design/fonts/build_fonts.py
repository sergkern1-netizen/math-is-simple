"""Готовит ЗАПАСНЫЕ шрифты. На iPhone они не нужны и не загружаются: там текст рисуют
системные San Francisco (-apple-system) и New York (ui-serif). Их файлы в проект класть нельзя.
Эти нужны для Windows, Android и снимков экрана, они близки к системным по рисунку и ширине.

Запуск: python build_fonts.py <папка node_modules с пакетами @fontsource-variable>
Исходники: Inter и Source Serif 4, обе лицензии SIL OFL 1.1 (тексты рядом).
Семействам даны свои имена, MIS Sans и MIS Serif: OFL просит не называть изменённый
шрифт зарезервированным именем исходного.
"""
import io, sys
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools import subset

sys.stdout.reconfigure(encoding="utf-8")
SRC = Path(sys.argv[1]) / "@fontsource-variable"
OUT = Path(__file__).parent
SERIF = SRC / "source-serif-4/files/source-serif-4-{}-opsz-{}.woff2"
INTER = SRC / "inter/files/inter-{}-opsz-{}.woff2"

LATIN = set(range(0x20, 0x7F)) | set(map(ord, "\u00a0«»©°±²³·¹×÷½¼¾–—‘’“”„…′″€−\u2009\u202f"))
MATH = set(map(ord, "≈≠≤≥√∞∫∑∂∆→"))
GREEK = set(map(ord, "αβγδεζηθλμνξπρστφχψωΓΔΘΛΣΦΨΩ"))
CYR = set(range(0x410, 0x450)) | set(map(ord, "ЁёІіЇїЄєҐґ№"))
RANGE = {"latin": "U+0020-024F, U+2000-206F, U+20AC, U+2212", "greek": "U+0370-03FF",
         "extra": "U+2190-2211, U+2213-22FF", "cyrillic": "U+0400-052F, U+2116"}

FACES = [   # имя файла, семейство, источник, часть, оси, стиль, вес для CSS
    ("serif-bold", "MIS Serif", SERIF, "normal", {"opsz": 34, "wght": 650}, "normal", "700"),
    ("serif-text", "MIS Serif", SERIF, "normal", {"opsz": 15, "wght": 400}, "normal", "400"),
    ("serif-italic", "MIS Serif", SERIF, "italic", {"opsz": 20, "wght": 400}, "italic", "400"),
    ("sans", "MIS Sans", INTER, "normal", {"wght": (400, 700)}, "normal", "400 700"),
]

css = ["/* Собрано build_fonts.py. Запасные шрифты, на iPhone не загружаются. MIS Sans это Inter, MIS Serif это Source Serif 4, SIL OFL 1.1 */"]
total = 0
for name, family, src, style, axes, css_style, weight in FACES:
    for part, chars in (("latin", LATIN), ("cyrillic", CYR), ("extra", MATH), ("greek", GREEK)):
        if name == "serif-italic" and part in ("cyrillic", "extra") or name == "serif-bold" and part in ("extra", "greek"):
            continue                      # жирный нужен заголовку статьи, курсив буквам в формулах
        f = TTFont(str(src).format(part, style))
        f = instancer.instantiateVariableFont(f, axes)
        buf = io.BytesIO()                # пересохраняем, иначе у букв без вариаций теряется запись
        f.save(buf)
        f = TTFont(io.BytesIO(buf.getvalue()))
        o = subset.Options()
        o.flavor = "woff2"
        o.layout_features = ["kern", "liga", "mark", "mkmk", "ccmp", "locl", "tnum", "lnum", "case", "sups", "frac"]
        o.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]
        o.notdef_outline = True
        s = subset.Subsetter(o)
        s.populate(unicodes=chars)
        s.subset(f)
        for rec in f["name"].names:
            if rec.nameID in (1, 3, 4, 16):
                rec.string = family
            if rec.nameID == 6:
                rec.string = family.replace(" ", "")
        file = OUT / f"{name}-{part}.woff2"
        f.flavor = "woff2"
        f.save(file)
        total += file.stat().st_size
        have = set(f.getBestCmap())
        miss = "".join(chr(c) for c in sorted(chars - have) if c > 0x20)
        print(f"{file.name:32} {file.stat().st_size / 1024:6.1f} КБ  нет: {miss}")
        css.append(f"@font-face{{font-family:'{family}';font-style:{css_style};font-weight:{weight};font-display:block;"
                   f"src:url('./{file.name}') format('woff2');unicode-range:{RANGE[part]}}}")
(OUT / "fonts.css").write_text("\n".join(css) + "\n", encoding="utf8")
print("всего", round(total / 1024), "КБ")
