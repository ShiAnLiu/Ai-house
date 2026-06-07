const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

const configPath = path.join(__dirname, 'h5', 'js', 'config.js');
const configExamplePath = path.join(__dirname, 'h5', 'js', 'config.example.js');

if (!fs.existsSync(configPath)) {
    const example = fs.readFileSync(configExamplePath, 'utf-8');
    fs.writeFileSync(configPath, example, 'utf-8');
}

let mainWindow;

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1280,
        height: 800,
        minWidth: 900,
        minHeight: 600,
        title: 'AI 公寓生活模拟器',
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            webSecurity: false
        }
    });

    mainWindow.loadFile(path.join(__dirname, 'h5', 'index.html'));

    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
    app.quit();
});

app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
    }
});
