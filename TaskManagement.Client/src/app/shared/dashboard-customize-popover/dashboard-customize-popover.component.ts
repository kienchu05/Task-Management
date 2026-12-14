import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface DashboardPreferences {
  bgId: string;
  showPinned: boolean;
  showTodayStats: boolean;
  showEisenhower: boolean;
  showDonuts: boolean;
  showTodoList: boolean;
}

export interface WallpaperOption {
  id: string;
  name: string;
  url: string;
  thumb: string;
}

export const WALLPAPER_OPTIONS: WallpaperOption[] = [
  {
    id: 'mountain',
    name: 'Núi hồ (Mặc định)',
    url: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1920&q=80',
    thumb: 'linear-gradient(135deg, #1e3a5f, #2e7d6f)'
  },
  {
    id: 'forest',
    name: 'Rừng thông xanh',
    url: 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1920&q=80',
    thumb: 'linear-gradient(135deg, #14532d, #4ade80)'
  },
  {
    id: 'sunset',
    name: 'Hoàng hôn biển',
    url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1920&q=80',
    thumb: 'linear-gradient(135deg, #ea580c, #fbbf24)'
  },
  {
    id: 'minimal',
    name: 'Tối giản hiện đại',
    url: '',
    thumb: 'linear-gradient(135deg, #1e293b, #0f766e)'
  }
];

@Component({
  selector: 'app-dashboard-customize-popover',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (open) {
      <div class="popover-backdrop" (click)="close.emit()"></div>
      <div class="popover-card" (click)="$event.stopPropagation()">
        <div class="popover-header">
          <span>⚙ Tùy chỉnh Tổng quan</span>
          <button class="btn-icon" (click)="close.emit()">✕</button>
        </div>

        <div class="popover-section">
          <div class="section-title">Hình nền Dashboard</div>
          <div class="wallpaper-grid">
            @for (wp of wallpapers; track wp.id) {
              <button
                type="button"
                class="wp-item"
                [class.selected]="prefs.bgId === wp.id"
                [style.background]="wp.thumb"
                (click)="updatePref('bgId', wp.id)"
              >
                <span>{{ wp.name }}</span>
              </button>
            }
          </div>
        </div>

        <div class="popover-section">
          <div class="section-title">Hiển thị tiện ích (Widgets)</div>
          <label class="toggle-row">
            <span>Danh sách công việc được ghim</span>
            <input type="checkbox" [checked]="prefs.showPinned" (change)="toggleBool('showPinned')" />
          </label>
          <label class="toggle-row">
            <span>Số lượng công việc hôm nay</span>
            <input type="checkbox" [checked]="prefs.showTodayStats" (change)="toggleBool('showTodayStats')" />
          </label>
          <label class="toggle-row">
            <span>Ma trận Eisenhower</span>
            <input type="checkbox" [checked]="prefs.showEisenhower" (change)="toggleBool('showEisenhower')" />
          </label>
          <label class="toggle-row">
            <span>Biểu đồ thống kê Donut</span>
            <input type="checkbox" [checked]="prefs.showDonuts" (change)="toggleBool('showDonuts')" />
          </label>
          <label class="toggle-row">
            <span>Danh sách việc cần làm</span>
            <input type="checkbox" [checked]="prefs.showTodoList" (change)="toggleBool('showTodoList')" />
          </label>
        </div>
      </div>
    }
  `,
  styles: [`
    .popover-backdrop {
      position: fixed;
      inset: 0;
      z-index: 800;
    }
    .popover-card {
      position: absolute;
      top: 46px;
      left: 16px;
      width: 300px;
      background: #ffffff;
      border-radius: 12px;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.24);
      z-index: 810;
      padding: 14px;
      color: #1f2937;
    }
    .popover-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-weight: 700;
      font-size: 13px;
      padding-bottom: 10px;
      border-bottom: 1px solid #e5e7eb;
    }
    .btn-icon {
      border: none;
      background: transparent;
      color: #6b7280;
      cursor: pointer;
      font-size: 14px;
    }
    .popover-section {
      margin-top: 12px;
    }
    .section-title {
      font-size: 11px;
      font-weight: 600;
      color: #6b7280;
      text-transform: uppercase;
      margin-bottom: 8px;
    }
    .wallpaper-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px;
    }
    .wp-item {
      height: 44px;
      border-radius: 8px;
      border: 2px solid transparent;
      color: #fff;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
      text-shadow: 0 1px 3px rgba(0, 0, 0, 0.5);
      &.selected {
        border-color: #1d8f56;
        box-shadow: 0 0 0 2px rgba(29, 143, 86, 0.3);
      }
    }
    .toggle-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 6px 2px;
      font-size: 12px;
      cursor: pointer;
      input { accent-color: #1d8f56; cursor: pointer; }
    }
  `]
})
export class DashboardCustomizePopoverComponent {
  readonly wallpapers = WALLPAPER_OPTIONS;

  @Input() open = false;
  @Input() prefs!: DashboardPreferences;
  @Output() close = new EventEmitter<void>();
  @Output() prefsChange = new EventEmitter<DashboardPreferences>();

  updatePref<K extends keyof DashboardPreferences>(key: K, value: DashboardPreferences[K]): void {
    this.prefsChange.emit({ ...this.prefs, [key]: value });
  }

  toggleBool(key: 'showPinned' | 'showTodayStats' | 'showEisenhower' | 'showDonuts' | 'showTodoList'): void {
    this.prefsChange.emit({ ...this.prefs, [key]: !this.prefs[key] });
  }
}
