# -*- coding: utf-8 -*-
"""
poe_cards.py — 流亡黯道 綜藝工坊

在本機開一個只有自己連得到的小伺服器，再用 Edge／Chrome 的應用程式視窗打開介面。
畫面由瀏覽器繪製；存檔、轉 MOV、自動更新由這支程式負責。只用 Python 內建模組。

  pythonw poe_cards.py               開啟工具
  python  poe_cards.py --no-window   只開伺服器（測試用）
"""
import base64
import json
import os
import re
import secrets
import shutil
import subprocess
import sys
import tempfile
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import memes

VERSION = "0.9.3"
APP = "poe-cards"
PORT = int(os.environ.get("POE_CARDS_PORT", "47831"))
BASE = Path(__file__).resolve().parent
WEB = BASE / "web"
PROJECTS = BASE / "個人專案"
SETTINGS = BASE / "使用者設定.json"
MY_SOUNDS = BASE / "個人音效"  # 使用者自己的音檔，所有專案共用
MEME_CACHE = BASE / "個人迷因快取"  # 去背後的縮圖，刪掉會自動重做
FAVORITES = BASE / "個人最愛.json"
TOKEN = secrets.token_urlsafe(24)
WIN = os.name == "nt"
NOWIN = {"creationflags": 0x08000000} if WIN else {}
TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
         ".css": "text/css; charset=utf-8", ".woff2": "font/woff2", ".png": "image/png", ".ico": "image/x-icon", ".webp": "image/webp"}
MAX_BODY = 64 * 1024 * 1024

renders = {}          # id → {"proc", "tmp", "dst", "size"}
sounds = {}           # id → 等著合進影片的 WAV
viewers = 0           # 目前開著的視窗數
last_seen = time.time()
lock = threading.Lock()


def log_error(e):
    try:
        with open(BASE / "錯誤紀錄.txt", "a", encoding="utf-8") as f:
            f.write(f"{time.strftime('%Y-%m-%d %H:%M:%S')} v{VERSION} {type(e).__name__}: {e}\n")
    except OSError:
        pass


def read_json(path, default):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return default


def write_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(path.name + ".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    tmp.replace(path)


def safe_name(s, default="未命名"):
    s = re.sub(r'[\\/:*?"<>|\x00-\x1f]+', "_", str(s)).strip(" ._")[:60].strip(" ._")
    if re.fullmatch(r"(?i)(con|prn|aux|nul|com\d|lpt\d)", s):
        s += "_"
    return s or default


def out_root():
    p = read_json(SETTINGS, {}).get("out")
    return Path(p) if p else Path.home() / "Videos" / "字卡輸出"


def out_dir(project):
    d = out_root() / safe_name(project)
    d.mkdir(parents=True, exist_ok=True)
    return d


def find_ffmpeg():
    cands = [BASE / "ffmpeg.exe", shutil.which("ffmpeg")]
    if WIN:
        cands.append(Path(os.environ.get("LOCALAPPDATA", "")) / "Microsoft/WinGet/Links/ffmpeg.exe")
    for c in cands:
        if c and Path(c).is_file():
            return str(c)
    return None


def open_path(p):
    if WIN:
        os.startfile(p)  # noqa
    else:
        subprocess.Popen(["open" if sys.platform == "darwin" else "xdg-open", str(p)])


def refresh_shortcut():
    """v0.8.2 換了圖示、v0.9.0 改名：桌面上指向這個資料夾的舊捷徑跟著改。只做一次，捷徑不在就算了。"""
    flag = BASE / ".venv" / "name3.flag"
    if sys.platform != "win32" or flag.exists() or not flag.parent.is_dir():
        return
    ps = ("$w=New-Object -ComObject WScript.Shell;"
          "Get-ChildItem -LiteralPath ([Environment]::GetFolderPath('Desktop')) -Filter *.lnk | ForEach-Object {"
          "$s=$w.CreateShortcut($_.FullName);"
          "if ($s.WorkingDirectory.TrimEnd('\\') -eq $env:SC_DIR -and $s.Arguments -like '*poe_cards.py*') {$s.IconLocation=$env:SC_DIR+'\\cards.ico';$s.Save();"
          "if ($_.BaseName -eq $env:SC_OLD -and -not (Test-Path -LiteralPath (Join-Path $_.DirectoryName ($env:SC_NEW+'.lnk')))) {Rename-Item -LiteralPath $_.FullName -NewName ($env:SC_NEW+'.lnk')}}};"
          "exit 0")
    try:
        r = subprocess.run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", ps],
                           env={**os.environ, "SC_DIR": str(BASE).rstrip("\\"), "SC_OLD": "流亡黯道字卡工坊", "SC_NEW": "流亡黯道綜藝工坊"}, capture_output=True, timeout=30, **NOWIN)
        if r.returncode == 0:
            flag.write_text("ok", encoding="ascii")
    except (OSError, subprocess.SubprocessError):
        pass  # 換圖示失敗不影響使用，下次開啟再試


