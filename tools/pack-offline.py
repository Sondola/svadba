"""Собирает автономную копию для отправки гостям. Сайт работает без Python."""

import base64
import re
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
MIME = {"woff2": "font/woff2", "webp": "image/webp", "mp3": "audio/mpeg"}


def embed(match):
    path = ROOT / match.group()
    data = base64.b64encode(path.read_bytes()).decode("ascii")
    return f"data:{MIME[match[1]]};base64,{data}"


html = (ROOT / "index.html").read_text(encoding="utf-8")
css = (ROOT / "invitation.css").read_text(encoding="utf-8")
script = (ROOT / "invitation.js").read_text(encoding="utf-8")
licenses = "\n".join(
    path.read_text(encoding="utf-8")
    for path in sorted((ROOT / "assets/fonts").glob("*-LICENSE.txt"))
)

html = html.replace('<link rel="stylesheet" href="invitation.css">', f"<style>\n{css}</style>")
html = html.replace('<script defer src="invitation.js"></script>', "")
html = html.replace("</body>", f"<script>\n{script}</script>\n</body>")
html = html.replace("</head>", f'<script type="text/plain" id="font-licenses">\n{licenses}</script>\n</head>')
html = re.sub(r"assets/(?:fonts/)?[\w-]+\.(woff2|webp|mp3)", embed, html)
if "assets/" in html or "invitation.css" in html or "invitation.js" in html:
    raise ValueError("В автономном файле остались ссылки на локальные ресурсы")

with ZipFile(ROOT / "offline.zip", "w") as archive:
    archive.writestr(ZipInfo("index.html"), html, compress_type=ZIP_DEFLATED)
