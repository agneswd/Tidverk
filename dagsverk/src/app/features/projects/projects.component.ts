import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AppStateService } from '../../core/app-state.service';
import { Project } from '../../core/models';

@Component({
  selector: 'app-projects',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSlideToggleModule,
    MatTooltipModule
  ],
  templateUrl: './projects.component.html',
  styleUrls: ['./projects.component.scss']
})
export class ProjectsComponent {
  public state = inject(AppStateService);

  public newProjectName = signal<string>('');
  public newProjectColor = signal<string>('#006494');

  public availableColors = [
    '#006494', // Azure
    '#00838f', // Teal
    '#2e7d32', // Green
    '#ed6c02', // Orange
    '#c2185b', // Pink
    '#7b1fa2', // Purple
    '#5c6bc0', // Indigo
    '#455a64'  // Blue Grey
  ];

  public async onAddProject(): Promise<void> {
    const name = this.newProjectName().trim();
    if (!name) return;

    const newProj: Project = {
      id: `proj-${Date.now()}`,
      name,
      color: this.newProjectColor(),
      isActive: true,
      isDefault: this.state.projects().length === 0
    };

    await this.state.saveProject(newProj);
    this.newProjectName.set('');
  }

  public async onSetDefault(project: Project): Promise<void> {
    for (const p of this.state.projects()) {
      const updated = { ...p, isDefault: p.id === project.id };
      await this.state.saveProject(updated);
    }
  }

  public async onToggleActive(project: Project): Promise<void> {
    const updated = { ...project, isActive: !project.isActive };
    await this.state.saveProject(updated);
  }

  public async onDelete(project: Project): Promise<void> {
    if (project.isDefault) return;
    await this.state.deleteProject(project.id);
  }
}
