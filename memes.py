# -*- coding: utf-8 -*-
"""迷因影片：讀使用者自己的素材資料夾，自動找出底色去背、裁掉空白，再疊到 1920x1080 透明畫面輸出。
素材只留在使用者的電腦：這裡不複製、不上傳原始檔。"""
import base64
import hashlib
import json
import re
import subprocess
from collections import Counter
from pathlib import Path

VIDEO = (".mp4", ".webm", ".mov", ".mkv", ".avi", ".m4v")
IMAGE = (".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp")
AUDIO = (".mp3", ".wav", ".ogg", ".m4a", ".flac", ".aac")
MAX_SIZE = 300 * 1024 * 1024  # 整集影片那種大檔不當迷因
W, H = 1920, 1080
index = {}  # 代號 → 路徑，每次列清單時更新


def nice(name):
    """把下載檔名清乾淨：去掉網站名、green screen、解析度這些字。"""
    s = Path(name).stem
    s = re.sub(r"(?i)^y2mate\.com\s*-\s*|\.(avi|mp4)$|avi(?=_)", "", s)
    s = re.sub(r"(?i)[\[(（【][^\])）】]*(green|screen|youtube|h264|chroma|footage|full and cut|montage|resource)[^\])）】]*[\])）】]", " ", s)
    s = re.sub(r"(?i)[_ -]*(v?\d{3,4}p(fhr)?|4k|hd|60fps)\b", " ", s)
    s = re.sub(r"(?i)\b(green ?screens?|greenscreen|blue screen|chroma ?key|pantalla verde|free download( in desc)?|download( now)?|free|meme|template|video|effect|high quality|no subtitles|sound effect|by creatorset|source|original)\b", " ", s)
    s = re.sub(r"\s*\(\d+\)$|[『』「」|｜⧸_]+", " ", s)
    return re.sub(r"\s{2,}", " ", s).strip(" -.,") or Path(name).stem


def listing(folders):
    out, seen = [], set()
    index.clear()
    for root in folders:
        root = Path(root)
        if not root.is_dir():
            continue
        for p in sorted(root.rglob("*")):
            ext = p.suffix.lower()
            kind = "video" if ext in VIDEO else "image" if ext in IMAGE else "audio" if ext in AUDIO else ""
            try:
                if not kind or not p.is_file():
                    continue
                st = p.stat()
            except OSError:
                continue
            if st.st_size > MAX_SIZE or (kind, st.st_size, nice(p.name)) in seen:  # 同一個檔存了兩份就只列一次
                continue
            seen.add((kind, st.st_size, nice(p.name)))
            mid = hashlib.sha1(f"{p}|{st.st_size}|{int(st.st_mtime)}".encode()).hexdigest()[:16]
            index[mid] = p
            out.append({"id": mid, "name": nice(p.name), "kind": kind, "group": "" if p.parent == root else str(p.parent.relative_to(root))})
    return out


def run(cmd, nowin, binary=True, timeout=600):
    return subprocess.run(cmd, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=timeout, **nowin)


def probe(ff, p, nowin):
    t = run([ff, "-hide_banner", "-i", str(p)], nowin).stderr.decode("utf-8", "replace")
    d = re.search(r"Duration: (\d+):(\d+):([\d.]+)", t)
    v = re.search(r"Video:.*?(\d{2,5})x(\d{2,5})", t)
    if not v:
        raise ValueError("這個檔案讀不到影片")
    return {"dur": round(int(d[1]) * 3600 + int(d[2]) * 60 + float(d[3]), 2) if d else 3.0, "w": int(v[1]), "h": int(v[2]), "audio": "Audio:" in t}


def frames_of(ff, p, dur, vf, w, h, nowin, n=8):  # 平均抽幾格縮小來看
    raw = run([ff, "-v", "error", "-t", f"{dur:.2f}", "-i", str(p), "-vf", f"fps={n / dur:.4f},{vf}scale={w}:{h}", "-f", "rawvideo", "-pix_fmt", "rgba", "-"], nowin).stdout
    k = w * h * 4
    return [raw[i:i + k] for i in range(0, len(raw) - k + 1, k)]


def trim(f, w, box):  # 從縮小的畫面切出一塊
    x, y, bw, bh = box
    return b"".join(f[((y + j) * w + x) * 4:((y + j) * w + x + bw) * 4] for j in range(bh))