def open_window(url):
    if WIN:
        env = os.environ.get
        for root in (env("ProgramFiles(x86)"), env("ProgramFiles"), env("LOCALAPPDATA")):
            for exe in ("Microsoft/Edge/Application/msedge.exe", "Google/Chrome/Application/chrome.exe"):
                if root and (Path(root) / exe).is_file():
                    subprocess.Popen([str(Path(root) / exe), f"--app={url}", "--window-size=1500,960"])
                    return
    webbrowser.open(url)


def work_dir(dst):  # 還沒做完的檔案放這裡，不跟成品混在一起
    d = dst.parent / "_暫存"
    d.mkdir(exist_ok=True)
    return d


def clear_work(dst):
    try:
        (dst.parent / "_暫存").rmdir()  # 空的才刪得掉
    except OSError:
        pass


def place_file(tmp, dst):
    """把做好的暫存檔換成正式檔名。舊檔正被達文西或播放器開著時 Windows 不給覆蓋：先等一下，再不行就換個檔名。"""
    for _ in range(8):
        try:
            tmp.replace(dst)
            return dst
        except PermissionError:
            time.sleep(.25)
    for n in range(2, 100):
        alt = dst.with_name(f"{dst.stem}_{n}{dst.suffix}")
        if alt.exists():
            continue
        for _ in range(8):  # 剛寫好的檔案可能還在被防毒軟體掃描
            try:
                tmp.replace(alt)
                return alt
            except PermissionError:
                time.sleep(.5)
        break
    return tmp  # 檔案本身是好的，留著原本的暫存檔名


def saved(tmp, dst):
    p = place_file(tmp, dst)
    clear_work(dst)
    return {"path": str(p), "renamed": p.name if p != dst else ""}


# ── 動態輸出 ────────────────────────────────────────────
def render_start(q):
    ff = find_ffmpeg()
    if not ff:
        raise RuntimeError("找不到 ffmpeg，請重新雙擊「一鍵安裝並啟動.bat」安裝。")
    fps, w, h = int(q["fps"]), int(q["w"]), int(q["h"])
    if fps not in (24, 25, 30, 50, 60) or not (0 < w <= 4096 and 0 < h <= 4096):
        raise ValueError("輸出規格不正確")
    kind = q.get("kind") if q.get("kind") in ("mp4", "webm") else "mov"
    mp4, ext = kind == "mp4", "." + kind
    dst = out_dir(q["project"]) / (safe_name(q["name"]) + ext)
    rid = secrets.token_hex(8)
    tmp = work_dir(dst) / f"轉檔中_{rid}{ext}"
    vf = "scale=out_color_matrix=bt709:out_range=tv"
    if mp4:  # H.264 沒有透明度，畫面在瀏覽器就先疊好背景
        codec = ["-vf", vf, "-c:v", "libx264", "-preset", "medium", "-crf", "14", "-pix_fmt", "yuv420p", "-color_range", "tv", "-movflags", "+faststart"]
    elif kind == "webm":  # 透明底，給 OBS 用
        codec = ["-vf", vf, *memes.WEBM]
    else:
        codec = ["-vf", vf, "-c:v", "prores_ks", "-profile:v", "4444", "-pix_fmt", "yuva444p10le", "-alpha_bits", "8", "-qscale:v", "9", "-vendor", "apl0"]
    audio = sounds.pop(q.get("audio", ""), None)
    snd = ["-i", str(audio), "-map", "0:v", "-map", "1:a", *memes.AUDIO_CODEC[kind]] if audio else []
    proc = subprocess.Popen(
        [ff, "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{w}x{h}", "-r", str(fps), "-i", "-", *snd, *codec,
         "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", str(tmp)],
        stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, **NOWIN)
    renders[rid] = {"proc": proc, "tmp": tmp, "dst": dst, "size": w * h * 4, "audio": audio}
    return rid


