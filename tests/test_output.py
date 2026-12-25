# -*- coding: utf-8 -*-
"""輸出：透明 PNG、ProRes 4444 MOV、WebM、MP4、迷因。資料夾、專案名和檔名都含中文。"""
import base64
import io
import struct
import subprocess
import unittest
import wave
import zlib
from pathlib import Path

from common import App, H, W, WIN, ffprobe, install, leftovers, need_ffmpeg, new_root, pixels

RED, CLEAR = bytes((220, 40, 30, 255)), bytes(4)
HALF = bytes((220, 40, 30, 128))


def frame():
    """左邊透明、中間不透明紅、右邊半透明紅。"""
    return (CLEAR * 640 + RED * 640 + HALF * 640) * H


def png(rgba):
    chunk = lambda k, d: struct.pack(">I", len(d)) + k + d + struct.pack(">I", zlib.crc32(k + d))
    rows = b"".join(b"\0" + rgba[y * W * 4:(y + 1) * W * 4] for y in range(H))
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", W, H, 8, 6, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(rows, 1)) + chunk(b"IEND", b"")


def wav(seconds):
    buf = io.BytesIO()
    with wave.open(buf, "wb") as w:
        w.setnchannels(2), w.setsampwidth(2), w.setframerate(48000)
        w.writeframes(b"".join(struct.pack("<hh", v, v) for v in (8000 if i // 100 % 2 else -8000 for i in range(int(48000 * seconds)))))
    return buf.getvalue()


class OutputTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        need_ffmpeg()
        cls.root = new_root(cls)
        cls.app = App(cls, install(cls.root), cls.root / "使用者")
        cls.out = cls.root / "影片 輸出"
        cls.app.api("settings", {}, {"out": str(cls.out)})

    def near(self, got, want, tol=12):
        self.assertTrue(all(abs(a - b) <= tol for a, b in zip(got, want)), f"顏色 {got}，應該接近 {want}")

    def render(self, name, kind="mov", audio=""):
        rid = self.app.api("render-start", {"project": "開荒攻略", "name": name, "fps": 30, "w": W, "h": H, "kind": kind, "audio": audio})["id"]
        self.app.api("frame", {"id": rid, "n": 14}, frame())
        self.app.api("frame", {"id": rid, "n": 1}, frame())
        return self.app.api("render-end", {"id": rid})

    def test_default_folder(self):
        root = new_root(self)
        app = App(self, install(root), root / "使用者")
        self.assertEqual(Path(app.api("state")["out"]), root / "使用者" / "Videos" / "字卡輸出")

    def test_png(self):
        r = self.app.api("png", {"project": "開荒攻略", "name": "001_0 門檻：賺錢？"}, png(frame()))
        p = Path(r["path"])
        self.assertEqual(p, self.out / "開荒攻略" / "001_0 門檻：賺錢？.png")
        v, _, _ = ffprobe(p)
        self.assertEqual((v["codec_name"], v["pix_fmt"], v["width"], v["height"]), ("png", "rgba", W, H))
        _, at = pixels(p)
        self.assertEqual([at(x, 500) for x in (100, 900, 1800)], [tuple(CLEAR), tuple(RED), tuple(HALF)])
        self.assertEqual(leftovers(self.out), [])

    def test_windows_forbidden_names(self):
        for name, want in (('問號?:"<>|', "問號.png"), ("NUL", "NUL_.png"), ("結尾. ", "結尾.png")):
            with self.subTest(name):
                p = Path(self.app.api("png", {"project": "檔名", "name": name}, png(frame()))["path"])
                self.assertEqual(p.name, want)
                self.assertTrue(p.is_file())

    def test_mov(self):
        sid = self.app.api("sound", {}, wav(.5))["id"]
        p = Path(self.render("002_裝備選擇", audio=sid)["path"])
        self.assertEqual(p, self.out / "開荒攻略" / "002_裝備選擇.mov")
        v, a, dur = ffprobe(p)
        self.assertEqual((v["codec_name"], v["codec_tag_string"], v["profile"]), ("prores", "ap4h", "4444"))
        self.assertTrue(v["pix_fmt"].startswith("yuva444p"), v["pix_fmt"])
        self.assertEqual((v["width"], v["height"], v["r_frame_rate"], int(v["nb_frames"])), (W, H, "30/1", 15))
        self.assertEqual((a["codec_name"], a["sample_rate"]), ("pcm_s16le", "48000"))
        self.assertAlmostEqual(dur, .5, delta=.05)
        _, at = pixels(p, .2)
        self.assertLessEqual(at(100, 500)[3], 1)
        self.near(at(900, 500), RED)
        self.near(at(1800, 500), HALF)
        self.assertEqual(leftovers(self.out), [])

    def test_webm(self):
        p = Path(self.render("003_直播", "webm")["path"])
        self.assertEqual(ffprobe(p)[0]["codec_name"], "vp9")
        _, at = pixels(p, .2, ("-c:v", "libvpx-vp9"))
        self.assertLessEqual(at(100, 500)[3], 3)
        self.near(at(900, 500), RED)
        self.near(at(1800, 500), HALF)

    def test_mp4(self):
        v, _, _ = ffprobe(self.render("004_綠幕", "mp4")["path"])
        self.assertEqual((v["codec_name"], v["pix_fmt"]), ("h264", "yuv420p"))

    def test_cancel_leaves_nothing(self):
        rid = self.app.api("render-start", {"project": "取消", "name": "停止", "fps": 30, "w": W, "h": H})["id"]
        self.app.api("frame", {"id": rid, "n": 1}, frame())
        self.app.api("render-cancel", {"id": rid})
        self.assertEqual(list((self.out / "取消").iterdir()), [])

    def test_overwrite(self):
        first = self.render("005_重做")
        again = self.render("005_重做")
        self.assertEqual((again["path"], again["renamed"]), (first["path"], ""))

    @unittest.skipUnless(WIN, "只有 Windows 會鎖住開著的檔案")
    def test_overwrite_while_open(self):
        first = Path(self.render("006_使用中")["path"])
        before = first.read_bytes()
        with open(first, "rb"):  # 像達文西正開著舊檔
            again = self.render("006_使用中")
        self.assertEqual(again["renamed"], "006_使用中_2.mov")
        self.assertTrue(Path(again["path"]).is_file())
        self.assertEqual(first.read_bytes(), before)
        self.assertEqual(leftovers(self.out), [])

    # ── 迷因 ──
    def meme(self, item, name, **more):
        info = self.app.api("meme-info", {"id": item["id"]})
        m = {"id": item["id"], "project": "迷因專案", "name": name, "x": 660, "y": 240, "w": 600, "t0": 0, "len": 1, "loop": True,
             "in": "pop", "out": "fade", "vol": 1, "fps": 30, "kind": "mov", **more}
        return info, Path(self.app.api("meme-render", {}, m)["path"])

    def check_meme(self, p, audio):
        v, a, dur = ffprobe(p)
        self.assertEqual((v["codec_name"], v["width"], v["height"]), ("prores", W, H))
        self.assertTrue(v["pix_fmt"].startswith("yuva444p"), v["pix_fmt"])
        self.assertAlmostEqual(dur, 1, delta=.05)
        self.assertEqual(bool(a), audio)
        raw, at = pixels(p, .5)
        self.assertLessEqual(max(at(x, y)[3] for x in (5, W - 5) for y in (5, H - 5)), 1, "四個角應該是透明的")
        self.assertGreater(sum(1 for x in raw[3::4 * 97] if x > 200), 100, "畫面上應該看得到迷因")
        return at

    def test_builtin_memes(self):
        items = [i for i in self.app.api("meme-list")["items"] if i["kind"] == "video"]
        self.assertEqual(len(items), len(list((self.app.app / "web" / "catmeme").glob("*.mp4"))))
        for i in items:
            with self.subTest(i["name"]):
                info, p = self.meme(i, "內建_" + i["name"])
                self.assertEqual(p.name, f"內建_{i['name']}.mov")
                self.check_meme(p, info["audio"])
        self.assertEqual(leftovers(self.out), [])

    def test_meme_moves(self):
        item = next(i for i in self.app.api("meme-list")["items"] if i["name"] == "點點躺平")
        for a in ("pop", "up", "side", "fade", "none"):
            for b in ("pop", "up", "side", "fade", "none"):
                with self.subTest(進場=a, 退場=b):
                    self.check_meme(self.meme(item, f"動作_{a}_{b}", **{"in": a, "out": b})[1], False)

    def test_my_green_screen(self):
        folder = self.root / "圖片" / "meme綠幕"
        (folder / "貓 貓").mkdir(parents=True)
        src = folder / "貓 貓" / "驚訝 green screen.mp4"
        subprocess.run(["ffmpeg", "-v", "error", "-f", "lavfi", "-i", "color=0x00ff00:s=640x360:r=30:d=2,drawbox=220:80:200:200:0xdc281e:fill", "-f", "lavfi", "-i", "sine=440:d=2",
                        "-pix_fmt", "yuv420p", str(src)], check=True)
        items = self.app.api("meme-list", {}, {"folder": str(folder)})["items"]
        item = next(i for i in items if i["group"] == "貓 貓")
        self.assertEqual(item["name"], "驚訝")
        cap = "data:image/png;base64," + base64.b64encode(png(CLEAR * (W * 900) + RED * (W * 60) + CLEAR * (W * 120))).decode()
        info, p = self.meme(item, "綠幕去背", cap=cap)
        self.assertTrue(info["key"], "應該要認出綠幕")
        at = self.check_meme(p, True)
        self.near(at(960, 540), RED, 30)
        self.near(at(960, 930), RED)  # 迷因下面的字
        r = self.app.api("meme-sound", {"id": item["id"]})
        self.assertGreater((self.app.app / "個人音效" / r["name"]).stat().st_size, 10000)


if __name__ == "__main__":
    unittest.main()