def find_key(frames, w, h):
    """看畫面邊緣：大部分是同一個很飽和的綠或藍，就是要去掉的底色。"""
    px = []
    for f in frames:
        for y in range(h):
            for x in (range(w) if y < 2 or y >= h - 2 else (0, 1, w - 2, w - 1)):
                i = (y * w + x) * 4
                px.append((f[i], f[i + 1], f[i + 2]))
    if not px:
        return ""
    (q, _), = Counter((r >> 4, g >> 4, b >> 4) for r, g, b in px).most_common(1)
    near = [p for p in px if all(abs((a >> 4) - k) <= 1 for a, k in zip(p, q))]
    r, g, b = (sorted(c)[len(c) // 2] for c in zip(*near))
    if len(near) < len(px) * .35 or max(g, b) < 90 or max(g, b) - r < 60 or abs(g - b) < 50:
        return ""
    return f"{r:02x}{g:02x}{b:02x}"


def key_filter(key, sim):
    if not key:
        return "format=rgba"
    kind = "blue" if int(key[4:], 16) > int(key[2:4], 16) else "green"
    mix = 0.5 if kind == "blue" else 1  # 不寫在下面的字串裡：Python 3.11 以前不能在 f"" 裡再用雙引號，整個工具會打不開
    return f"format=yuv444p,chromakey=0x{key}:{sim:.3f}:0.07,despill=type={kind}:mix={mix}:expand=0,format=rgba"


def box_of(frames, w, h, key):
    """看得到東西的範圍（所有取樣畫面合起來），單位是縮小後的像素。零星幾點雜訊不算。"""
    cols, rows = [0] * w, [0] * h
    for f in frames:
        c, r = [0] * w, [0] * h
        for y in range(h):
            row = f[y * w * 4:(y + 1) * w * 4]
            for x in range(w):
                if row[x * 4 + 3] > 70 if key else max(row[x * 4:x * 4 + 3]) > 26:
                    c[x] += 1
                    r[y] += 1
        cols = [max(a, b) for a, b in zip(cols, c)]
        rows = [max(a, b) for a, b in zip(rows, r)]
    xs, ys = [i for i, n in enumerate(cols) if n > 1], [i for i, n in enumerate(rows) if n > 1]
    if not xs or not ys:
        return [0, 0, w, h]
    m = 1 if key else 0
    x0, y0, x1, y1 = max(0, xs[0] - m), max(0, ys[0] - m), min(w, xs[-1] + 1 + m), min(h, ys[-1] + 1 + m)
    return [x0, y0, x1 - x0, y1 - y0]


def info(ff, mid, cache, nowin, sim=.15):
    p = index.get(mid)
    if not p:
        raise ValueError("找不到這個素材，可能已經移動或改名。")
    f = cache / f"{mid}_{int(sim * 100)}.json"
    if f.is_file():
        return json.loads(f.read_text(encoding="utf-8"))
    d = probe(ff, p, nowin)
    w, h = 128, max(2, round(128 * d["h"] / d["w"]))
    span = max(.2, min(d["dur"], 12))
    raw = frames_of(ff, p, span, "", w, h, nowin)
    if not raw:
        raise ValueError("這個檔案讀不到畫面")
    d["key"], area = find_key(raw, w, h), [0, 0, w, h]
    if not d["key"]:  # 沒有底色：先切掉黑邊，黑邊裡面說不定還是綠幕
        area = box_of(raw, w, h, "")
        if area != [0, 0, w, h] and area[2] > 12 and area[3] > 12:
            area = [area[0] + 1, area[1] + (area[1] > 0), area[2] - 2, area[3] - 2 * (area[1] > 0)]
            d["key"] = find_key([trim(f, w, area) for f in raw], area[2], area[3])
    best, box = len(raw) // 2, area
    if d["key"]:
        cut = [trim(f, w, area) for f in frames_of(ff, p, span, f"scale=320:-2,{key_filter(d['key'], sim)},", w, h, nowin)]
        b = box_of(cut, area[2], area[3], d["key"])
        box = [area[0] + b[0], area[1] + b[1], b[2], b[3]]
        seen = [sum(1 for a in x[3::4] if a > 70) for x in cut] or [0]
        best = seen.index(sorted(seen)[len(seen) * 3 // 4])  # 縮圖挑東西比較完整的那格
    d["box"] = [round(box[0] / w, 4), round(box[1] / h, 4), round(box[2] / w, 4), round(box[3] / h, 4)]
    bx, by, bw, bh = d["box"]
    crop = f"crop=iw*{bw}:ih*{bh}:iw*{bx}:ih*{by}"
    png = run([ff, "-v", "error", "-ss", f"{(best + .5) * span / max(1, len(raw)):.2f}", "-i", str(p), "-frames:v", "1", "-vf", f"{key_filter(d['key'], sim)},{crop},scale='min(720,iw)':-2", "-f", "image2pipe", "-c:v", "png", "-"], nowin).stdout
    if not png:
        raise ValueError("這個檔案讀不到畫面")
    d.update(thumb="data:image/png;base64," + base64.b64encode(png).decode(), sim=sim)
    cache.mkdir(exist_ok=True)
    f.write_text(json.dumps(d), encoding="utf-8")
    return d


WEBM = ["-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p", "-b:v", "0", "-crf", "20", "-deadline", "realtime", "-cpu-used", "6", "-row-mt", "1", "-auto-alt-ref", "0"]
AUDIO_CODEC = {"mp4": ["-c:a", "aac", "-b:a", "256k"], "mov": ["-c:a", "pcm_s16le"], "webm": ["-c:a", "libopus", "-b:a", "160k"]}


def command(ff, m, src, d, back, cap, out, kind):
    """組出 ffmpeg 指令。m：x y w（裁切後素材在 1920 畫面上的位置）、t0、len、loop、in、out、vol、fps、sim"""
    fps, ln, T = int(m["fps"]), float(m["len"]), .24
    bx, by, bw, bh = d["box"]
    w = max(8, float(m["w"]))
    h = w * (d["h"] * bh) / (d["w"] * bw)
    cx, cy = float(m["x"]) + w / 2, float(m["y"]) + h / 2
    ins, outs = m.get("in", "pop"), m.get("out", "pop")
    s, dx, dy = "1", "0", "0"
    q, z = f"(t/{T})", f"(({ln}-t)/{T})"
    side = f"{W - cx + w / 2:.1f}" if cx > W / 2 else f"{-(cx + w / 2):.1f}"
    if ins == "pop":  # 衝過頭一點再彈回來
        s = f"if(lt(t,{T}),max(0.02,1+2.7*pow({q}-1,3)+1.7*pow({q}-1,2)),{s})"
    if outs == "pop":
        s = f"if(gt(t,{ln - T}),max(0.02,{z}*(2-{z})),{s})"
    ease_in, ease_out = f"pow(1-min(1,{q}),3)", f"pow(1-max(0,min(1,{z})),3)"
    for how, e in ((ins, ease_in), (outs, ease_out)):
        if how == "up":
            dy += f"+{H - cy + h / 2:.1f}*{e}"
        if how == "side":
            dx += f"+({side})*{e}"
    f = [f"fps={fps}", key_filter(d["key"], float(m.get("sim", .15))), f"crop=iw*{bw}:ih*{bh}:iw*{bx}:ih*{by}"]
    # 淡入淡出要排在縮放前面：彈出時每格大小都不同，新版 ffmpeg（9.1）的 fade 遇到大小改變會直接失敗
    for how, a in ((ins, "in:st=0"), (outs, f"out:st={max(0, ln - .2):.3f}")):
        if how == "fade":
            f.append(f"fade=t={a}:d=0.2:alpha=1")
    if s == "1":
        f.append(f"scale={round(w)}:{round(h)}:flags=lanczos")
    else:
        f.append(f"scale=w='max(2,trunc({w:.1f}*({s})))':h='max(2,trunc({h:.1f}*({s})))':flags=bicubic:eval=frame")
    cmd = [ff, "-v", "error", "-y"]
    if m.get("loop"):
        cmd += ["-stream_loop", "-1"]
    cmd += ["-ss", f"{float(m.get('t0', 0)):.3f}", "-t", f"{ln:.3f}", "-i", str(src)]
    n, g = 1, []
    if back:
        cmd += ["-loop", "1", "-framerate", str(fps), "-t", f"{ln:.3f}", "-i", str(back)]
        g.append(f"[{n}:v]scale={W}:{H},format=rgba[bg]")
        n += 1
    else:
        g.append(f"color=c=black@0:s={W}x{H}:r={fps}:d={ln:.3f},format=rgba[bg]")
    g.append("[0:v]setpts=PTS-STARTPTS," + ",".join(f) + "[m]")
    g.append(f"[bg][m]overlay=x='{cx:.1f}-w/2+{dx}':y='{cy:.1f}-h/2+{dy}':format=rgb:eof_action=pass[a]")
    last = "a"
    if cap:
        cmd += ["-loop", "1", "-framerate", str(fps), "-t", f"{ln:.3f}", "-i", str(cap)]
        g.append(f"[{n}:v]format=rgba,fade=t=in:st=0.1:d=0.15:alpha=1,fade=t=out:st={max(0, ln - .2):.3f}:d=0.2:alpha=1[t]")
        g.append(f"[{last}][t]overlay=0:0:format=rgb[b]")
        last, n = "b", n + 1
    g.append(f"[{last}]scale=out_color_matrix=bt709:out_range=tv[v]")
    maps = ["-map", "[v]"]
    if d["audio"] and float(m.get("vol", 1)) > 0:  # 迷因的音量差很多，先拉到差不多再乘上使用者的音量
        g.append(f"[0:a]asetpts=PTS-STARTPTS,loudnorm=I=-20:TP=-3:LRA=11,aresample=48000,volume={float(m['vol']):.2f},alimiter=limit=0.9:level=0,afade=t=in:d=0.01,afade=t=out:st={max(0, ln - .12):.3f}:d=0.12,apad,atrim=0:{ln:.3f},aformat=channel_layouts=stereo[s]")
        maps += ["-map", "[s]", *AUDIO_CODEC[kind]]
    codec = ["-c:v", "libx264", "-preset", "medium", "-crf", "14", "-pix_fmt", "yuv420p", "-movflags", "+faststart"] if kind == "mp4" else WEBM if kind == "webm" else \
        ["-c:v", "prores_ks", "-profile:v", "4444", "-pix_fmt", "yuva444p10le", "-alpha_bits", "8", "-qscale:v", "9", "-vendor", "apl0"]
    return cmd + ["-filter_complex", ";".join(g), *maps, *codec, "-r", str(fps), "-t", f"{ln:.3f}",
                  "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", str(out)]
