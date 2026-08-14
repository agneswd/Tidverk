import { contextBridge, ipcRenderer } from 'electron';

export interface ElectronAPI {
  getSettings: () => Promise<any>;
  saveSettings: (settings: any) => Promise<void>;
  getWorkEntries: (year: number, month: number) => Promise<any[]>;
  saveWorkEntry: (entry: any) => Promise<void>;
  deleteWorkEntry: (date: string) => Promise<void>;
  getMonthRecord: (year: number, month: number) => Promise<any>;
  saveMonthRecord: (record: any) => Promise<void>;
  getProjects: () => Promise<any[]>;
  saveProject: (project: any) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  createBackup: (destinationFolder?: string) => Promise<string>;
  restoreBackup: (filePath: string) => Promise<void>;
  exportExcel: (request: any, outputPath: string) => Promise<void>;
  showSaveDialog: (options: any) => Promise<any>;
  showOpenDialog: (options: any) => Promise<any>;
  minimizeWindow: () => void;
  maximizeWindow: () => void;
  closeWindow: () => void;
  isMaximized: () => Promise<boolean>;
}

const electronAPI: ElectronAPI = {
  getSettings: () => ipcRenderer.invoke('db:get-settings'),
  saveSettings: (settings) => ipcRenderer.invoke('db:save-settings', settings),
  getWorkEntries: (year, month) => ipcRenderer.invoke('db:get-entries', year, month),
  saveWorkEntry: (entry) => ipcRenderer.invoke('db:save-entry', entry),
  deleteWorkEntry: (date) => ipcRenderer.invoke('db:delete-entry', date),
  getMonthRecord: (year, month) => ipcRenderer.invoke('db:get-month', year, month),
  saveMonthRecord: (record) => ipcRenderer.invoke('db:save-month', record),
  getProjects: () => ipcRenderer.invoke('db:get-projects'),
  saveProject: (project) => ipcRenderer.invoke('db:save-project', project),
  deleteProject: (id) => ipcRenderer.invoke('db:delete-project', id),
  createBackup: (folder) => ipcRenderer.invoke('db:backup', folder),
  restoreBackup: (filePath) => ipcRenderer.invoke('db:restore', filePath),
  exportExcel: (request, outputPath) => ipcRenderer.invoke('export:excel', request, outputPath),
  showSaveDialog: (options) => ipcRenderer.invoke('dialog:save-file', options),
  showOpenDialog: (options) => ipcRenderer.invoke('dialog:open-file', options),
  minimizeWindow: () => ipcRenderer.send('window:minimize'),
  maximizeWindow: () => ipcRenderer.send('window:maximize'),
  closeWindow: () => ipcRenderer.send('window:close'),
  isMaximized: () => ipcRenderer.invoke('window:is-maximized')
};

contextBridge.exposeInMainWorld('electronAPI', electronAPI);
