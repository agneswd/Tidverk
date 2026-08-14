import { Injectable } from '@angular/core';
import { AppSettings, DEFAULT_SETTINGS, MonthRecord, Project, ReportExportRequest, WorkEntry } from './models';

declare global {
  interface Window {
    electronAPI?: {
      getSettings: () => Promise<AppSettings>;
      saveSettings: (settings: AppSettings) => Promise<void>;
      getWorkEntries: (year: number, month: number) => Promise<WorkEntry[]>;
      saveWorkEntry: (entry: WorkEntry) => Promise<void>;
      deleteWorkEntry: (date: string) => Promise<void>;
      getMonthRecord: (year: number, month: number) => Promise<MonthRecord>;
      saveMonthRecord: (record: MonthRecord) => Promise<void>;
      getProjects: () => Promise<Project[]>;
      saveProject: (project: Project) => Promise<void>;
      deleteProject: (id: string) => Promise<void>;
      createBackup: (folder?: string) => Promise<string>;
      restoreBackup: (filePath: string) => Promise<void>;
      exportExcel: (request: ReportExportRequest, outputPath: string) => Promise<void>;
      showSaveDialog: (options: any) => Promise<{ canceled: boolean; filePath?: string }>;
      showOpenDialog: (options: any) => Promise<{ canceled: boolean; filePaths: string[] }>;
      minimizeWindow: () => void;
      maximizeWindow: () => void;
      closeWindow: () => void;
      isMaximized: () => Promise<boolean>;
    };
  }
}

@Injectable({
  providedIn: 'root'
})
export class ElectronBridgeService {
  private isElectron = typeof window !== 'undefined' && Boolean(window.electronAPI);
  private memoryStorage = new Map<string, string>();

  public get isRunningInElectron(): boolean {
    return this.isElectron;
  }

  private getItem(key: string): string | null {
    if (typeof localStorage !== 'undefined') {
      try {
        return localStorage.getItem(key);
      } catch {
        return this.memoryStorage.get(key) || null;
      }
    }
    return this.memoryStorage.get(key) || null;
  }

  private setItem(key: string, value: string): void {
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(key, value);
        return;
      } catch {
        // fallback to memoryStorage
      }
    }
    this.memoryStorage.set(key, value);
  }

  // --- Settings ---
  public async getSettings(): Promise<AppSettings> {
    if (this.isElectron) {
      const s = await window.electronAPI!.getSettings();
      return s || DEFAULT_SETTINGS;
    }
    const local = this.getItem('dagsverk_settings');
    return local ? JSON.parse(local) : DEFAULT_SETTINGS;
  }

  public async saveSettings(settings: AppSettings): Promise<void> {
    if (this.isElectron) {
      await window.electronAPI!.saveSettings(settings);
      return;
    }
    this.setItem('dagsverk_settings', JSON.stringify(settings));
  }

  // --- WorkEntries ---
  public async getWorkEntries(year: number, month: number): Promise<WorkEntry[]> {
    if (this.isElectron) {
      return await window.electronAPI!.getWorkEntries(year, month);
    }
    const prefix = `${year}-${String(month).padStart(2, '0')}`;
    const all = this.getLocalEntries();
    return all.filter(e => e.date.startsWith(prefix));
  }

  public async saveWorkEntry(entry: WorkEntry): Promise<void> {
    if (this.isElectron) {
      await window.electronAPI!.saveWorkEntry(entry);
      return;
    }
    const all = this.getLocalEntries().filter(e => e.date !== entry.date);
    all.push(entry);
    this.setItem('dagsverk_entries', JSON.stringify(all));
  }

  public async deleteWorkEntry(date: string): Promise<void> {
    if (this.isElectron) {
      await window.electronAPI!.deleteWorkEntry(date);
      return;
    }
    const all = this.getLocalEntries().filter(e => e.date !== date);
    this.setItem('dagsverk_entries', JSON.stringify(all));
  }

  // --- MonthRecords ---
  public async getMonthRecord(year: number, month: number, defaultOpeningBalance = 0): Promise<MonthRecord> {
    if (this.isElectron) {
      return await window.electronAPI!.getMonthRecord(year, month);
    }
    const local = this.getItem(`dagsverk_month_${year}_${month}`);
    return local
      ? JSON.parse(local)
      : {
          year,
          month,
          openingBalanceMinutes: defaultOpeningBalance,
          expectedMinutesOverride: null,
          openingBalanceWasEdited: false
        };
  }

  public async saveMonthRecord(record: MonthRecord): Promise<void> {
    if (this.isElectron) {
      await window.electronAPI!.saveMonthRecord(record);
      return;
    }
    this.setItem(`dagsverk_month_${record.year}_${record.month}`, JSON.stringify(record));
  }

  // --- Projects ---
  public async getProjects(): Promise<Project[]> {
    if (this.isElectron) {
      return await window.electronAPI!.getProjects();
    }
    const local = this.getItem('dagsverk_projects');
    return local
      ? JSON.parse(local)
      : [
          { id: 'proj-1', name: 'General', color: '#006494', isActive: true, isDefault: true },
          { id: 'proj-2', name: 'Administration', color: '#7c5295', isActive: true, isDefault: false },
          { id: 'proj-3', name: 'Development', color: '#2e7d32', isActive: true, isDefault: false }
        ];
  }

  public async saveProject(project: Project): Promise<void> {
    if (this.isElectron) {
      await window.electronAPI!.saveProject(project);
      return;
    }
    const list = (await this.getProjects()).filter(p => p.id !== project.id);
    list.push(project);
    this.setItem('dagsverk_projects', JSON.stringify(list));
  }

  public async deleteProject(id: string): Promise<void> {
    if (this.isElectron) {
      await window.electronAPI!.deleteProject(id);
      return;
    }
    const list = (await this.getProjects()).filter(p => p.id !== id);
    this.setItem('dagsverk_projects', JSON.stringify(list));
  }

  // --- Export & Dialogs ---
  public async exportExcel(request: ReportExportRequest, outputPath: string): Promise<void> {
    if (this.isElectron) {
      await window.electronAPI!.exportExcel(request, outputPath);
    }
  }

  public async showSaveDialog(options: any): Promise<{ canceled: boolean; filePath?: string }> {
    if (this.isElectron) {
      return await window.electronAPI!.showSaveDialog(options);
    }
    return { canceled: true };
  }

  public async showOpenDialog(options: any): Promise<{ canceled: boolean; filePaths: string[] }> {
    if (this.isElectron) {
      return await window.electronAPI!.showOpenDialog(options);
    }
    return { canceled: true, filePaths: [] };
  }

  public async createBackup(folder?: string): Promise<string> {
    if (this.isElectron) {
      return await this.bridgeBackup(folder);
    }
    return 'browser-storage-backup';
  }

  private async bridgeBackup(folder?: string): Promise<string> {
    return await window.electronAPI!.createBackup(folder);
  }

  public async restoreBackup(filePath: string): Promise<void> {
    if (this.isElectron) {
      await window.electronAPI!.restoreBackup(filePath);
    }
  }

  // --- Window Controls ---
  public minimize(): void {
    window.electronAPI?.minimizeWindow();
  }

  public maximize(): void {
    window.electronAPI?.maximizeWindow();
  }

  public close(): void {
    window.electronAPI?.closeWindow();
  }

  public async isMaximized(): Promise<boolean> {
    if (this.isElectron) {
      return await window.electronAPI!.isMaximized();
    }
    return false;
  }

  private getLocalEntries(): WorkEntry[] {
    const raw = this.getItem('dagsverk_entries');
    return raw ? JSON.parse(raw) : [];
  }
}
