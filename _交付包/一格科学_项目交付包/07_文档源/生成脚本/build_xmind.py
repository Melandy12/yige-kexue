# -*- coding: utf-8 -*-
"""一格科学 · 生成 xmind（41 主题：1 根 + 5 支 + 35 叶）

xmind 本质是个 zip，里面三条 entry：content.json / metadata.json / manifest.json
"""
import json
import os
import zipfile

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "04_导图", "一格科学_需求与技术分析.xmind")

_seq = [0]


def T(title, children=None, note=None):
    _seq[0] += 1
    node = {"id": "t%03d" % _seq[0], "class": "topic", "title": title}
    if children:
        node["children"] = {"attached": children}
    if note:
        node["notes"] = {"plain": {"content": note}}
    return node


ROOT = T("一格科学 · 小学科学互动学习平台", [
    T("需求与定位", [
        T("需求单位：某小学",
          note="小学科学课，2026 教科版，五年级上册。"),
        T("使用者：五年级学生 + 科学教师",
          note="学生自己看，教师投屏上课。两端共用同一套页面，不做两套。"),
        T("现痛点：原理停在纸面，缺生动体验",
          note="需求方原话：学生对科学原理的理解只是纸面上，缺乏生动体验，并不真的理解。"),
        T("硬指标：效果要好过读课本与听课",
          note="这是教学效果判断，不是工程判断。目前没有前测后测数据，是本项目最大的空白。"),
        T("社区要求：案例可分享、他人可点赞",
          note="需求第三条。当前只做到形态，数据在浏览器本地，跨用户不成立。"),
        T("边界：不做题库、家长端、成绩分析",
          note="做了会把项目拽成教务系统，偏离把现象讲清楚这个目标。"),
        T("交付形态：公网网页，大屏与手机都能开",
          note="妙搭托管，匿名可读，不需要登录。"),
    ]),
    T("内容体系", [
        T("教材：2026 教科版 五年级上册",
          note="按通用教科版排，先光后声。"),
        T("第二单元《光》8 课", note="第 1 至 8 课，含光源、光是怎样传播的、光的反射、棱镜等。"),
        T("第三单元《声音》8 课", note="第 9 至 16 课，含声音的产生、传播、听到声音、音叉等。"),
        T("每课结构：3 知识点 + 2 思考题 + 1 句钩子",
          note="思考题默认折叠，点开才给答案，避免直接看结论。"),
        T("排序原则：先光后声，按课次编号",
          note="路由 /light/1-8 与 /sound/1-8，编号与教材课次一一对应。"),
        T("校对方式：逐条对课本照片核口径",
          note="16 课全部人工核对过，没有一条是模型直接生成后未审的。"),
        T("内容源：src/data/lessons.ts 单一来源",
          note="改内容只改这一个文件，页面不写死任何知识点。"),
    ]),
    T("交互实验", [
        T("棱镜色散：转角度看七色分开",
          note="DispersionLab。拖棱镜角度，屏上色带跟着移动，说明白光由多色组成。"),
        T("平面镜反射：拖镜面看两角相等",
          note="ReflectionLab。入射光线与镜面夹角改变时，反射光线对称跟随。"),
        T("真空罩：抽气看声波消失",
          note="TravelLab。抽气过程中分子变稀，声波逐渐传不出去，对应声音需要介质。"),
        T("音叉振动：敲一下看波形同步",
          note="TuningForkLab。力度可调，波形与疏密波同步抖动。"),
        T("技术：three.js 参数化场景，共用相机与光照",
          note="四个实验不是四个小程序，共用同一套相机与光照约定，参数由课时页传入。"),
        T("装配：课时数据填 lab 字段即挂载",
          note="加第五个实验 = 写几何进 three/ + 课时数据填一个字段，不用动页面。"),
        T("目前覆盖 4/16 课", note="其余 12 课只有静态知识点，是否补看课堂数据。"),
    ]),
    T("视频管线", [
        T("体裁：60 至 90 秒讲解片",
          note="小孔成像实际 68.9 秒，9 幕，14 句配音。"),
        T("选题判据：有看不见的中间过程才做",
          note="小孔成像必须看到两束光在小孔处互换位置，静态图画不出来，所以值得做。"),
        T("剧本：9 幕，一句对准一个现象",
          note="一幕只讲一件事，不铺陈背景。"),
        T("画面：全部用代码画，零外部素材",
          note="不依赖任何网络图片或第三方模型，避免版权问题。"),
        T("配音：AI 合成 14 句，片尾标注",
          note="生成式内容需要明示，片尾已标注。"),
        T("指标：-14.1 LUFS，停帧 0.0%，安全区 0 处",
          note="响度按网络视听 -15±2；连续两帧无变化占比 0.0%；文字出界 0 处；内容约束 6/6。"),
        T("成片：1080p 母版 + 720p 网页版 2.4 MB",
          note="母版 50.6 MB 留在 films 仓库，网页只放 720p，手机流量友好。"),
    ]),
    T("分发与社区", [
        T("托管：妙搭平台，release 172 个文件",
          note="产物 5.3 MB，构建 792 ms，零环境变量。"),
        T("访问：匿名可开，无需登录",
          note="分享到群里，别人点开直接能看，不会先撞登录页。注意线上 HEAD 返回 404，GET 才 200。"),
        T("路由：8 条，写进 routes.json",
          note="/ /lesson /light /light/:no /sound /sound/:no /wall /teacher。"),
        T("作品墙：投稿 + 点赞，存 localStorage",
          note="刷新不丢，换设备就没了，页脚已明写。"),
        T("教师端：可见投稿列表",
          note="本地版，用于演示处理流程。"),
        T("已知缺口：无后端，跨人不成立",
          note="两个人在两台电脑上，点赞数各算各的，投稿也传不到对方。补这个需要账号、数据库、审核流。"),
        T("合规：页脚标教材出处，片尾标 AI 配音",
          note="内容按 2026 教科版章节编排，出处可查；配音为 AI 合成并明示。"),
    ]),
], note="交付：16 课学习页 + 4 个 WebGL 实验 + 1 条动画片 + 作品墙 + 教师端。公网匿名可读。")

root = ROOT
root["structureClass"] = "org.xmind.ui.logic.right"

sheet = {
    "id": "sheet-1",
    "class": "sheet",
    "title": "一格科学 需求与技术分析",
    "rootTopic": root,
    "topicPositioning": "fixed",
}

content = [sheet]
metadata = {"creator": {"name": "XMind", "version": "24.04.10311"}, "activeSheetId": "sheet-1"}
manifest = {"file-entries": {"content.json": {}, "metadata.json": {}}}

os.makedirs(os.path.dirname(OUT), exist_ok=True)
with zipfile.ZipFile(OUT, "w", zipfile.ZIP_DEFLATED) as z:
    z.writestr("content.json", json.dumps(content, ensure_ascii=False))
    z.writestr("metadata.json", json.dumps(metadata, ensure_ascii=False))
    z.writestr("manifest.json", json.dumps(manifest, ensure_ascii=False))


def count(node):
    n = 1
    for ch in node.get("children", {}).get("attached", []):
        n += count(ch)
    return n


print("saved", OUT, os.path.getsize(OUT), "bytes,", count(root), "topics")