def render_end(rid, cancel=False):
    r = renders.pop(rid)
    if cancel:
        r["proc"].kill()
    try:
        r["proc"].stdin.close()
    except OSError:
        pass
    err = r["proc"].stderr.read().decode("utf-8", "replace")
    code = r["proc"].wait()
    if r["audio"]:
        r["audio"].unlink(missing_ok=True)
    if code != 0 or cancel:
        r["tmp"].unlink(missing_ok=True)
        clear_work(r["dst"])
        if cancel:
            return {"path": "", "renamed": ""}
        raise RuntimeError("轉檔失敗：" + (err.strip()[-300:] or "ffmpeg 沒有說明原因"))
    return saved(r["tmp"], r["dst"])


# ── API ────────────────────────────────────────────────
def project_file(name):
    return PROJECTS / (safe_name(name) + ".json")


def api_state(q, body):
    names = sorted(PROJECTS.glob("*.json"), key=lambda p: -p.stat().st_mtime) if PROJECTS.exists() else []
    return {"version": VERSION, "ffmpeg": bool(find_ffmpeg()), "out": str(out_root()), "settings": read_json(SETTINGS, {}),
            "projects": [p.stem for p in names]}


def api_settings(q, body):
    cur = read_json(SETTINGS, {})
    new = json.loads(body)
    if new.get("out"):
        p = Path(new["out"].strip().strip('"'))
        if not p.is_absolute():
            raise ValueError("輸出資料夾要填完整路徑，例如 D:\\影片\\字卡輸出")
        p.mkdir(parents=True, exist_ok=True)
        new["out"] = str(p)
    cur.update(new)
    write_json(SETTINGS, cur)
    return {"out": str(out_root())}


def api_project_load(q, body):
    data = read_json(project_file(q["name"]), None)
    if data is None:
        raise FileNotFoundError("找不到這個專案")
    return data


def api_project_save(q, body):
    write_json(project_file(q["name"]), json.loads(body))
    return {"name": safe_name(q["name"])}


def api_png(q, body):
    if not body.startswith(b"\x89PNG"):
        raise ValueError("不是 PNG")
    dst = out_dir(q["project"]) / (safe_name(q["name"]) + ".png")
    tmp = work_dir(dst) / f"存檔中_{secrets.token_hex(4)}.png"
    tmp.write_bytes(body)
    return saved(tmp, dst)


def api_sound(q, body):  # 先收音效，開始轉檔時再一起合進影片
    if body[:4] != b"RIFF":
        raise ValueError("不是 WAV")
    f = Path(tempfile.gettempdir()) / f"poe-cards-{secrets.token_hex(8)}.wav"
    f.write_bytes(body)
    sid = secrets.token_hex(8)
    sounds[sid] = f
    return {"id": sid}


AUDIO = (".wav", ".mp3", ".ogg", ".m4a", ".aac", ".flac", ".opus", ".webm")


def my_sounds():
    return sorted(p.name for p in MY_SOUNDS.iterdir() if p.suffix.lower() in AUDIO) if MY_SOUNDS.is_dir() else []


def my_sound(name):
    if name not in my_sounds():  # 只認資料夾裡真的有的檔名
        raise ValueError(f"找不到音檔「{name}」")
    return MY_SOUNDS / name


def api_sound_save(q, body):
    src = Path(q["name"])
    ext = src.suffix.lower()
    if ext not in AUDIO:
        raise ValueError("只支援 WAV、MP3、OGG、M4A、FLAC")
    MY_SOUNDS.mkdir(exist_ok=True)
    stem = safe_name(src.stem)
    dst, n = MY_SOUNDS / (stem + ext), 2
    while dst.exists() and dst.read_bytes() != body:  # 同名不同檔就加編號
        dst, n = MY_SOUNDS / f"{stem}_{n}{ext}", n + 1
    dst.write_bytes(body)
    return {"name": dst.name}


def api_sound_del(q, body):
    my_sound(q["name"]).unlink()
    return {"names": my_sounds()}


def api_sound_folder(q, body):
    MY_SOUNDS.mkdir(exist_ok=True)
    open_path(MY_SOUNDS)
    return {}


