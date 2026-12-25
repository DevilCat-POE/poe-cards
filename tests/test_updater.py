# -*- coding: utf-8 -*-
"""自動更新：備份舊檔、移走 obsolete 檔案、不動使用者的東西。全部在暫存資料夾裡做，下載來源是本機的假 GitHub。"""
import hashlib
import importlib.util
import json
import re
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from common import REPO, WIN, App, install, make_zip, new_root, repo_zip

NEW = "99.0.0"
# 使用者自己的檔案：更新檔裡就算有同名的、obsolete 就算列到，都不能動
MINE = ["個人專案/開荒攻略.json", "個人音效/叮.wav", "個人迷因快取/a.json", "個人最愛.json", "個人AI金鑰.json", "使用者設定.json",
        "字卡輸出/開荒攻略/001_標題.mov", "交接文件_1.md", "ffmpeg.exe", ".venv/Scripts/pythonw.exe", "_backup/v0.1.0/舊.txt"]


def put(root, files):
    for rel, data in files.items():
        (root / rel).parent.mkdir(parents=True, exist_ok=True)
        (root / rel).write_bytes(data)


def snapshot(root):
    return {p.relative_to(root).as_posix(): hashlib.sha1(p.read_bytes()).hexdigest() for p in root.rglob("*") if p.is_file()}


class ApplyTest(unittest.TestCase):
    def setUp(self):
        self.app = new_root(self) / "剪輯工具" / "字卡工坊"
        put(self.app, {"poe_cards.py": b'VERSION = "0.0.1"\n', "version.json": b'{"version": "0.0.1"}', "web/index.html": b"old", "web/same.js": b"same",
                       "web/emo/舊表情.png": b"old emo", "一鍵安裝並啟動.bat": b"old\r\n", **{n: b"mine " + n.encode() for n in MINE}})
        (self.app / "updater.py").write_bytes((REPO / "updater.py").read_bytes())
        spec = importlib.util.spec_from_file_location("updater_under_test", self.app / "updater.py")
        self.up = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(self.up)
        self.assertEqual(self.up.BASE, self.app.resolve())
        self.up.local_version = lambda: json.loads((self.app / "version.json").read_text(encoding="utf-8"))["version"]
        self.meta = {"version": NEW, "obsolete": ["web/emo/舊表情.png", "web/沒有這個檔.png", *MINE]}
        self.new = {"poe_cards.py": f'VERSION = "{NEW}"\n'.encode(), "version.json": json.dumps(self.meta).encode(), "updater.py": (REPO / "updater.py").read_bytes(),
                    "web/index.html": b"new", "web/same.js": b"same", "web/新增/貓.js": b"added", "一鍵安裝並啟動.bat": b"new\r\n",
                    ".github/workflows/test.yml": b"x", ".gitignore": b"x", **{n: b"from github" for n in MINE}}

    def apply(self, files=None):
        blob = make_zip(f"poe-cards-{NEW}/", files or self.new)
        self.up._get = lambda url, timeout=10, progress=None: blob
        return self.up.apply_update({"version": NEW})

    def read(self, rel):
        return (self.app / rel).read_bytes()

    def test_update(self):
        r = self.apply()
        self.assertEqual(sorted(r["changed"]), sorted(["poe_cards.py", "version.json", "web/index.html", "web/新增/貓.js", "一鍵安裝並啟動.bat"]))
        self.assertEqual(self.read("web/index.html"), b"new")
        self.assertEqual(self.read("web/新增/貓.js"), b"added")
        self.assertEqual(self.read("一鍵安裝並啟動.bat"), b"new\r\n")
        self.assertFalse((self.app / ".github").exists())
        self.assertEqual(list(self.app.rglob("*.new")), [])

    def test_backup(self):
        b = Path(self.apply()["backup"])
        self.assertEqual(b.parent, self.app.resolve() / "_backup")
        self.assertTrue(b.name.startswith("v0.0.1_"))
        old = {p.relative_to(b).as_posix(): p.read_bytes() for p in b.rglob("*") if p.is_file()}
        self.assertEqual(old, {"poe_cards.py": b'VERSION = "0.0.1"\n', "version.json": b'{"version": "0.0.1"}', "web/index.html": b"old",
                               "一鍵安裝並啟動.bat": b"old\r\n", "web/emo/舊表情.png": b"old emo"})

    def test_obsolete(self):
        self.assertEqual(self.apply()["removed"], ["web/emo/舊表情.png"])
        self.assertFalse((self.app / "web/emo/舊表情.png").exists())

    def test_user_files_untouched(self):
        self.apply()
        for n in MINE:
            with self.subTest(n):
                self.assertEqual(self.read(n), b"mine " + n.encode())

    def test_bad_download_changes_nothing(self):
        before = snapshot(self.app)
        for why, change in (("少檔案", {"web/index.html": None}), ("語法錯誤", {"poe_cards.py": b"def ("})):
            with self.subTest(why), self.assertRaises((RuntimeError, SyntaxError)):
                self.apply({**self.new, **change})
            self.assertEqual(snapshot(self.app), before)

    @unittest.skipUnless(WIN, "只有 Windows 會鎖住開著的檔案")
    def test_locked_file_can_retry(self):
        """更新到一半有檔案被別的程式開著：版號不能先變新，不然之後不會再提醒更新，會停在半新半舊。"""
        with open(self.app / "web/index.html", "rb"):
            with self.assertRaises(OSError):
                self.apply()
            self.assertEqual(self.read("poe_cards.py"), b'VERSION = "0.0.1"\n')
            self.assertEqual(self.up.local_version(), "0.0.1")
        self.apply()
        self.assertEqual(self.read("web/index.html"), b"new")
        self.assertEqual(self.up.local_version(), NEW)

    @unittest.skipUnless(WIN, "只有 Windows 會鎖住開著的檔案")
    def test_locked_obsolete_file(self):
        """要移走的舊檔剛好開著：新版已經裝好了，不能回報更新失敗。"""
        with open(self.app / "web/emo/舊表情.png", "rb"):
            r = self.apply()
        self.assertEqual(r["removed"], [])
        self.assertEqual(self.up.local_version(), NEW)


