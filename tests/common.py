# -*- coding: utf-8 -*-
"""測試共用：把程式複製到暫存資料夾（路徑含中文和空白）再執行，不會碰到真正的專案、設定和輸出。"""
import http.client
import io
import json
import os
import re
import shutil
import socket
import subprocess
import sys
import tempfile
import time
import unittest
import urllib.parse
import zipfile
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
WIN = os.name == "nt"
W, H = 1920, 1080


def need(ok, why):
    """缺工具時：自己電腦上略過；GitHub Actions 上一定要失敗，才不會以為測過了。"""
    if not ok:
        if os.environ.get("CI"):
            raise RuntimeError(why)
        raise unittest.SkipTest(why)


def need_ffmpeg():
    lost = [n for n in ("ffmpeg", "ffprobe") if not shutil.which(n)]
    need(not lost, f"找不到 {'、'.join(lost)}")


def new_root(test):
    d = tempfile.TemporaryDirectory(prefix="綜藝 測試_", ignore_cleanup_errors=True)
    test.addClassCleanup(d.cleanup) if isinstance(test, type) else test.addCleanup(d.cleanup)
    return Path(d.name).resolve()


def install(root):
    """只複製版本控制裡的檔案，跟使用者下載 ZIP 拿到的一樣。"""
    app = root / "剪輯工具" / "字卡工坊"
    app.mkdir(parents=True)
    zipfile.ZipFile(io.BytesIO(repo_zip(""))).extractall(app)
    return app


def repo_files():
    out = subprocess.run(["git", "-C", str(REPO), "ls-files", "-z", "--cached", "--others", "--exclude-standard"], capture_output=True, check=True).stdout
    return [n for n in out.decode("utf-8").split("\0") if n and (REPO / n).is_file()]


def repo_zip(prefix, change=None):
    """做一個跟 GitHub 下載檔同樣結構的 zip。change：{路徑: 新內容}，內容是 None 就不放。"""
    files = {n: (REPO / n).read_bytes() for n in repo_files()}
    files.update(change or {})
    return make_zip(prefix, files)


def make_zip(prefix, files):
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        for name, data in files.items():
            if data is not None:
                z.writestr(prefix + name, data)
    return buf.getvalue()


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


class App:
    """真的把 poe_cards.py 跑起來，用介面走的同一組網址操作。"""

    def __init__(self, test, app, home):
        self.app, self.port = app, free_port()
        home.mkdir(parents=True, exist_ok=True)
        env = {**os.environ, "POE_CARDS_PORT": str(self.port), "HOME": str(home), "USERPROFILE": str(home)}
        self.proc = subprocess.Popen([sys.executable, "poe_cards.py", "--no-window"], cwd=app, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
        clean = test.addClassCleanup if isinstance(test, type) else test.addCleanup
        clean(self.close)
        self.wait_version()
        self.alive = http.client.HTTPConnection("127.0.0.1", self.port)  # 跟視窗開著一樣，程式才不會自動結束
        self.alive.request("GET", "/alive")
        self.stream = self.alive.getresponse()  # 要留著：沒人用會被自動關掉，程式一分鐘後就結束
        self.token = re.search(r"TOKEN\s*=\s*['\"]([\w-]{20,})", self.get("/").decode("utf-8"))[1]

    def close(self):
        if hasattr(self, "alive"):
            self.stream.close()
            self.alive.close()
        self.proc.kill()
        self.proc.communicate()

    def get(self, path):
        c = http.client.HTTPConnection("127.0.0.1", self.port, timeout=30)
        try:
            c.request("GET", path)
            return c.getresponse().read()
        finally:
            c.close()

    def wait_version(self, want=None, seconds=40):
        end = time.time() + seconds
        seen = None
        while time.time() < end:
            try:
                seen = json.loads(self.get("/ping"))["version"]
                if want in (None, seen):
                    return seen
            except (OSError, http.client.HTTPException):
                if want is None and self.proc.poll() is not None:
                    raise RuntimeError("程式打不開：" + self.proc.stderr.read().decode("utf-8", "replace")[-1500:]) from None
            time.sleep(.2)
        raise RuntimeError(f"等不到程式回應（要 {want}，看到 {seen}）")

    def api(self, name, q=None, body=b""):
        if not isinstance(body, bytes):
            body = json.dumps(body, ensure_ascii=False).encode("utf-8")
        c = http.client.HTTPConnection("127.0.0.1", self.port, timeout=300)
        try:
            c.request("POST", f"/api/{name}?" + urllib.parse.urlencode(q or {}), body, {"X-Token": self.token})
            r = c.getresponse()
            d = json.loads(r.read())
        finally:
            c.close()
        if r.status != 200:
            raise RuntimeError(d["error"])
        return d


def ffprobe(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(path)], capture_output=True, check=True).stdout
    d = json.loads(out)
    kinds = {s["codec_type"]: s for s in d["streams"]}
    return kinds["video"], kinds.get("audio"), float(d["format"].get("duration", 0))


def pixels(path, t=0.0, decoder=()):
    """把某一格解回 RGBA，回傳 f(x, y) → (r, g, b, a)。"""
    raw = subprocess.run(["ffmpeg", "-v", "error", *decoder, "-ss", str(t), "-i", str(path), "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgba", "-"], capture_output=True, check=True).stdout
    if len(raw) != W * H * 4:
        raise AssertionError(f"畫格大小不對：{len(raw)}")
    return raw, lambda x, y: tuple(raw[(y * W + x) * 4:(y * W + x) * 4 + 4])


def leftovers(folder):
    return [p.name for p in folder.rglob("*") if p.name.startswith(("_暫存", "轉檔中", "存檔中"))]
