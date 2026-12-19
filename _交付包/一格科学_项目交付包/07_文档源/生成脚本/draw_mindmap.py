# -*- coding: utf-8 -*-
"""一格科学 · 思维导图预览（五支骨架）"""
import os

import matplotlib

matplotlib.use("Agg")
import matplotlib.font_manager as fm
import matplotlib.pyplot as plt
from matplotlib.patches import FancyArrowPatch, FancyBboxPatch

for name in ("Microsoft YaHei", "SimHei", "Noto Sans CJK SC"):
    if any(name in f.name for f in fm.fontManager.ttflist):
        plt.rcParams["font.sans-serif"] = [name]
        break
plt.rcParams["axes.unicode_minus"] = False

INK = "#1E3A2B"
ROOT_BG = "#1E3A2B"

BRANCHES = [
    ("需求与定位", "#4C8C3F",
     ["五年级学生", "课本变可交互资料", "效果要好过听课", "案例可分享点赞"]),
    ("内容体系", "#6BA557",
     ["教科版 光 8 课", "声 8 课", "每课 3+2 结构", "逐条对教材口径"]),
    ("交互实验", "#5E9C4A",
     ["棱镜色散", "平面镜反射", "真空罩传声", "音叉振动"]),
    ("视频管线", "#8CBE72",
     ["9 幕剧本", "画面全用代码画", "AI 配音 14 句", "720p 2.4 MB"]),
    ("分发与社区", "#C89B2E",
     ["妙搭托管", "匿名链接可直开", "作品墙 + 点赞", "教师端待接后端"]),
]

YS = [6.0, 3.0, 0.0, -3.0, -6.0]
ROOT_X, BR_X, LEAF_X = 0.0, 4.35, 7.9
ROOT_W, BR_W, LEAF_W = 2.7, 2.05, 2.5
ROOT_H, BR_H, LEAF_H = 1.05, 0.80, 0.62

fig, ax = plt.subplots(figsize=(15.6, 11.6))


def box(x, y, w, h, text, fc, ec, fontsize, tc="white", bold=True):
    ax.add_patch(FancyBboxPatch((x - w / 2, y - h / 2), w, h,
                                boxstyle="round,pad=0.02,rounding_size=0.12",
                                facecolor=fc, edgecolor=ec, linewidth=1.2, zorder=4))
    ax.text(x, y, text, ha="center", va="center", fontsize=fontsize,
            color=tc, fontweight="bold" if bold else "normal", zorder=5)


def link(p1, p2, color, rad=0.0, lw=1.5):
    ax.add_patch(FancyArrowPatch(p1, p2, arrowstyle="-", mutation_scale=1,
                                 connectionstyle=f"arc3,rad={rad}",
                                 color=color, linewidth=lw, zorder=3,
                                 shrinkA=0, shrinkB=0))


# 根
box(ROOT_X, 0, ROOT_W, ROOT_H, "一格科学\n小学科学互动学习平台", ROOT_BG, ROOT_BG, 13.5)
ax.text(ROOT_X, -1.02, "2026 教科版 · 五年级上册 · 光与声", ha="center", va="center",
        fontsize=9.5, color="#5C6B79")

for (bname, color, leaves), yb in zip(BRANCHES, YS):
    link((ROOT_X + ROOT_W / 2, 0), (BR_X - BR_W / 2, yb), color, rad=0.06, lw=2.0)
    box(BR_X, yb, BR_W, BR_H, bname, color, color, 11.5)

    offsets = [1.15, 0.38, -0.38, -1.15]
    for leaf, dy in zip(leaves, offsets):
        yl = yb + dy
        link((BR_X + BR_W / 2, yb), (LEAF_X - LEAF_W / 2, yl), color, rad=0.08, lw=1.1)
        box(LEAF_X, yl, LEAF_W, LEAF_H, leaf, "#FFFFFF", color, 9.6,
            tc="#2C3E33", bold=False)

ax.text(-1.62, 7.95, "一格科学：需求与技术分析导图", ha="left", va="center",
        fontsize=17, fontweight="bold", color=INK)
ax.text(-1.62, 7.44, "五支骨架，26 个主题；这条课到底要解决什么、拿什么实现、卡在哪",
        ha="left", va="center", fontsize=10.2, color="#5C6B79")

ax.text(-1.62, -8.15, "完整 41 主题、含备注版本见 04_导图 里的 xmind；这张图只留骨架，方便评审一眼看清结构。",
        ha="left", va="center", fontsize=9.5, color="#5C6B79")

ax.set_xlim(-1.75, 9.45)
ax.set_ylim(-8.6, 8.45)
ax.axis("off")
fig.subplots_adjust(left=0.01, right=0.99, top=0.99, bottom=0.01)

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "03_图表", "mindmap_preview.png")
fig.savefig(out, dpi=195, bbox_inches="tight", facecolor="white")
print("saved", out)

