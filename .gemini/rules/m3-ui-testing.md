# Official Angular, Angular Material & Material 3 Protocol

All frontend development in this project MUST strictly adhere to the official documentation as the sole source of truth:

## 1. Angular Code Architecture (Source: https://angular.dev/ai/develop-with-ai)
- **Standalone Components**: Every component, directive, and pipe is standalone (`standalone: true`). Never use NgModules.
- **Signals & Reactivity**:
  - State management: Use `signal<T>()` and `computed<T>()`.
  - Component inputs: Use `input<T>()` and `input.required<T>()`.
  - Component outputs: Use `output<T>()`.
  - Two-way binding: Use `model<T>()` or explicit signals.
- **Control Flow**: Exclusively use built-in template syntax (`@if`, `@else if`, `@else`, `@for (item of items; track item.id)`, `@switch`, `@case`). Never use legacy `*ngIf` or `*ngFor`.
- **Dependency Injection**: Use `inject(Service)` instead of constructor injection.
- **Change Detection**: Favor `ChangeDetectionStrategy.OnPush` with Signals.

## 2. Angular Material Implementation (Source: https://material.angular.dev/)
- Use official Angular Material components directly (`mat-toolbar`, `mat-sidenav`, `mat-nav-list`, `mat-list-item`, `mat-table`, `mat-card`, `mat-form-field`, `mat-select`, `mat-button-toggle`, `mat-chip-listbox`, `mat-chip-option`, `mat-dialog`, `mat-menu`, `mat-divider`, `mat-tooltip`).
- Use `<mat-icon>` (with `MatIconModule`) for all icons inside buttons and components so Angular Material MDC handles centering, spacing, and touch targets natively without ad-hoc CSS margin hacks.
- Forms: Use `<mat-form-field appearance="outline" subscriptSizing="dynamic">` with `<mat-label>`, `<input matInput>`, `<mat-icon matPrefix>`, and `<mat-icon matSuffix>`.

## 3. Material Design 3 Guidelines (Source: https://m3.material.io/ & https://m3.material.io/components)
- **Navigation**: Desktop uses a persistent 220–240px Navigation Drawer (`mat-nav-list` with active pill indicators) or Expanded Navigation Rail. Never mobile bottom bars on desktop.
- **Side Sheets**: Anchor to right edge, fixed width (360–400px), with header (title + close icon button), scrollable body, and sticky footer with confirmation actions (`Save Entry`, `Cancel`).
- **Color Roles & Restraint**:
  - Unified Primary: Google Blue (`#0B57D0` in light, `#A8C7FA` in dark).
  - Tonal Surface System: `surface`, `surface-container-lowest`, `surface-container-low`, `surface-container`, `surface-container-high`.
  - Do NOT use rainbow colored cards, neon outlines, or saturated full-row backgrounds. Use muted semantic containers (`success-container`, `warning-container`) strictly for badges/alerts.
- **Desktop Layout Density**: Keep forms, settings, and project lists constrained within readable container widths (max 900–960px).

## 4. Mandatory Closed-Loop Visual Inspection
Never finish a UI task from code analysis alone. Always:
1. Run `npm run visual:capture` (`scripts/capture-screens.ts`).
2. Inspect the generated screenshots in `.gemini/antigravity/brain/<conv-id>/screenshots/` with `view_file`.
3. Check alignment, typography hierarchy, button icon placement, and Light/Dark themes.
4. Refine code and re-verify before reporting completion.