# ── AI（選用）：只有按「用 AI 挑」才會連線，字幕文字送到使用者自己設定的服務 ──
AI_KEYS = BASE / "個人AI金鑰.json"
# 每家列幾個模型，前面的停用了就自動換下一個
RETIRED = {"deepseek-chat", "deepseek-reasoner", "gemini-2.5-flash", "gpt-4.1-mini"}
AI = {
    "deepseek": (["deepseek-flash", "deepseek-v4-flash", "deepseek-v4-pro"], "https://api.deepseek.com/chat/completions"),
    "gemini": (["gemini-3.8-flash", "gemini-4-hydrogen", "gemini-3.6-flash", "gemini-3.5-flash-lite"], "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"),
    "openai": (["gpt-6-luna", "gpt-5.4-mini"], "https://api.openai.com/v1/chat/completions"),
    "claude": (["claude-sonnet-5-6", "claude-sonnet-5-5"], "https://api.anthropic.com/v1/messages"),
}


# 使用者自己裝、自己登入的官方 Claude Code。這裡只執行它，不讀也不存任何帳號資料
def find_claude():
    if os.environ.get("POE_CARDS_CLAUDE"):
        return os.environ["POE_CARDS_CLAUDE"]
    home, roam, local = Path.home(), Path(os.environ.get("APPDATA") or "."), Path(os.environ.get("LOCALAPPDATA") or ".")
    for p in (home / ".local/bin/claude.exe", local / "Microsoft/WinGet/Links/claude.exe", roam / "npm/claude.cmd"):
        if sys.platform == "win32" and p.is_file():
            return str(p)
    return shutil.which("claude")


def ask_claude_code(prompt, model):
    exe = find_claude()
    if not exe:
        raise ValueError("這台電腦還沒裝 Claude Code。按下面的「安裝並登入 Claude」。")
    cmd = [exe, "-p", "--output-format", "json", "--model", model or "sonnet", "--permission-mode", "dontAsk",
           "--disallowedTools", "Bash,Read,Edit,Write,Glob,Grep,WebFetch,WebSearch,Task,Agent,NotebookEdit", "--strict-mcp-config"]
    with tempfile.TemporaryDirectory(prefix="poe_cards_") as d:  # 空資料夾，看不到任何檔案
        try:
            r = subprocess.run(cmd, input=prompt.encode("utf-8"), capture_output=True, timeout=900, cwd=d, **NOWIN)
        except subprocess.TimeoutExpired:
            raise RuntimeError("Claude 太久沒有回應，再試一次。") from None
        except OSError as e:
            raise RuntimeError(f"Claude Code 打不開：{e}") from None
    out, err = r.stdout.decode("utf-8", "replace").strip(), r.stderr.decode("utf-8", "replace").strip()
    try:
        d = json.loads(out[out.index("{"):])
    except ValueError:
        d = {"is_error": True, "result": out or err}
    said = str(d.get("result") or err)
    if d.get("is_error") or r.returncode:
        low = said.lower()
        if any(w in low for w in ("login", "log in", "logged in", "authenticat", "api key", "oauth")):
            raise RuntimeError("Claude 還沒登入，或登入過期了。按「安裝並登入 Claude」，照畫面登入一次。")
        if "limit" in low:
            raise RuntimeError("你的 Claude 額度用完了，等額度重置再試。" + said[:120])
        raise RuntimeError("Claude 沒有完成：" + (said[:200] or "沒有說明原因"))
    if not said.strip():
        raise RuntimeError("Claude 的回覆是空的，再試一次。")
    return {"text": said}


def api_claude_setup(q, body):  # 開一個命令視窗，讓使用者自己安裝、自己登入
    if sys.platform != "win32":
        raise ValueError("請在終端機輸入 claude 完成安裝和登入。")
    exe = find_claude()
    bat = Path(tempfile.gettempdir()) / "poe_cards_claude.bat"
    run = f'"{exe}"' if exe else '"%USERPROFILE%\\.local\\bin\\claude.exe"'
    install = [] if exe else ["echo [1/2] 安裝 Claude Code（Anthropic 官方程式）...",
                              'powershell -NoProfile -ExecutionPolicy Bypass -Command "irm https://claude.ai/install.ps1 | iex"']
    lines = ["@echo off", "chcp 65001 >nul", "title 安裝並登入 Claude", *install,
             "echo.", "echo 接下來會開啟登入畫面，選「Claude account with subscription」，在瀏覽器登入你的 Claude 帳號。",
             "echo 看到可以打字的畫面就完成了，直接關掉這個視窗，回到綜藝工坊。", "echo.", "cd /d %TEMP%", f"call {run}", "pause"]
    bat.write_text("\r\n".join(lines) + "\r\n", encoding="utf-8", newline="")
    os.startfile(bat)
    return {}


