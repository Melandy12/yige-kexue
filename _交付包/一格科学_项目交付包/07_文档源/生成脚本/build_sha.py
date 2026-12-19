# -*- coding: utf-8 -*-
"""为 01_参赛包/agent_team.zip 生成 SHA256 校验清单"""
import hashlib
import os
import zipfile

PKG = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
ZIP = os.path.join(PKG, "01_参赛包", "agent_team.zip")
OUT = os.path.join(PKG, "01_参赛包", "SHA256.txt")

lines = [
    "# 一格科学 · 参赛包校验清单",
    "# 生成 2026-12-19 · 校验方式：Get-FileHash -Algorithm SHA256",
    "# 用法：certutil -hashfile agent_team.zip SHA256，与下面第一条比对",
    "",
]

with open(ZIP, "rb") as f:
    zhash = hashlib.sha256(f.read()).hexdigest()
lines.append("%s  agent_team.zip" % zhash)
lines.append("")
lines.append("## agent_team.zip 内文件（按路径排序）")

with zipfile.ZipFile(ZIP) as z:
    for name in sorted(z.namelist()):
        h = hashlib.sha256(z.read(name)).hexdigest()
        lines.append("%s  %s" % (h, name))

open(OUT, "w", encoding="utf-8").write("\n".join(lines) + "\n")
print("saved", OUT, len(lines) - 3, "entries")
