import { Injectable, computed, inject, signal } from '@angular/core';
import {
  AppSettings,
  DEFAULT_SETTINGS,
  MonthlySummary,
  MonthRecord,
  MonthViewPreference,
  Project,
  ReportExportRequest,
  TaxEstimate,
  ThemePreference,
  WorkEntry,
  WorkEntryStatus
} from './models';
import { ElectronBridgeService } from './electron-bridge.service';
import { SwedishHolidayService } from './swedish-holiday.service';
import { TaxCalculatorService } from './tax-calculator.service';
import { MonthlyCalculations, TimeInput } from './monthly-calculations';

@Injectable({
  providedIn: 'root'
})
export class AppStateService {
  private bridge = inject(ElectronBridgeService);
  private holidays = inject(SwedishHolidayService);
  private taxCalculator = inject(TaxCalculatorService);

  // State Signals
  public settings = signal<AppSettings>(DEFAULT_SETTINGS);
  public projects = signal<Project[]>([]);
  public currentYear = signal<number>(new Date().getFullYear());
  public currentMonth = signal<number>(new Date().getMonth() + 1); // 1-12
  public monthRecord = signal<MonthRecord>({
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1,
    openingBalanceMinutes: 0,
    expectedMinutesOverride: null,
    openingBalanceWasEdited: false
  });
  public entries = signal<WorkEntry[]>([]);
  public selectedDate = signal<string | null>(null);
  public isEditorOpen = signal<boolean>(false);
  public activeView = signal<MonthViewPreference>(MonthViewPreference.Ledger);
  public isDarkTheme = signal<boolean>(false);
  public isMaximized = signal<boolean>(false);
  public isInitialized = signal<boolean>(false);

