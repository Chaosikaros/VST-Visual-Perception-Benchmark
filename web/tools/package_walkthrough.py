"""Create chaptered MP4s and an offline index from record_walkthrough.cjs output."""
import csv
import html
import json
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

out = Path(sys.argv[1] if len(sys.argv) > 1 else "output/playwright/walkthrough").resolve()
players = []
for key, name in [("mobile-zh", "手机中文"), ("desktop-en", "电脑英文")]:
    src = out / (key + ".webm")
    audit = json.loads((out / "exports" / key / "audit.json").read_text(encoding="utf-8"))
    duration = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", src], text=True))
    marks = audit["marks"]
    marks[0]["ms"] = 0
    lines = [";FFMETADATA1", f"title=VST Lab · {name} · 模拟测试"]
    buttons = []
    for i, mark in enumerate(marks):
        ms = mark["ms"]
        end = marks[i + 1]["ms"] if i + 1 < len(marks) else round(1000 * duration)
        assert ms < end <= round(1000 * duration)
        title = mark["title"]
        lines.extend(["[CHAPTER]", "TIMEBASE=1/1000", f"START={ms}", f"END={end}", f"title={title}"])
        sec = int(ms / 1000)
        buttons.append(f'<button data-sec="{ms / 1000:.3f}"><span>{sec // 60}:{sec % 60:02}</span> {html.escape(title)}</button>')
    with tempfile.TemporaryDirectory() as td:
        meta = Path(td) / "chapters.txt"
        meta.write_text("\n".join(lines) + "\n", encoding="utf-8")
        dest = out / (key + ".mp4")
        subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", src, "-f", "ffmetadata", "-i", meta,
                        "-map", "0:v:0", "-map_metadata", "1", "-map_chapters", "1",
                        "-an", "-c:v", "libx264", "-crf", "17", "-preset", "veryfast", "-pix_fmt", "yuv420p", "-movflags", "+faststart", dest], check=True)
    scan = json.loads(subprocess.check_output(["ffprobe", "-v", "error", "-show_chapters", "-show_streams", "-of", "json", dest], encoding="utf-8"))
    video = next(s for s in scan["streams"] if s["codec_type"] == "video")
    assert len(scan["chapters"]) == len(marks) and video["width"] == audit["viewport"]["width"] and video["height"] == audit["viewport"]["height"]
    print(key, duration, video["width"], video["height"], len(scan["chapters"]), "chapters")
    players.append(f'<section><h2>{name}</h2><p>{video["width"]} × {video["height"]} · {int(duration)//60} 分 {round(duration)%60} 秒 · 4 轮完整测试</p><div class="layout"><video controls playsinline preload="metadata" src="{key}.mp4"></video><div class="chapters">{"".join(buttons)}</div></div></section>')

with zipfile.ZipFile(out / "simulated-exports.zip", "w", compression=zipfile.ZIP_DEFLATED) as archive:
    for f in sorted((out / "exports").rglob("*")):
        if f.is_file():
            archive.write(f, f.relative_to(out / "exports"))
page = """<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>VST Lab · 完整测试录像</title><style>
*{box-sizing:border-box}body{margin:0;background:#f4f6f3;color:#1e3831;font:16px/1.6 system-ui,"Microsoft YaHei",sans-serif}main{max-width:1150px;margin:auto;padding:32px 16px}small{color:#457461}h1,h2{margin:4px 0}p{margin:6px 0 14px}section{border:1px solid #c9d6cc;border-radius:12px;background:white;padding:20px;margin:16px 0}.layout{display:grid;grid-template-columns:minmax(0,1fr) minmax(240px,.48fr);gap:14px;align-items:start}video{width:100%;max-height:600px;background:#172d29}.chapters{display:grid;max-height:600px;overflow:auto;gap:4px}button{color:#154d41;background:#edf4ee;border:1px solid #ccdad0;border-radius:4px;font:inherit;text-align:left;padding:5px 8px;cursor:pointer}span{font-variant-numeric:tabular-nums}a{color:#186549}@media(max-width:720px){.layout{grid-template-columns:1fr}.chapters{max-height:240px}}
</style><main><small>VST Lab / 网页回归测试</small><h1>完整测试录像</h1><p>每段录像均从工作台开始，完成视力、使用亮度计的对比敏感度、跳过亮度计的对比敏感度，以及四组同时排列的 100-Hue。可点击章节跳转。</p>
<p>录像使用 Chrome 桌面和触屏模拟。作答、银行卡尺寸、观看距离及亮度计读数均为模拟输入。两个录制会话均使用独立的临时浏览器配置。<a href="simulated-exports.zip" download>下载八轮结果截图、JSON、CSV 和测试日志</a></p>"""
page += "".join(players) + """</main><script>document.addEventListener('click',e=>{const b=e.target.closest('button[data-sec]');if(!b)return;const v=b.closest('section').querySelector('video');v.currentTime=Number(b.dataset.sec);v.play().catch(()=>{});});</script></html>"""
(out / "index.html").write_text(page, encoding="utf-8")

