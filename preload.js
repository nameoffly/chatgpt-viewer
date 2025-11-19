const { contextBridge, ipcRenderer } = require('electron');

// 通过contextBridge暴露安全的API给渲染进程
contextBridge.exposeInMainWorld('electronAPI', {
    // 选择文件夹
    selectFolder: () => ipcRenderer.invoke('select-folder'),

    // 读取文件内容
    readFile: (filePath) => ipcRenderer.invoke('read-file', filePath),

    // 读取图片（转为base64）
    readImage: (imagePath) => ipcRenderer.invoke('read-image', imagePath)
});
