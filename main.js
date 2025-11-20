const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1200,
        height: 800,
        minWidth: 800,
        minHeight: 600,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false
        },
        icon: path.join(__dirname, 'assets', 'icon.png'),
        title: 'ChatGPT Viewer'
    });

    mainWindow.loadFile('index.html');

    // 开发时打开 DevTools
    // mainWindow.webContents.openDevTools();
}

app.whenReady().then(() => {
    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

// 处理选择文件夹请求
ipcMain.handle('select-folder', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
        properties: ['openDirectory'],
        title: '选择包含Markdown文件的文件夹'
    });

    if (result.canceled || result.filePaths.length === 0) {
        return null;
    }

    const folderPath = result.filePaths[0];
    return scanFolder(folderPath);
});

// 递归扫描目录，收集所有 .md 文件，并保留各自的所在文件夹路径
function scanFolder(rootPath) {
    const mdFiles = [];
    const stack = [rootPath];

    while (stack.length > 0) {
        const currentDir = stack.pop();
        let entries = [];

        try {
            entries = fs.readdirSync(currentDir, { withFileTypes: true });
        } catch (error) {
            console.error('扫描文件夹失败:', currentDir, error);
            continue;
        }

        for (const entry of entries) {
            const fullPath = path.join(currentDir, entry.name);

            if (entry.isDirectory()) {
                stack.push(fullPath);
                continue;
            }

            if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) {
                mdFiles.push({
                    name: path.relative(rootPath, fullPath).replace(/\\/g, '/'),
                    path: fullPath,
                    folderPath: path.dirname(fullPath)
                });
            }
        }
    }

    mdFiles.sort((a, b) => a.name.localeCompare(b.name));

    return {
        folderPath: rootPath,
        files: mdFiles
    };
}

// 读取 Markdown 文件内容
ipcMain.handle('read-file', async (event, filePath) => {
    try {
        const content = fs.readFileSync(filePath, 'utf-8');
        const folderPath = path.dirname(filePath);

        return {
            content: content,
            folderPath: folderPath
        };
    } catch (error) {
        console.error('读取文件失败:', error);
        return null;
    }
});

// 读取图片文件（转为 base64）
ipcMain.handle('read-image', async (event, imagePath) => {
    try {
        // 规范化路径（将正斜杠转为系统路径分隔符）
        const normalizedPath = path.normalize(imagePath);

        if (!fs.existsSync(normalizedPath)) {
            console.error('图片不存在:', normalizedPath);
            return null;
        }

        const imageBuffer = fs.readFileSync(normalizedPath);
        const base64 = imageBuffer.toString('base64');

        // 获取图片 MIME 类型
        const ext = path.extname(normalizedPath).toLowerCase();
        const mimeTypes = {
            '.png': 'image/png',
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.gif': 'image/gif',
            '.webp': 'image/webp',
            '.svg': 'image/svg+xml'
        };
        const mimeType = mimeTypes[ext] || 'image/png';

        return `data:${mimeType};base64,${base64}`;
    } catch (error) {
        console.error('读取图片失败:', error);
        return null;
    }
});
