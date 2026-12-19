# AGENT.md · 接手须知

写给下一个改这个工程的人（或 AI）。这里只写**会踩坑的地方**和**不许动的地方**，设计理由去看 `一格科学_技术方案.md`。

---

## 一、三条铁律

### 1. `src/data/lessons.ts` 是唯一内容源

组件里不许写知识点。想加一行说明文字，加进 `points`，不要在 JSX 里插一句。

违反了会怎样：下次改教材口径要改 16 个文件，必漏。

### 2. 静态资源必须拼 `BASE` 前缀

```ts
import { BASE } from '@/lib/base';
// 对
<video src={`${BASE}films/light-2.mp4`} />
// 错，本地能跑，线上 404
<video src="/films/light-2.mp4" />
```

托管在子路径下，裸根路径必挂。

### 3. 发布前确认 dev server 活着

```powershell
curl.exe -s -o NUL -w "%{http_code}" http://localhost:27341/spark.json
```

返回 200 才能发布。平台靠这个文件拿应用标识，取不到就发不上去。

---

## 二、不许动的地方

| 文件 / 目录 | 原因 |
|---|---|
| `src/index.tsx` | Provider 层级与样式引入顺序由模板管理 |
| `src/components/ui/*` | shadcn/ui 内置组件，改了后续同步会冲突 |
| `dist/output/*` | 构建产物，改了下一次构建就覆盖 |

---

## 三、五个真实踩过的坑

### 坑 1：线上探测用 HEAD 会误判

这套托管**对 HEAD 请求一律返回 404**，只有 GET 才 200。

```powershell
# 对
curl.exe -s -o NUL -w "%{http_code}" https://xcnw6w23ldqi.doubao.link/app/app_17m7cwqtbcn/
# 错，一定返回 404，别以为挂了
curl.exe -I https://xcnw6w23ldqi.doubao.link/app/app_17m7cwqtbcn/
```

`tools/verify_online.ps1` 里已经处理了。

### 坑 2：视频进产物要肉眼确认

`public/films/light-2.mp4` 在 dev 下能播，构建后不一定在 `dist/output/films/` 里。每次发布前手动看一眼文件大小（应该约 2.4 MB，不是 0，也不是 50 MB 的母版）。

### 坑 3：视频母版不要放进 public

母版 1080p 是 50.6 MB。放进 `public/` 会让构建产物从 5.3 MB 涨到 56 MB，手机加载会卡死。只放 720p 版本。

### 坑 4：思考题别改成默认展开

`QuizSection` / 课时页的折叠面板默认收起是有意的。改成展开，学生会直接看答案，这一块的教学价值就没了。

### 坑 5：三维实验别放开相机自由旋转

四个 Lab 的相机是固定的，只有教学变量能拖。放开旋转，学生会把时间花在转视角上，不观察现象。

---

## 四、改内容的正确姿势

```powershell
# 1. 改 lessons.ts
# 2. 本地看
npm run dev

# 3. 构建并确认产物
npm run build
Get-ChildItem dist\output\films | Select-Object Name, Length

# 4. 发布（dev server 必须活着）
# 5. 线上用 GET 验一次
```

---

## 五、提交规范

```powershell
git -c user.name="doubao" -c user.email="doubao@local" commit -m "说明"
```

仓库在 `kexue-lab/`，最新一版提交是第 2 课接入视频那次（`7d35884`）。改之前先 `git status`，别把 `dist/` 和 `node_modules/` 带进去。

---

## 六、如果只能改一件事

去补后端。

现在点赞和投稿都存 `localStorage`，两个人在两台电脑上看到的数据完全不同。需求书第三条要的是"不同用户分享 + 别人点赞"，这条功能目前是不成立的。

补法：一张投稿表 + 一张点赞表 + 一个匿名设备 ID（或轻账号）。不需要完整权限体系，但要能跨设备。
