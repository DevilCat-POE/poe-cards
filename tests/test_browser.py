# -*- coding: utf-8 -*-
"""用真的瀏覽器打開介面，按「存 PNG」「存影片」，檢查做出來的檔案。Windows 上用 Edge，跟使用者一樣。"""
import os
import unittest
from pathlib import Path

from common import App, H, W, WIN, ffprobe, install, need, need_ffmpeg, new_root, pixels

try:
    from playwright.sync_api import sync_playwright
except ImportError:
    sync_playwright = None


class BrowserTest(unittest.TestCase):
    def test_buttons(self):
        need_ffmpeg()
        need(sync_playwright, "沒有安裝 playwright")
        root = new_root(self)
        app = App(self, install(root), root / "使用者")
        out = root / "影片 輸出"
        app.api("settings", {}, {"out": str(out)})
        with sync_playwright() as pw:
            exe = os.environ.get("POE_CARDS_TEST_BROWSER")
            browser = pw.chromium.launch(**({"executable_path": exe} if exe else {"channel": "msedge" if WIN else "chrome"}))
            page = browser.new_page()
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.goto(f"http://127.0.0.1:{app.port}/")
            page.wait_for_selector("figure .sv")
            page.evaluate("""() => { const set = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); };
                set('project', '瀏覽器測試'); set('dur', '2'); set('fps', '30'); set('format', 'mov'); }""")
            for button, ext in ((".sv", "png"), (".mv", "mov")):
                with self.subTest(ext):
                    page.evaluate("b => document.querySelector('figure ' + b).click()", button)
                    page.wait_for_function("() => /^完成|[錯誤失敗]/.test(document.getElementById('msg').textContent) || document.getElementById('msg').className === 'bad'", timeout=240000)
                    said = page.text_content("#msg")
                    page.evaluate("() => { document.getElementById('msg').textContent = ''; }")
                    self.assertTrue(said.startswith("完成"), said)
                    made = list((out / "瀏覽器測試").glob("*." + ext))
                    self.assertEqual(len(made), 1, said)
                    self.look(made[0], ext)
            browser.close()
            self.assertEqual(errors, [])

    def look(self, p, ext):
        v, _, _ = ffprobe(p)
        self.assertEqual((v["width"], v["height"]), (W, H))
        self.assertTrue(v["pix_fmt"].startswith("rgba" if ext == "png" else "yuva444p"), v["pix_fmt"])
        raw, _ = pixels(p, 0 if ext == "png" else 1)
        a = raw[3::4]
        self.assertGreater(a.count(0), W * H // 10, "應該有一大塊透明")
        self.assertGreater(sum(1 for x in a[::97] if x > 200), 50, "應該看得到字卡")


if __name__ == "__main__":
    unittest.main()
