# ChatGPT Viewer

基于 Electron 的桌面工具，用 ChatGPT 风格查看导出的 Markdown 对话，支持代码高亮与数学公式。

## 功能亮点
- 选择任意“根目录 A”后，递归扫描其下所有子目录的 `.md` 文件并列在侧边栏。
- 高保真对话视图：`marked` 渲染 Markdown，`highlight.js` 负责代码高亮，`KaTeX` 渲染数学公式。
- 图片自动解析：Markdown 中引用 `./images/...` 或 `images/...` 时，会在该 Markdown 所在子目录的 `images/` 下寻找并以 base64 显示。
- 缓存已打开文件，加快在列表间切换的速度。
- 提供 Windows 启动脚本 `启动应用.bat`，双击即可运行 `npm start`。

## 仓库结构
```
chatgpt-viewer/
├─ index.html         # 渲染进程入口
├─ main.js            # Electron 主进程，负责窗口与文件系统交互（递归扫描 md）
├─ preload.js         # 通过 contextBridge 暴露安全 API
├─ renderer.js        # 前端逻辑，解析 Markdown/图片/公式并渲染 UI
├─ styles.css         # ChatGPT 风格样式
├─ package.json       # 依赖与构建配置（electron-builder）
├─ package-lock.json
├─ node_modules/      # 依赖缓存（已 gitignore）
└─ 启动应用.bat        # Windows 启动脚本：切换到 UTF-8 并运行 npm start
```

## 对话文件组织方式（A 目录结构）
```
A/
├─ 对话1/
│  ├─ chat1.md
│  └─ images/        # chat1.md 中的图片（可选）
├─ 对话2/
│  ├─ chat2.md
│  └─ images/        # chat2.md 的图片（可选）
└─ ...
```
- 你只需在应用中选择顶层的 `A/`，程序会递归找到所有子目录里的 `.md` 文件。
- 每个 `.md` 文件若有图片，请与其同级放置 `images/` 目录，并在文档中以 `./images/xxx.png` 或 `images/xxx.png` 引用。

## 快速开始
1) 安装依赖
```bash
npm install
```
2) 开发模式运行
```bash
npm start
```
   或在 Windows 下双击 `启动应用.bat`。
3) 加载对话
   - 点击左侧「打开文件夹」；
   - 选择顶层 `A/` 目录；
   - 所有子目录下的 `.md` 会列在左侧，点击即可查看。

## Markdown 约定
- 对话由标题切分：
```markdown
# 用户问题
这里写提问内容

# 回答
这里写模型回复
```
- 解析器按 `# 用户问题` / `# 回答` 区分角色，并以「用户 / AI」样式显示。
- 图片路径请使用相对写法：`./images/xxx.png` 或 `images/xxx.png`。

## 构建安装包
已配置 electron-builder（Windows/NSIS）：
```bash
npm run build
```
产物将在 `dist/` 下生成，首次构建会自动下载 Electron 相关依赖。

## 技术栈
- Electron 28
- marked 12
- highlight.js 11（GitHub Dark 主题）
- KaTeX 0.16
