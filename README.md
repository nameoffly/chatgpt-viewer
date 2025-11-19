# ChatGPT Viewer

一个基于 Electron 的桌面工具，用 ChatGPT 原生的界面风格浏览由 ChatGPT 网页端导出的 Markdown 对话。应用内置 Markdown/代码高亮/数学公式渲染能力，并可一次性管理多个对话文件夹，适合整理和回顾日常的对话记录。

## 功能亮点

- 选择任意文件夹后自动索引其中的 `.md` 对话文件，并按照文件夹进行分组展示。
- 高保真对话视图：使用 `marked` 渲染 Markdown，`highlight.js` 提供代码高亮，`KaTeX` 渲染数学公式。
- 图片自动解析：若 Markdown 中引用 `./images/` 或 `images/` 下的资源，会在当前对话文件夹内查找并转换为 base64 显示。
- 多窗口状态记忆：同一文件不会重复读取，内存自动缓存以加快切换速度。
- 附带 Windows 批处理脚本 `启动应用.bat`，可一键通过 `npm start` 启动。

## 目录结构

```
chatgpt-viewer/
├─ index.html         # 渲染进程入口
├─ main.js            # Electron 主进程，负责窗口与文件系统交互
├─ preload.js         # 通过 contextBridge 暴露安全 API
├─ renderer.js        # 前端逻辑，解析 Markdown 并驱动界面
├─ styles.css         # ChatGPT 风格样式
├─ package.json       # 依赖与构建配置（electron-builder）
├─ package-lock.json
├─ node_modules/
└─ 启动应用.bat        # Windows 启动脚本：切换到 UTF-8 并运行 npm start
```

*(若要定制应用图标，请在 `assets/icon.png` 放置图标文件，构建脚本会自动引用。)*

## 快速开始

1. **安装依赖**
   ```bash
   npm install
   ```
   建议使用 Node.js 18+（Electron 28 需要较新的 Node 版本）。
2. **开发模式运行**
   ```bash
   npm start
   ```
   或在 Windows 下双击 `启动应用.bat`。
3. **加载对话**
   - 点击左侧「打开文件夹」；
   - 选择一个包含 ChatGPT Markdown 导出文件的目录；
   - 文件会按照文件夹列在左侧，点击即可在右侧查看对话。

## Markdown 要求

- 每条对话需要以标题形式出现，例如：
  ```markdown
  # 用户问题
  描述内容...

  # 回答
  模型输出...
  ```
  渲染器会按照 `# 用户问题` / `# 回答` 切割消息，并以「用户 / AI」头像区分。
- 如需插入图片，请把图片放在当前 Markdown 所在目录的 `images/` 子目录下，并以 `./images/xxx.png` 或 `images/xxx.png` 的形式引用。

## 构建安装包

Electron Builder 配置已经在 `package.json` 中给出（Windows / NSIS 安装包）。

```bash
npm run build
```

生成的安装包会位于 `dist/` 目录。首次构建会自动下载 Electron 相关依赖，时间较长。

## 技术栈

- **Electron 28**：跨平台桌面运行时。
- **marked 12**：Markdown 解析。
- **highlight.js 11**：代码高亮（GitHub Dark 主题）。
- **KaTeX 0.16**：数学公式渲染。

欢迎根据自己的导出规范扩展 `renderer.js` 中的解析逻辑，或添加更多样式与过滤功能。