def api_ai_get(q, body):  # 只回報有沒有設定，不把金鑰送回畫面
    c = read_json(AI_KEYS, {})
    has = (["claudecode"] if find_claude() else []) + [p for p in AI if (c.get("keys") or {}).get(p)]
    who = c.get("provider")
    return {"provider": who if who in has else (has or ["claudecode"])[0], "has": has, "models": {p: v for p, v in (c.get("models") or {}).items() if v}}


def api_ai_set(q, body):
    new, cur = json.loads(body), read_json(AI_KEYS, {})
    keys = {**(cur.get("keys") or {}), **{p: str(k).strip() for p, k in (new.get("keys") or {}).items() if p in AI and str(k).strip()}}
    write_json(AI_KEYS, {"provider": new["provider"] if new.get("provider") in (*AI, "claudecode") else cur.get("provider", ""), "keys": keys,
                         "models": {**(cur.get("models") or {}), **{p: str(m).strip() for p, m in (new.get("models") or {}).items() if p in (*AI, "claudecode")}}})
    return {}


def api_ai(q, body):
    who, prompt, c = q["provider"], body.decode("utf-8"), read_json(AI_KEYS, {})
    if who == "claudecode":
        return ask_claude_code(prompt, (c.get("models") or {}).get(who))
    key = (c.get("keys") or {}).get(who)
    if who not in AI or not key:
        raise ValueError("還沒設定這個服務的金鑰")
    mine, url = (c.get("models") or {}).get(who), os.environ.get("POE_CARDS_AI_URL") or AI[who][1]
    msgs, d = [{"role": "user", "content": prompt}], None
    models = ([mine] if mine and mine not in RETIRED else []) + [m for m in AI[who][0] if m != mine]
    for i, model in enumerate(models):
        if who == "claude":
            head, data = {"x-api-key": key, "anthropic-version": "2023-06-01"}, {"model": model, "max_tokens": 16000, "messages": msgs}
        elif who == "gemini":
            head, data = {"x-goog-api-key": key}, {"contents": [{"role": "user", "parts": [{"text": prompt}]}]}
        else:
            head, data = {"Authorization": "Bearer " + key}, {"model": model, "messages": msgs}
        req = urllib.request.Request(url.format(model=model), json.dumps(data).encode(), {"Content-Type": "application/json", **head})
        try:
            with urllib.request.urlopen(req, timeout=600) as r:
                d = json.loads(r.read())
            break
        except urllib.error.HTTPError as e:
            said = e.read(4000).decode("utf-8", "replace")
            if e.code == 404 or (e.code == 400 and "model" in said.lower()):
                if i + 1 < len(models):
                    continue  # 這個模型停用了，換下一個
                raise RuntimeError("AI 沒有回應：這家的模型名稱都對不上，可能又改版了。在金鑰設定填新的模型名稱就能用。") from None
            why = {400: "金鑰格式不對，或這份字幕太長", 401: "金鑰不對或已失效", 403: "金鑰沒有權限", 402: "帳戶餘額不足", 429: "用量超過上限，等一下再試", 503: "服務太忙，等一下再試", 529: "服務太忙，等一下再試"}.get(e.code, "服務回報錯誤")
            raise RuntimeError(f"AI 沒有回應：{why}（{e.code}）") from None
        except (urllib.error.URLError, TimeoutError, OSError):
            raise RuntimeError("連不上 AI 服務，檢查網路後再試。") from None
    try:
        if who == "claude":
            return {"text": "".join(b.get("text", "") for b in d["content"])}
        if who == "gemini":
            return {"text": "".join(p.get("text", "") for p in d["candidates"][0]["content"]["parts"])}
        return {"text": d["choices"][0]["message"]["content"]}
    except (KeyError, IndexError):
        raise RuntimeError("AI 的回覆是空的，再試一次。") from None


# ── 迷因影片 ──
CAT_MEMES = BASE / "web" / "catmeme"  # 內建的貓貓迷因


def meme_folders():
    c = read_json(SETTINGS, {}).get("memes")
    return c if isinstance(c, list) else [str(d) for d in (Path.home() / "Pictures" / "meme綠幕", Path.home() / "OneDrive" / "Pictures" / "meme綠幕", BASE / "個人迷因") if d.is_dir()]


def need_ffmpeg():
    ff = find_ffmpeg()
    if not ff:
        raise RuntimeError("找不到 ffmpeg，請重新雙擊「一鍵安裝並啟動.bat」安裝。")
    return ff


