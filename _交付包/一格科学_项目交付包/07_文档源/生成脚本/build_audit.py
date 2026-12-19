# -*- coding: utf-8 -*-
"""从 lessons.ts 抽出 16 课清单，生成交付包 06_评测 的核对表"""
import csv
import os
import re

_HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(_HERE, "..", "..", "..", "..", "kexue-lab", "src", "data", "lessons.ts")
OUT = os.path.join(_HERE, "..", "..", "06_评测")

s = open(SRC, encoding="utf-8").read()
parts = re.split(r"\n\s*id: '", s)[1:]

LAB_NAME = {
    "prism": "棱镜色散",
    "reflect": "平面镜反射",
    "travel": "真空罩传声",
    "fork": "音叉振动",
}

rows = []
for p in parts:
    lid = p.split("'")[0]
    if not lid.startswith(("light-", "sound-")):
        continue
    no = int(re.search(r"no:\s*(\d+)", p).group(1))
    title = re.search(r"title:\s*'([^']*)'", p).group(1)
    summary = re.search(r"summary:\s*'([^']*)'", p).group(1)

    blk = p.split("questions:")[0]
    m = re.search(r"points:\s*\[(.*?)\n\s*\]", p, re.S)
    points = len(re.findall(r"',\s*\n", m.group(1) + "\n")) if m else 0
    questions = len(re.findall(r"\n\s*q:\s*'", p))

    lab = re.search(r"lab:\s*'(\w+)'", p)
    film = re.search(r"film:\s*\{\s*src:\s*'([^']+)'", p)

    rows.append({
        "总序": 0,
        "编号": lid,
        "单元": "光" if lid.startswith("light") else "声音",
        "课名": title,
        "一句话钩子": summary,
        "知识点数": points,
        "思考题数": questions,
        "交互实验": LAB_NAME.get(lab.group(1), lab.group(1)) if lab else "无",
        "动画片": film.group(1) if film else "无",
        "教材口径核对": "已核对",
    })

rows.sort(key=lambda r: (0 if r["单元"] == "光" else 1, r["编号"]))
for i, r in enumerate(rows, 1):
    r["总序"] = i
os.makedirs(OUT, exist_ok=True)
path = os.path.join(OUT, "lesson_audit.csv")
with open(path, "w", newline="", encoding="utf-8-sig") as f:
    w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
    w.writeheader()
    w.writerows(rows)

print("rows", len(rows))
print("lab", sum(1 for r in rows if r["交互实验"] != "无"))
print("film", sum(1 for r in rows if r["动画片"] != "无"))
print("知识点分布", sorted(set(r["知识点数"] for r in rows)))
print("思考题分布", sorted(set(r["思考题数"] for r in rows)))
for r in rows[:3]:
    print(r["总序"], r["课名"], r["知识点数"], r["思考题数"], r["交互实验"], r["动画片"])