class FullUpdateTest(unittest.TestCase):
    def test_update_and_restart(self):
        """整套真的走一遍：檢查 → 下載 → 套用 → 重新啟動。更新檔是目前這份程式，只把版號改新。"""
        code = (REPO / "poe_cards.py").read_text(encoding="utf-8")
        ver = lambda v: re.sub(r'(?m)^VERSION = ".*"$', f'VERSION = "{v}"', code).encode("utf-8")
        meta = json.dumps({"version": NEW, "notes": "測試", "obsolete": ["web/舊檔.png"]}).encode()
        blob = repo_zip(f"poe-cards-{NEW}/", {"poe_cards.py": ver(NEW), "version.json": meta})

        class GitHub(BaseHTTPRequestHandler):
            def log_message(self, *a):
                pass

            def do_GET(self):
                data = meta if "version.json" in self.path else blob if self.path.endswith(f"/v{NEW}") else b""
                self.send_response(200 if data else 404)
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)

        fake = ThreadingHTTPServer(("127.0.0.1", 0), GitHub)
        self.addCleanup(fake.server_close)
        self.addCleanup(fake.shutdown)
        threading.Thread(target=fake.serve_forever, daemon=True).start()

        root = new_root(self)
        folder = install(root)
        up = (folder / "updater.py").read_text(encoding="utf-8")
        for host in ("https://raw.githubusercontent.com/", "https://codeload.github.com/"):
            self.assertIn(host, up)
            up = up.replace(host, f"http://127.0.0.1:{fake.server_port}/")
        put(folder, {"poe_cards.py": ver("0.0.1"), "updater.py": up.encode("utf-8"), "web/舊檔.png": b"old", "個人專案/開荒.json": b"{}"})
        app = App(self, folder, root / "使用者")
        self.assertEqual(app.wait_version(), "0.0.1")
        self.assertTrue(app.api("update-check")["newer"])
        r = app.api("update-apply")
        self.assertEqual(sorted(r["changed"]), ["poe_cards.py", "updater.py", "version.json"])
        self.assertEqual(r["removed"], ["web/舊檔.png"])
        self.assertEqual((folder / "個人專案/開荒.json").read_bytes(), b"{}")
        app.api("restart")
        self.assertEqual(app.wait_version(NEW), NEW)  # 重開的那支沒有視窗連著，約一分鐘後會自己結束


if __name__ == "__main__":
    unittest.main()