def api_meme_list(q, body):
    if body:  # 換資料夾
        d = Path(json.loads(body)["folder"].strip().strip('"'))
        if not d.is_absolute() or not d.is_dir():
            raise ValueError("找不到這個資料夾，請貼上完整路徑，例如 C:\\Users\\你的名字\\Pictures\\迷因")
        write_json(SETTINGS, {**read_json(SETTINGS, {}), "memes": [str(d)]})
    f = meme_folders()
    return {"folders": f, "items": memes.listing([CAT_MEMES, *f])}


def meme_info(mid, sim=.15):
    if mid not in memes.index:
        memes.listing([CAT_MEMES, *meme_folders()])
    return memes.info(need_ffmpeg(), mid, MEME_CACHE, NOWIN, max(.02, min(.5, float(sim))))


def api_meme_image(q, body):  # 圖片類的迷因，直接當貼圖用
    if q["id"] not in memes.index:
        memes.listing([CAT_MEMES, *meme_folders()])
    p = memes.index.get(q["id"])
    if not p or p.suffix.lower() not in memes.IMAGE:
        raise ValueError("找不到這張圖")
    kind = {".jpg": "jpeg", ".jpeg": "jpeg"}.get(p.suffix.lower(), p.suffix.lower()[1:])
    return {"src": f"data:image/{kind};base64," + base64.b64encode(p.read_bytes()).decode()}


def api_meme_sound(q, body):  # 只拿聲音，存進「我的音效」
    if q["id"] not in memes.index:
        memes.listing([CAT_MEMES, *meme_folders()])
    p = memes.index.get(q["id"])
    if not p:
        raise ValueError("找不到這個素材")
    MY_SOUNDS.mkdir(exist_ok=True)
    dst = MY_SOUNDS / (safe_name(memes.nice(p.name)) + ".wav")
    r = memes.run([need_ffmpeg(), "-v", "error", "-y", "-i", str(p), "-vn", "-t", "20", "-ar", "48000", "-ac", "2", str(dst)], NOWIN)
    if r.returncode or not dst.is_file():
        raise RuntimeError("這個素材沒有聲音")
    return {"name": dst.name}


def api_meme_render(q, body):
    m, ff = json.loads(body), need_ffmpeg()
    d = meme_info(m["id"], m.get("sim", .15))
    if int(m["fps"]) not in (24, 25, 30, 50, 60) or not .2 <= float(m["len"]) <= 60:
        raise ValueError("長度或格率不正確")
    kind = m["kind"] if m["kind"] in ("mp4", "webm") else "mov"
    dst = out_dir(m["project"]) / (safe_name(m["name"]) + "." + kind)
    rid, w = secrets.token_hex(8), work_dir(dst)
    tmp, extra = w / f"轉檔中_{rid}{dst.suffix}", []
    try:
        for n in ("back", "cap"):
            f = None
            if m.get(n):
                f = w / f"{rid}_{n}.png"
                f.write_bytes(base64.b64decode(m[n].split(",")[1]))
            extra.append(f)
        r = memes.run(memes.command(ff, m, memes.index[m["id"]], d, extra[0], extra[1], tmp, kind), NOWIN)
        if r.returncode:
            tmp.unlink(missing_ok=True)
            raise RuntimeError("迷因轉檔失敗：" + r.stderr.decode("utf-8", "replace").strip()[-300:])
    finally:
        for f in extra:
            if f:
                f.unlink(missing_ok=True)
        clear_work(dst)
    return saved(tmp, dst)


def api_timeline(q, body):  # 達文西時間軸：把做好的字卡照影片時間排好
    d = json.loads(body)
    dst = out_dir(d["project"]) / (safe_name(d["project"]) + "_時間軸.fcpxml")
    text, n = timeline_xml(safe_name(d["project"]), int(d["fps"]), [c for c in d["clips"] if Path(c["path"]).is_file()])
    if not n:
        raise ValueError("沒有可以排的影片。先輸出有時間的字卡。")
    tmp = work_dir(dst) / "時間軸.fcpxml"
    tmp.write_text(text, encoding="utf-8")
    return {**saved(tmp, dst), "count": n}


