# 一格科学 · 源码包说明

这份目录不含 `node_modules`、不含构建产物、不含视频母版，只放**能看懂、能接手、能重跑**的那部分。

完整的可运行工程在 `<仓库根>\kexue-lab`，本目录是它的关键子集 + 三份说明文档。

## 在线地址

```
https://xcnw6w23ldqi.doubao.link/app/app_17m7cwqtbcn
```

匿名可开，不用登录，手机和电脑都能看。发到群里，别人点开就能用。

探测这套托管请用 GET，不要用 HEAD —— HEAD 一律返回 404。

---

## 先读哪份

| 想知道什么 | 读哪份 |
|---|---|
| 这东西为什么这么设计、每个决定背后的取舍 | `一格科学_技术方案.md` |
| 怎么把工程跑起来、改内容改哪里 | 本文件 |
| 让 AI 或新人接手时，哪些地方不许动 | `AGENT.md` |
| 视频怎么重出 | `skills/video-film/SKILL.md` |

---

## 目录对照

```
05_源码/
├── 一格科学_技术方案.md        设计文档，12 节
├── README.md                   本文件
├── AGENT.md                    接手须知与禁区
├── package.json                依赖清单
├── vite.config.ts              构建配置（端口 27341，产物进 dist/output）
├── tsconfig.json
├── spark.json                  托管平台应用标识
├── src/
│   ├── app.tsx                 8 条路由
│   ├── data/
│   │   ├── lessons.ts          ★ 16 课全部内容，唯一内容源，27 KB
│   │   ├── lesson.ts           膳食健康原型的食物与曲线数据
│   │   ├── chapters.ts         两章的章头文案
│   │   ├── headlines.ts        章目录上的一句话钩子
│   │   ├── wall.ts             作品墙的初始样例
│   │   └── teacher.ts          教师端初始数据
│   ├── pages/
│   │   ├── HomePage/           首页
│   │   ├── ChapterPage/        章目录
│   │   ├── LessonView/         ★ 课时页装配器，5 KB，所有课都走它
│   │   ├── WallPage/           作品墙
│   │   └── TeacherPage/        教师端
│   ├── components/
│   │   ├── LessonFilm.tsx      视频块，1.2 KB
│   │   ├── DispersionLab.tsx   棱镜色散，20 KB
│   │   ├── ReflectionLab.tsx   平面镜反射，16 KB
│   │   ├── TravelLab.tsx       真空罩传声，13 KB
│   │   ├── TuningForkLab.tsx   音叉振动，13 KB
│   │   └── Layout.tsx          全站外壳
│   ├── three/
│   │   ├── prism.ts            棱镜几何与色散
│   │   ├── reflect.ts          平面镜与光线
│   │   └── sound.ts            真空罩与声波
│   ├── lib/
│   │   ├── base.ts             ★ 静态资源前缀，写错就是线上全 404
│   │   └── store.ts            localStorage 读写
│   ├── tailwind-theme.css      配色与字号变量
│   └── typography.css          字体与行高
├── tools/
│   ├── pack.ps1                打交付包
│   └── verify_online.ps1       线上可达性探测（用 GET，不用 HEAD）
└── skills/
    └── video-film/SKILL.md     动画片管线说明
```

---

## 跑起来

```powershell
cd <仓库根>\kexue-lab
npm install
npm run dev
```

dev server 默认 **27341** 端口。托管平台发布前要求这个端口活着，且 `http://localhost:27341/spark.json` 能取到内容。

```powershell
npm run build
```

产物进 `dist/output`，172 个文件，5.3 MB。

---

## 三个最常改的地方

### 改某一课的文字

只改 `src/data/lessons.ts` 里那一条。组件里没有一处硬编码的知识点。

```ts
{
  id: 'light-1',
  no: 1,
  title: '光源',
  summary: '自己会发光的，才叫光源。月亮不算。',   // 一句话，必须是个钩子
  points: [ /* 三条，不要四条 */ ],
  questions: [ { q: '...', a: '...' }, { q: '...', a: '...' } ],
}
```

改完刷新即见，不需要重启 dev server。

### 给某一课挂实验 / 挂视频

加一个字段就行，页面会自动装配：

```ts
lab: 'prism'                                  // 四选一：prism / reflect / fork / travel
film: { src: 'films/light-2.mp4', poster: 'films/light-2.jpg', title: '小孔成像' }
```

`film.src` 相对 `public/`，代码里会自动拼 `BASE` 前缀。

### 改配色 / 字号

`src/tailwind-theme.css` 顶部的 CSS 变量。改完全站生效，不要在各组件里写死色值。

---

## 加一条新片的最小步骤

1. 在 `films/<name>/` 下按 `skills/video-film/SKILL.md` 出片；
2. 压 720p 到 2 至 3 MB，连同封面 `jpg` 一起丢进 `kexue-lab/public/films/`；
3. `npm run build`，**打开 `dist/output/films/` 确认文件真的在里面**；
4. 在对应课加 `film` 字段；
5. 重新发布。

第 3 步最容易漏。dev 里能播不代表产物里有——`public/` 是原样拷进去的，但如果文件名大小写或路径写错，dev 有小写不敏感兜底，线上没有。

---

## 一个提醒

`/lesson` 那条路由是**最早那版膳食健康原型**，用的是需求方最初给的课本照片。后来改做光与声两章，但原型一直留着，因为它能证明"从一张课本照片到一页可交互资料"这条路是通的。

不要当成遗留垃圾删掉。