  // Computed Signals
  public todayString = computed<string>(() => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  });

  public formattedMonthTitle = computed<string>(() => {
    const d = new Date(Date.UTC(this.currentYear(), this.currentMonth() - 1, 1));
    const lang = this.settings().languagePreference === 2 ? 'sv-SE' : 'en-US';
    return d.toLocaleDateString(lang, { month: 'long', year: 'numeric' });
  });

  public selectedEntry = computed<WorkEntry | null>(() => {
    const date = this.selectedDate();
    if (!date) return null;
    const found = this.entries().find(e => e.date === date);
    if (found) return found;

    return {
      date,
      status: WorkEntryStatus.Incomplete,
      startTime: this.settings().defaultStartTime || '08:00',
      endTime: this.settings().defaultEndTime || '16:30',
      lunchMinutes: this.settings().defaultLunchMinutes ?? 30,
      projectName: this.settings().defaultProject || 'General',
      notes: null,
      scheduledMinutesOverride: null
    };
  });

  public summary = computed<MonthlySummary>(() => {
    return MonthlyCalculations.calculateMonthlySummary(
      this.monthRecord(),
      this.entries(),
      this.settings().expectedHours,
      this.settings().salary,
      this.settings().overtimeCompensation,
      this.holidays,
      this.todayString()
    );
  });

  public taxEstimate = computed<TaxEstimate>(() => {
    const gross = this.summary().grossSalary;
    return this.taxCalculator.calculate(gross, this.settings().taxSettings);
  });

  public missingDaysCount = computed<number>(() => {
    return this.summary().missingPastDays.length;
  });

  public constructor() {
    this.init();
  }

  public async init(): Promise<void> {
    try {
      const s = await this.bridge.getSettings();
      this.settings.set(s);
      this.activeView.set(s.monthViewPreference ?? MonthViewPreference.Ledger);

      // Set initial theme
      const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      const isDark = s.themePreference === ThemePreference.Dark || (s.themePreference === ThemePreference.System && prefersDark);
      this.setTheme(isDark);

      // Load projects
      const projs = await this.bridge.getProjects();
      this.projects.set(projs);

      // Load tax table
      const taxYear = s.taxSettings?.taxYear || 2026;
      await this.taxCalculator.loadTaxYear(taxYear);

      // Load current month
      await this.loadCurrentMonth();
      this.isInitialized.set(true);
    } catch (err) {
      console.error('Failed to initialize AppState:', err);
    }
  }

  public async loadCurrentMonth(): Promise<void> {
    const y = this.currentYear();
    const m = this.currentMonth();
    const defaultOpening = this.settings().openingBalanceMinutes || 0;

    const [monthRec, monthEntries] = await Promise.all([
      this.bridge.getMonthRecord(y, m, defaultOpening),
      this.bridge.getWorkEntries(y, m)
    ]);

    this.monthRecord.set(monthRec);
    this.entries.set(monthEntries);
  }

  public async selectMonth(year: number, month: number): Promise<void> {
    this.currentYear.set(year);
    this.currentMonth.set(month);
    this.closeEditor();
    await this.loadCurrentMonth();
  }

  public async nextMonth(): Promise<void> {
    let y = this.currentYear();
    let m = this.currentMonth() + 1;
    if (m > 12) {
      m = 1;
      y++;
    }
    await this.selectMonth(y, m);
  }

  public async previousMonth(): Promise<void> {
    let y = this.currentYear();
    let m = this.currentMonth() - 1;
    if (m < 1) {
      m = 12;
      y--;
    }
    await this.selectMonth(y, m);
  }

  public async goToToday(): Promise<void> {
    const d = new Date();
    await this.selectMonth(d.getFullYear(), d.getMonth() + 1);
    this.openEditor(this.todayString());
  }

  public openEditor(dateStr: string): void {
    this.selectedDate.set(dateStr);
    this.isEditorOpen.set(true);
  }

  public closeEditor(): void {
    this.isEditorOpen.set(false);
    this.selectedDate.set(null);
  }

  public async saveEntry(entry: WorkEntry): Promise<void> {
    await this.bridge.saveWorkEntry(entry);
    const updated = this.entries().filter(e => e.date !== entry.date);
    updated.push(entry);
    this.entries.set([...updated]);
  }

  public async deleteEntry(dateStr: string): Promise<void> {
    await this.bridge.deleteWorkEntry(dateStr);
    const updated = this.entries().filter(e => e.date !== dateStr);
    this.entries.set([...updated]);
    this.closeEditor();
  }

  public async saveMonthRecord(record: MonthRecord): Promise<void> {
    this.monthRecord.set(record);
    await this.bridge.saveMonthRecord(record);
  }

  public async updateSettings(settings: AppSettings): Promise<void> {
    this.settings.set(settings);
    await this.bridge.saveSettings(settings);

    if (settings.taxSettings?.taxYear) {
      await this.taxCalculator.loadTaxYear(settings.taxSettings.taxYear);
    }
  }

  public async saveProject(project: Project): Promise<void> {
    await this.bridge.saveProject(project);
    const list = this.projects().filter(p => p.id !== project.id);
    list.push(project);
    this.projects.set([...list]);
  }

  public async deleteProject(id: string): Promise<void> {
    await this.bridge.deleteProject(id);
    const list = this.projects().filter(p => p.id !== id);
    this.projects.set([...list]);
  }

  public setTheme(dark: boolean): void {
    this.isDarkTheme.set(dark);
    if (dark) {
      document.documentElement.classList.add('dark-theme');
      document.body.classList.add('dark-theme');
    } else {
      document.documentElement.classList.remove('dark-theme');
      document.body.classList.remove('dark-theme');
    }
  }

  public toggleTheme(): void {
    const next = !this.isDarkTheme();
    this.setTheme(next);
    const updated = {
      ...this.settings(),
      themePreference: next ? ThemePreference.Dark : ThemePreference.Light
    };
    this.updateSettings(updated);
  }

  public setView(view: MonthViewPreference): void {
    this.activeView.set(view);
    const updated = {
      ...this.settings(),
      monthViewPreference: view
    };
    this.updateSettings(updated);
  }

  public async quickCatchUp(): Promise<void> {
    const missing = this.summary().missingPastDays;
    if (missing.length === 0) return;

    const defaultStart = this.settings().defaultStartTime || '08:00';
    const defaultEnd = this.settings().defaultEndTime || '16:30';
    const defaultLunch = this.settings().defaultLunchMinutes ?? 30;
    const defaultProj = this.settings().defaultProject || 'General';

    for (const date of missing) {
      const entry: WorkEntry = {
        date,
        status: WorkEntryStatus.Worked,
        startTime: defaultStart,
        endTime: defaultEnd,
        lunchMinutes: defaultLunch,
        projectName: defaultProj,
        notes: null,
        scheduledMinutesOverride: null
      };
      await this.saveEntry(entry);
    }
  }

  public async exportExcel(): Promise<void> {
    const req: ReportExportRequest = {
      year: this.currentYear(),
      month: this.currentMonth(),
      employeeName: this.settings().employeeName || 'Employee',
      employerName: this.settings().employerName || 'Employer',
      entries: this.entries(),
      summary: this.summary(),
      language: this.settings().exportLanguagePreference ?? 2,
      overtimeMode: this.settings().overtimeCompensation.mode,
      dailyOvertimeThresholdHours: this.settings().overtimeCompensation.dailyThresholdHours
    };

    const monthStr = String(this.currentMonth()).padStart(2, '0');
    const safeName = (this.settings().employeeName || 'report').replace(/[^a-zA-Z0-9_-]/g, '_');
    const defaultFilename = `Dagsverk_${safeName}_${this.currentYear()}-${monthStr}.xlsx`;

    const res = await this.bridge.showSaveDialog({
      title: 'Export Timesheet Report',
      defaultPath: defaultFilename,
      filters: [{ name: 'Excel Workbook', extensions: ['xlsx'] }]
    });

    if (!res.canceled && res.filePath) {
      await this.bridge.exportExcel(req, res.filePath);
    }
  }
}
