# 一格科学 · 教学短片

给合作小学《科学》课时页做的动画讲解片。一条片对应一节课，嵌在网页课时页的视频块里播。

## 已有片子

| 片子 | 对应课 | 时长 | 状态 |
|---|---|---|---|
| `pinhole/` 小孔成像 | 五年级上册 第二单元 第2课《光是怎样传播的》 | 68.9 秒 | 已上线 |

## 目录

```
pinhole/
├── film.json          剧本：9 幕、14 句旁白、片长与内容约束
├── scene.js           自由画面：光路 / 穿孔交叉 / 树荫光斑，全部手写绘制
├── facts.md           事实账本：每个说法的依据、明确不能说的两个错误说法
├── voice/
│   ├── manifest.json  每句录音登记（改字幕会按原文自动认领，别删）
│   ├── todo.json      还差哪几句没配音
│   ├── line-*.wav     切好的逐句录音
│   └── ref/narrator.wav  5 秒样音，定声线用
└── out/
    └── 小孔成像.mp4   成片（1080p，唯一入库的渲染产物）
```

`out/` 里其余东西（帧序列、静帧、拼板、质检报告）都是中间产物，不进库。

## 重出片子

```powershell
$C = "C:\Users\user\AppData\Local\Doubao\User Data\Default\.doubao\agent_mode\workspace\.skills\code2video"
$F = "<仓库根>\films\pinhole"

node "$C\tools\make.mjs" $F build              # 合成音轨、算时长
node "$C\tools\make.mjs" $F stills 27 42       # 抽静帧看画面，产物在 out/stills
node "$C\tools\make.mjs" $F check              # 质检：时长、响度、文字出界、内容约束
node "$C\tools\make.mjs" $F film               # 渲染成片
```

## 配音

本机没有合成语音，走的是平台的 `text_to_audio_plus` / `audio_to_audio_plus`：先用 5 秒样音定声线，再用它当参考音生成每一幕整段，下载后 `make.mjs voices split` 按停顿切回逐句。参考音短链会过期，失效就重走"样音 → 下载 → 上传 → 取直链"。

## 接进网页

片子压成 720p 放 `kexue-lab/public/films/light-2.mp4`（2.4 MB），课时数据里的 `film` 字段指向它，`LessonFilm` 组件负责播。**改了片子要重新压缩并替换这两个文件，然后重新发布。**

## 两条不能写错的

1. 不能说"孔越小像越大"——像的大小由物距和像距决定。
2. 不能说"像被小孔翻过来"——是上下两端的光在小孔处交叉造成的。

片尾已注明"画面为示意动画，距离未按真实比例"。
