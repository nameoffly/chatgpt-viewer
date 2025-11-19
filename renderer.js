// DOM元素
const openFolderBtn = document.getElementById('openFolderBtn');
const fileList = document.getElementById('fileList');
const chatContainer = document.getElementById('chatContainer');
const chatTitle = document.getElementById('chatTitle');

// 全局状态
let currentFolderPath = null;
let currentFilePath = null;
let fileCache = {}; // 缓存已加载的文件内容
let folders = []; // 存储所有打开的文件夹

// 配置marked.js
marked.setOptions({
    breaks: true,
    gfm: true,
    highlight: function(code, lang) {
        if (lang && hljs.getLanguage(lang)) {
            try {
                return hljs.highlight(code, { language: lang }).value;
            } catch (err) {
                console.error('Highlight error:', err);
            }
        }
        return hljs.highlightAuto(code).value;
    }
});

// 打开文件夹按钮事件
openFolderBtn.addEventListener('click', async () => {
    const result = await window.electronAPI.selectFolder();

    if (result) {
        // 检查是否已经添加过这个文件夹
        const existingFolder = folders.find(f => f.path === result.folderPath);
        if (existingFolder) {
            alert('该文件夹已经添加！');
            return;
        }

        // 添加新文件夹到列表
        folders.push({
            path: result.folderPath,
            name: result.folderPath.split(/[\\\/]/).pop(),
            files: result.files
        });

        // 刷新文件列表显示
        displayFolderList();
    }
});

// 显示文件夹列表
function displayFolderList() {
    if (folders.length === 0) {
        fileList.innerHTML = '<div class="empty-state"><p>点击"打开文件夹"选择包含Markdown文件的文件夹</p></div>';
        return;
    }

    fileList.innerHTML = folders.map((folder, folderIndex) => `
        <div class="folder-group" data-folder-index="${folderIndex}">
            <div class="folder-header">
                <span class="folder-icon expanded">▶</span>
                <span class="folder-name">${folder.name}</span>
                <span class="folder-close" data-folder-index="${folderIndex}">✕</span>
            </div>
            <div class="folder-files expanded">
                ${folder.files.map(file => `
                    <div class="file-item" data-path="${file.path}" data-folder-path="${folder.path}">
                        ${file.name}
                    </div>
                `).join('')}
            </div>
        </div>
    `).join('');

    // 添加文件夹展开/折叠事件
    document.querySelectorAll('.folder-header').forEach(header => {
        header.addEventListener('click', (e) => {
            // 如果点击的是关闭按钮，不处理展开/折叠
            if (e.target.classList.contains('folder-close')) return;

            const icon = header.querySelector('.folder-icon');
            const filesContainer = header.nextElementSibling;

            icon.classList.toggle('expanded');
            filesContainer.classList.toggle('expanded');
        });
    });

    // 添加文件夹关闭事件
    document.querySelectorAll('.folder-close').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const folderIndex = parseInt(btn.dataset.folderIndex);
            removeFolder(folderIndex);
        });
    });

    // 添加文件项点击事件
    document.querySelectorAll('.file-item').forEach(item => {
        item.addEventListener('click', () => {
            // 移除其他项的active类
            document.querySelectorAll('.file-item').forEach(i => i.classList.remove('active'));

            // 添加active类到当前项
            item.classList.add('active');

            // 设置当前文件夹路径
            currentFolderPath = item.dataset.folderPath;

            // 加载文件内容
            loadFile(item.dataset.path);
        });
    });
}

// 移除文件夹
function removeFolder(folderIndex) {
    folders.splice(folderIndex, 1);
    displayFolderList();
}

// 加载文件内容
async function loadFile(filePath) {
    currentFilePath = filePath;
    const fileName = filePath.split(/[\\\/]/).pop();
    chatTitle.textContent = fileName;

    // 检查缓存
    if (fileCache[filePath]) {
        console.log('从缓存加载:', fileName);
        currentFolderPath = fileCache[filePath].folderPath;
        parseAndDisplayConversation(fileCache[filePath].content);
        return;
    }

    // 显示加载状态
    chatContainer.innerHTML = '<div class="loading">加载中...</div>';

    try {
        const result = await window.electronAPI.readFile(filePath);

        if (result && result.content) {
            currentFolderPath = result.folderPath;

            // 缓存文件内容
            fileCache[filePath] = {
                content: result.content,
                folderPath: result.folderPath
            };

            parseAndDisplayConversation(result.content);
        } else {
            chatContainer.innerHTML = '<div class="loading">读取文件失败</div>';
        }
    } catch (error) {
        console.error('读取文件错误:', error);
        chatContainer.innerHTML = '<div class="loading">读取文件时发生错误</div>';
    }
}

