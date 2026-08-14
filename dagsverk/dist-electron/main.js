"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
const path = __importStar(require("path"));
const database_service_1 = require("./database.service");
const excel_export_service_1 = require("./excel-export.service");
let mainWindow = null;
let dbService = null;
function createWindow() {
    dbService = new database_service_1.DatabaseService();
    mainWindow = new electron_1.BrowserWindow({
        width: 1280,
        height: 850,
        minWidth: 960,
        minHeight: 640,
        frame: false,
        titleBarStyle: 'hidden',
        backgroundColor: '#1C1B1F',
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            nodeIntegration: false,
            contextIsolation: true
        }
    });
    const isDev = process.env['NODE_ENV'] === 'development' || !electron_1.app.isPackaged;
    if (isDev) {
        mainWindow.loadURL('http://localhost:4200');
    }
    else {
        mainWindow.loadFile(path.join(__dirname, '../dist/dagsverk/browser/index.html'));
    }
    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}
// Register IPC handlers
function registerIpcHandlers() {
    electron_1.ipcMain.handle('db:get-settings', async () => dbService?.getSettings());
    electron_1.ipcMain.handle('db:save-settings', async (_, settings) => dbService?.saveSettings(settings));
    electron_1.ipcMain.handle('db:get-entries', async (_, year, month) => dbService?.getWorkEntries(year, month));
    electron_1.ipcMain.handle('db:save-entry', async (_, entry) => dbService?.saveWorkEntry(entry));
    electron_1.ipcMain.handle('db:delete-entry', async (_, date) => dbService?.deleteWorkEntry(date));
    electron_1.ipcMain.handle('db:get-month', async (_, year, month) => dbService?.getMonthRecord(year, month));
    electron_1.ipcMain.handle('db:save-month', async (_, record) => dbService?.saveMonthRecord(record));
    electron_1.ipcMain.handle('db:get-projects', async () => dbService?.getProjects());
    electron_1.ipcMain.handle('db:save-project', async (_, project) => dbService?.saveProject(project));
    electron_1.ipcMain.handle('db:delete-project', async (_, id) => dbService?.deleteProject(id));
    electron_1.ipcMain.handle('db:backup', async (_, folder) => dbService?.createBackup(folder));
    electron_1.ipcMain.handle('db:restore', async (_, filePath) => dbService?.restoreBackup(filePath));
    electron_1.ipcMain.handle('export:excel', async (_, request, outputPath) => {
        await excel_export_service_1.ExcelExportService.exportToFile(request, outputPath);
    });
    electron_1.ipcMain.handle('dialog:save-file', async (_, options) => {
        if (!mainWindow)
            return { canceled: true, filePath: undefined };
        return await electron_1.dialog.showSaveDialog(mainWindow, options);
    });
    electron_1.ipcMain.handle('dialog:open-file', async (_, options) => {
        if (!mainWindow)
            return { canceled: true, filePaths: [] };
        return await electron_1.dialog.showOpenDialog(mainWindow, options);
    });
    electron_1.ipcMain.on('window:minimize', () => {
        mainWindow?.minimize();
    });
    electron_1.ipcMain.on('window:maximize', () => {
        if (mainWindow?.isMaximized()) {
            mainWindow.unmaximize();
        }
        else {
            mainWindow?.maximize();
        }
    });
    electron_1.ipcMain.on('window:close', () => {
        mainWindow?.close();
    });
    electron_1.ipcMain.handle('window:is-maximized', () => mainWindow?.isMaximized() ?? false);
}
electron_1.app.whenReady().then(() => {
    registerIpcHandlers();
    createWindow();
    electron_1.app.on('activate', () => {
        if (electron_1.BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});
electron_1.app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        electron_1.app.quit();
    }
});