def timeline_xml(name, fps, clips):
    esc = lambda s: str(s).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;")
    tm = lambda f: f"{f}/{fps}s" if f else "0s"
    clips = sorted(clips, key=lambda c: c["t"])
    assets, spine, ends, total = [], [], [], 0
    for i, c in enumerate(clips, 1):
        a, n = round(c["t"] * fps), max(1, round(c["dur"] * fps))
        lane = next((k for k, e in enumerate(ends) if e <= a), len(ends))  # 時間重疊的放上一軌
        ends[lane:lane + 1] = [a + n]
        total = max(total, a + n)
        p = Path(c["path"])
        assets.append(f'    <asset id="a{i}" name="{esc(p.stem)}" src="{esc(p.resolve().as_uri())}" start="0s" duration="{tm(n)}" hasVideo="1" format="r1"' + (' hasAudio="1" audioSources="1" audioChannels="2" audioRate="48000"' if c.get("audio") else "") + "/>")
        spine.append(f'            <asset-clip name="{esc(p.stem)}" ref="a{i}" lane="{lane + 1}" offset="{tm(a)}" start="0s" duration="{tm(n)}" format="r1"/>')
    nl = "\n"
    return f"""<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE fcpxml>
<fcpxml version="1.8">
  <resources>
    <format id="r1" name="FFVideoFormat1080p{fps}" frameDuration="1/{fps}s" width="1920" height="1080"/>
{nl.join(assets)}
  </resources>
  <library>
    <event name="{esc(name)}">
      <project name="{esc(name)} 字卡">
        <sequence format="r1" duration="{tm(total)}" tcStart="0s" tcFormat="NDF" audioLayout="stereo" audioRate="48k">
          <spine>
          <gap name="Gap" offset="0s" start="0s" duration="{tm(total)}">
{nl.join(spine)}
          </gap>
          </spine>
        </sequence>
      </project>
    </event>
  </library>
</fcpxml>
""", len(clips)


def api_fav_save(q, body):
    write_json(FAVORITES, json.loads(body))
    return {}


def api_frame(q, body):
    r = renders[q["id"]]
    if len(body) != r["size"]:
        raise ValueError("畫格大小不對")
    try:
        for _ in range(max(1, min(60, int(q.get("n", 1))))):  # 停留段同一格重複寫
            r["proc"].stdin.write(body)
    except OSError:
        render_end(q["id"])
    return {}


def api_update_check(q, body):
    import updater
    info = updater.check()
    info["repo"] = updater.REPO_URL
    return info


def api_update_apply(q, body):
    import updater
    info = updater.check()
    if not info["newer"]:
        return {"changed": []}
    return updater.apply_update(info)


def api_restart(q, body):
    def go():
        time.sleep(.4)
        server.shutdown()
        server.server_close()
        subprocess.Popen([sys.executable, str(BASE / "poe_cards.py"), "--no-window"], cwd=str(BASE), **NOWIN)
        os._exit(0)
    threading.Thread(target=go, daemon=True).start()
    return {}