// 解析并显示对话内容
function parseAndDisplayConversation(markdownContent) {
    // 按照 "# 用户问题" 和 "# 回答" 分割对话
    const messages = [];
    const sections = markdownContent.split(/(?=^# )/gm);

    for (let i = 0; i < sections.length; i++) {
        const section = sections[i].trim();
        if (!section) continue;

        if (section.startsWith('# 用户问题')) {
            const content = section.replace(/^# 用户问题\s*/m, '').trim();
            if (content) {
                messages.push({ role: 'user', content: content });
            }
        } else if (section.startsWith('# 回答')) {
            const content = section.replace(/^# 回答\s*/m, '').trim();
            if (content) {
                messages.push({ role: 'assistant', content: content });
            }
        }
    }

    if (messages.length === 0) {
        chatContainer.innerHTML = '<div class="loading">未找到对话内容</div>';
        return;
    }

    // 渲染对话消息
    chatContainer.innerHTML = messages.map(msg => renderMessage(msg)).join('');

    // 处理图片路径
    processImages();
}

// 渲染单条消息
function renderMessage(message) {
    const { role, content } = message;

    // 保护数学公式不被marked解析
    const mathPlaceholders = [];
    let protectedContent = content;

    // 先保护块级公式 $$...$$
    protectedContent = protectedContent.replace(/\$\$([\s\S]+?)\$\$/g, (match, formula) => {
        const placeholder = `MATH_BLOCK_${mathPlaceholders.length}`;
        mathPlaceholders.push({ type: 'block', formula: formula.trim() });
        return placeholder;
    });

    // 再保护行内公式 $...$
    protectedContent = protectedContent.replace(/\$([^\$\n]+?)\$/g, (match, formula) => {
        const placeholder = `MATH_INLINE_${mathPlaceholders.length}`;
        mathPlaceholders.push({ type: 'inline', formula: formula.trim() });
        return placeholder;
    });

    // 使用marked解析markdown
    let htmlContent = marked.parse(protectedContent);

    // 恢复公式并用KaTeX渲染
    mathPlaceholders.forEach((item, index) => {
        const placeholder = item.type === 'block' ? `MATH_BLOCK_${index}` : `MATH_INLINE_${index}`;
        try {
            const rendered = katex.renderToString(item.formula, {
                displayMode: item.type === 'block',
                throwOnError: false
            });
            htmlContent = htmlContent.replace(placeholder, rendered);
        } catch (e) {
            console.error('KaTeX渲染错误:', e, item.formula);
            htmlContent = htmlContent.replace(placeholder, `$${item.formula}$`);
        }
    });

    const avatar = role === 'user' ? 'U' : 'AI';
    const messageClass = role === 'user' ? 'user' : 'assistant';

    return `
        <div class="message ${messageClass}">
            <div class="message-avatar">${avatar}</div>
            <div class="message-content">
                ${htmlContent}
            </div>
        </div>
    `;
}


// 处理图片路径
async function processImages() {
    if (!currentFolderPath) {
        return;
    }

    const images = chatContainer.querySelectorAll('img');

    for (const img of images) {
        const src = img.getAttribute('src');

        // 如果是相对路径（./images/xxx.png 或 images/xxx.png），转换为绝对路径
        if (src && (src.startsWith('./images/') || src.startsWith('images/'))) {
            // 提取图片文件名（去掉前面的路径部分）
            const imageName = src.replace(/^\.?\/?images\//, '');
            // 使用正斜杠统一路径分隔符
            const imagePath = currentFolderPath.replace(/\\/g, '/') + '/images/' + imageName;

            try {
                const base64 = await window.electronAPI.readImage(imagePath);
                if (base64) {
                    img.src = base64;
                }
            } catch (error) {
                console.error('图片加载失败:', imagePath, error);
            }
        }
    }
}
