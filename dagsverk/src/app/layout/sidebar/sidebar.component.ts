import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { AppStateService } from '../../core/app-state.service';

interface NavItem {
  route: string;
  label: string;
  icon: string;
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, MatListModule, MatIconModule, MatDividerModule],
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.scss']
})
export class SidebarComponent {
  public state = inject(AppStateService);

  public navItems: NavItem[] = [
    { route: '/timesheet', label: 'Timesheet', icon: 'schedule' },
    { route: '/projects', label: 'Projects', icon: 'folder' },
    { route: '/settings', label: 'Settings', icon: 'settings' },
    { route: '/backups', label: 'Database', icon: 'backup' }
  ];
}