API = {
    "state": api_state, "settings": api_settings, "project-load": api_project_load, "project-save": api_project_save,
    "png": api_png, "sound": api_sound, "sound-list": lambda q, b: {"names": my_sounds()}, "sound-save": api_sound_save, "sound-del": api_sound_del, "sound-folder": api_sound_folder,
    "sound-load": lambda q, b: {"data": base64.b64encode(my_sound(q["name"]).read_bytes()).decode()}, "fav-load": lambda q, b: read_json(FAVORITES, {}), "fav-save": api_fav_save, "frame": api_frame, "timeline": api_timeline, "meme-list": api_meme_list, "meme-info": lambda q, b: meme_info(q["id"], q.get("sim", .15)), "meme-image": api_meme_image, "meme-sound": api_meme_sound, "meme-render": api_meme_render, "claude-setup": api_claude_setup, "ai-get": api_ai_get, "ai-set": api_ai_set, "ai": api_ai, "exists": lambda q, b: {"found": [bool(p) and Path(p).is_file() for p in json.loads(b)]}, "restart": api_restart,
    "render-start": lambda q, b: {"id": render_start(q)},
    "render-end": lambda q, b: render_end(q["id"]),
    "render-cancel": lambda q, b: render_end(q["id"], cancel=True),
    "open-folder": lambda q, b: open_path(out_dir(q["project"])) or {},
    "update-check": api_update_check, "update-apply": api_update_apply,
}


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, *a):
        pass

    def reply(self, code, data, ctype="application/json; charset=utf-8"):
        if not isinstance(data, bytes):
            data = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(data)

    def local_host(self):  # 擋掉用其他網域名稱連進來的網頁
        return self.headers.get("Host") in (f"127.0.0.1:{PORT}", f"localhost:{PORT}")

    def do_GET(self):
        global viewers, last_seen
        url = urllib.parse.urlsplit(self.path)
        if not self.local_host():
            return self.reply(403, {"error": "拒絕連線"})
        if url.path == "/ping":
            return self.reply(200, {"app": APP, "version": VERSION})
        if url.path == "/alive":  # 視窗開著就保持連線；全部關掉後程式自動結束
            with lock:
                viewers += 1
            try:
                self.send_response(200)
                self.send_header("Content-Type", "text/event-stream")
                self.end_headers()
                while True:
                    self.wfile.write(b": hi\n\n")
                    self.wfile.flush()
                    time.sleep(2)
            except OSError:
                pass
            finally:
                with lock:
                    viewers -= 1
                    last_seen = time.time()
                self.close_connection = True
            return
        if url.path.startswith("/meme/"):
            return self.send_meme(url)
        rel = urllib.parse.unquote(url.path).lstrip("/") or "index.html"
        p = (WEB / rel).resolve()
        if WEB.resolve() not in p.parents or not p.is_file():
            return self.reply(404, {"error": "找不到檔案"})
        data = p.read_bytes()
        if rel == "index.html":
            data = data.replace(b"__TOKEN__", TOKEN.encode())
        self.reply(200, data, TYPES.get(p.suffix, "application/octet-stream"))

    def send_meme(self, url):  # 預覽用的原始影片，支援從中間開始播
        p = memes.index.get(url.path[6:])
        if urllib.parse.parse_qs(url.query).get("k") != [TOKEN] or not p or not p.is_file():
            return self.reply(404, {"error": "找不到檔案"})
        size = p.stat().st_size
        m = re.fullmatch(r"bytes=(\d+)-(\d*)", self.headers.get("Range") or "")
        a = int(m[1]) if m else 0
        b = min(size - 1, int(m[2]) if m and m[2] else size - 1)
        if a > b:
            return self.reply(416, {"error": "範圍不正確"})
        self.send_response(206 if m else 200)
        self.send_header("Content-Type", "video/webm" if p.suffix.lower() == ".webm" else "video/mp4")
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(b - a + 1))
        if m:
            self.send_header("Content-Range", f"bytes {a}-{b}/{size}")
        self.end_headers()
        try:
            with open(p, "rb") as f:
                f.seek(a)
                left = b - a + 1
                while left > 0:
                    d = f.read(min(1 << 18, left))
                    if not d:
                        break
                    self.wfile.write(d)
                    left -= len(d)
        except OSError:  # 播放器換位置時會自己斷線
            self.close_connection = True

    def do_POST(self):
        url = urllib.parse.urlsplit(self.path)
        size = int(self.headers.get("Content-Length") or 0)
        if not self.local_host() or self.headers.get("X-Token") != TOKEN or size > MAX_BODY:
            self.close_connection = True
            return self.reply(403, {"error": "拒絕連線"})
        body = self.rfile.read(size)
        fn = API.get(url.path[5:] if url.path.startswith("/api/") else "")
        if not fn:
            return self.reply(404, {"error": "沒有這個功能"})
        try:
            self.reply(200, fn(dict(urllib.parse.parse_qsl(url.query)), body))
        except (BrokenPipeError, ConnectionError):
            raise
        except Exception as e:
            log_error(e)
            self.reply(500, {"error": str(e) or type(e).__name__})


class Server(ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = not WIN

    def handle_error(self, request, client_address):
        pass


def already_running():
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{PORT}/ping", timeout=1.5) as r:
            return json.loads(r.read()).get("app") == APP
    except Exception:
        return False


def watch():  # 沒有視窗開著超過 20 秒就結束
    while True:
        time.sleep(3)
        if viewers <= 0 and not renders and time.time() - last_seen > 20:
            os._exit(0)


def main():
    global server, PORT, last_seen
    window = "--no-window" not in sys.argv
    if window and already_running():
        return open_window(f"http://127.0.0.1:{PORT}/")
    first = PORT
    for _ in range(20):
        try:
            server = Server(("127.0.0.1", PORT), Handler)
            break
        except OSError:
            if window:
                PORT += 1
            else:
                time.sleep(.3)  # 更新後重開：等舊程式放開連接埠
    else:
        raise RuntimeError(f"連接埠 {first} 附近都被占用，請重新開機再試一次")
    last_seen = time.time() + 40  # 給瀏覽器一點啟動時間
    threading.Thread(target=watch, daemon=True).start()
    threading.Thread(target=refresh_shortcut, daemon=True).start()
    if window:
        open_window(f"http://127.0.0.1:{PORT}/")
    server.serve_forever()
    time.sleep(10)  # 重新啟動時由 api_restart 結束程式


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        log_error(e)
        raise
