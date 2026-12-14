import { Component, Input, computed } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface DonutSegment {
  label: string;
  count: number;
  color: string;
}

@Component({
  selector: 'app-donut-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="donut-card">
      <div class="donut-header">
        <span class="donut-title">{{ title }}</span>
        <span class="donut-filter">Tất cả ▾</span>
      </div>
      <div class="donut-body">
        <div class="donut-chart-wrap">
          <svg viewBox="0 0 120 120" class="donut-svg">
            <circle cx="60" cy="60" r="46" fill="none" stroke="#e5e7eb" stroke-width="14"></circle>
            @for (arc of arcs; track arc.label) {
              <circle
                cx="60"
                cy="60"
                r="46"
                fill="none"
                [attr.stroke]="arc.color"
                stroke-width="14"
                [attr.stroke-dasharray]="arc.dashArray"
                [attr.stroke-dashoffset]="arc.dashOffset"
                transform="rotate(-90 60 60)"
              ></circle>
            }
          </svg>
          <div class="donut-center">
            <div class="donut-total">{{ total }}</div>
            <div class="donut-unit">công việc</div>
          </div>
        </div>
        <div class="donut-legend">
          @for (seg of segments; track seg.label) {
            <div class="legend-item">
              <span class="legend-dot" [style.background]="seg.color"></span>
              <span class="legend-count">{{ seg.count }}</span>
              <span class="legend-label">{{ seg.label }}</span>
            </div>
          }
        </div>
      </div>
    </div>
  `,
  styles: [`
    .donut-card {
      background: #ffffff;
      border-radius: 10px;
      padding: 12px 14px;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.08);
    }
    .donut-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 10px;
    }
    .donut-title {
      font-weight: 600;
      font-size: 13px;
      color: #111827;
    }
    .donut-filter {
      font-size: 12px;
      color: #6b7280;
      cursor: pointer;
    }
    .donut-body {
      display: flex;
      align-items: center;
      gap: 14px;
    }
    .donut-chart-wrap {
      position: relative;
      width: 96px;
      height: 96px;
      flex-shrink: 0;
    }
    .donut-svg {
      width: 100%;
      height: 100%;
    }
    .donut-center {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      pointer-events: none;
    }
    .donut-total {
      font-size: 18px;
      font-weight: 700;
      color: #111827;
      line-height: 1.1;
    }
    .donut-unit {
      font-size: 10px;
      color: #6b7280;
    }
    .donut-legend {
      display: flex;
      flex-direction: column;
      gap: 4px;
      flex: 1;
      min-width: 0;
    }
    .legend-item {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      color: #374151;
    }
    .legend-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      flex-shrink: 0;
    }
    .legend-count {
      font-weight: 600;
      min-width: 16px;
    }
    .legend-label {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      color: #4b5563;
    }
  `]
})
export class DonutCardComponent {
  @Input() title = '';
  @Input() segments: DonutSegment[] = [];

  get total(): number {
    return this.segments.reduce((sum, s) => sum + s.count, 0);
  }

  get arcs(): Array<{ label: string; color: string; dashArray: string; dashOffset: number }> {
    const circumference = 2 * Math.PI * 46;
    const total = this.total;
    if (total === 0) return [];

    let offset = 0;
    return this.segments
      .filter(s => s.count > 0)
      .map(s => {
        const len = (s.count / total) * circumference;
        const arc = {
          label: s.label,
          color: s.color,
          dashArray: `${len} ${circumference - len}`,
          dashOffset: -offset
        };
        offset += len;
        return arc;
      });
  }
}
