# -*- coding: utf-8 -*-
"""一格科学 · 泳道图（五条职责 × 八个阶段）"""
import os

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyArrowPatch, FancyBboxPatch, Rectangle
import matplotlib.font_manager as fm

for name in ("Microsoft YaHei", "SimHei", "Noto Sans CJK SC"):
    if any(name in f.name for f in fm.fontManager.ttflist):
        plt.rcParams["font.sans-serif"] = [name]
        break
plt.rcParams["axes.unicode_minus"] = False

LANES = [
    ("输入与授权", "#E9F0E4"),
    ("内容建模", "#DDEAD4"),
    ("交互与渲染", "#D0E2C5"),
    ("视频管线", "#E4EFDA"),
    ("评测与分发", "#D6E6CD"),
]
STAGES = ["课本输入", "结构拆解", "内容撰写", "实验建模", "视频制作", "页面装配", "质检发布", "复盘迭代"]

X0, XR = 1.62, 8.58
W = (XR - X0) / len(STAGES)
LANE_H = 0.95
TOP = 4.90
INK = "#1E3A2B"
EDGE = "#A8BCA6"

BOXES = [
    (0, 0, "课本照片 / 电子版\n版本与课次确认"),
    (0, 7, "课堂反馈\n没听懂的那一句"),
    (1, 1, "拆成 16 条课时记录\n字段定死 ILesson"),
    (1, 2, "三知识点 + 两思考题\n逐条对教材口径"),
    (2, 3, "4 个参数化实验\n棱镜 / 镜面\n真空 / 音叉"),
    (2, 5, "课时页自动装配\n实验块与视频块"),
    (3, 3, "剧本 9 幕\n一句对准一个现象"),
    (3, 4, "画面全部用代码画\n自建 three 场景"),
    (3, 5, "AI 配音 14 句\n响度 -14 LUFS"),
    (3, 6, "720p 压到 2.4 MB\n放进 public/films"),
    (4, 6, "六条约束自检\n全部 6/6 通过"),
    (4, 7, "构建 → 发布\n匿名链接可直开"),
]

fig, ax = plt.subplots(figsize=(17.4, 8.8))


def cx(col):
    return X0 + W * (col + 0.5)


def cy(lane):
    return TOP - LANE_H * (lane + 0.5)


# 泳道
for i, (name, color) in enumerate(LANES):
    y_top = TOP - LANE_H * i
    ax.add_patch(
        Rectangle((0.62, y_top - LANE_H), XR + 0.12 - 0.62, LANE_H,
                  facecolor=color, edgecolor="#C9D7C6", linewidth=0.8, zorder=1)
    )
    ax.text(1.12, y_top - LANE_H / 2, name, ha="center", va="center",
            fontsize=11.5, fontweight="bold", color=INK, zorder=3)

# 阶段分隔与表头
for j, s in enumerate(STAGES):
    x = X0 + W * j
    ax.plot([x, x], [TOP - LANE_H * len(LANES), TOP], color="#C3D2C0",
            linewidth=0.7, linestyle=(0, (2, 2)), zorder=2)
    ax.text(x + W / 2, TOP + 0.12, s, ha="center", va="bottom",
            fontsize=11, color="#3E5A44", fontweight="bold")
ax.plot([XR, XR], [TOP - LANE_H * len(LANES), TOP], color="#C3D2C0", linewidth=0.7,
        linestyle=(0, (2, 2)), zorder=2)

# 标题
ax.text(X0 - 0.9, 5.78, "一格科学：一条课本照片走到可用课堂页面的路径",
        ha="left", va="center", fontsize=16.5, fontweight="bold", color=INK)
ax.text(X0 - 0.9, 5.48, "纵向按职责分层，横向按时间推进；橙色虚线是课堂反馈回灌到内容的回路",
        ha="left", va="center", fontsize=10, color="#5C6B79")

# 盒子
for lane, col, text in BOXES:
    x, y = cx(col), cy(lane)
    w, h = W * 0.94, 0.62
    ax.add_patch(FancyBboxPatch((x - w / 2, y - h / 2), w, h,
                                boxstyle="round,pad=0.02,rounding_size=0.08",
                                facecolor="white", edgecolor=EDGE, linewidth=1.0, zorder=4))
    ax.text(x, y, text, ha="center", va="center", fontsize=8.9,
            color=INK, zorder=5, linespacing=1.55)


def h(a, b, lane, dashed=False):
    x1, x2 = cx(a) + W * 0.43, cx(b) - W * 0.43
    y = cy(lane)
    ax.add_patch(FancyArrowPatch((x1, y), (x2, y),
                                 arrowstyle="-|>", mutation_scale=13,
                                 color="#5B7F63", linewidth=1.3, zorder=3,
                                 linestyle="--" if dashed else "-"))


def v(a, b, col, from_bottom=True):
    x = cx(col)
    y1 = cy(a) + (-0.31 if from_bottom else 0.31)
    y2 = cy(b) + (0.31 if from_bottom else -0.31)
    ax.add_patch(FancyArrowPatch((x, y1), (x, y2),
                                 arrowstyle="-|>", mutation_scale=13,
                                 color="#5B7F63", linewidth=1.3, zorder=3))


h(1, 2, 1)                 # 拆课 → 撰写
h(2, 5, 2)                 # 撰写 → 装配
h(3, 4, 3)                 # 剧本 → 画面
h(4, 5, 3)                 # 画面 → 配音
h(5, 6, 3)                 # 配音 → 压缩
h(6, 7, 4)                 # 质检 → 发布
v(0, 1, 1, from_bottom=True)     # 输入 → 拆课
v(1, 2, 3, from_bottom=True)     # 撰写 → 场景
v(3, 2, 5, from_bottom=False)    # 视频块 → 装配
v(2, 4, 6, from_bottom=False)    # 装配 → 质检

# 橙色虚线回路：发布后的课堂反馈回到内容层
FR = XR + 0.30
ax.add_patch(FancyArrowPatch((cx(7) + W * 0.36, cy(4)), (FR, cy(4)),
                             arrowstyle="-", color="#B4633C", linewidth=1.4,
                             linestyle=(0, (4, 3)), zorder=3))
ax.add_patch(FancyArrowPatch((FR, cy(4)), (FR, cy(0)),
                             arrowstyle="-", color="#B4633C", linewidth=1.4,
                             linestyle=(0, (4, 3)), zorder=3))
ax.add_patch(FancyArrowPatch((FR, cy(0)), (cx(7) + W * 0.40, cy(0)),
                             arrowstyle="-|>", mutation_scale=13,
                             color="#B4633C", linewidth=1.4,
                             linestyle=(0, (4, 3)), zorder=3))
ax.text(FR + 0.24, (cy(0) + cy(4)) / 2, "课堂反馈回灌", rotation=90,
        ha="center", va="center", fontsize=9.5, color="#B4633C")

# 图例
ax.text(X0 - 0.9, -0.22, "每一层只交一种东西：内容层交结构化课时，渲染层交组件，视频层交一个 mp4，分发层交链接与质检报告。",
        ha="left", va="center", fontsize=9.5, color="#5C6B79")

ax.set_xlim(0, 10.35)
ax.set_ylim(-0.45, 6.12)
ax.axis("off")
fig.subplots_adjust(left=0.01, right=0.99, top=0.99, bottom=0.01)

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "03_图表", "swimlane.png")
fig.savefig(out, dpi=195, bbox_inches="tight", facecolor="white")
print("saved", out)
