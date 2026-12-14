import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { WorkTaskResponse, WorkTaskStatus } from '../../core/models/task.models';

@Component({
  selector: 'app-dashboard-detail-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (open) {
      <div class="modal-backdrop" (click)="close.emit()">
        <div class="modal-box" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <div>
              <h3>{{ title }}</h3>
              <span class="sub-count">{{ tasks.length }} công việc</span>
            </div>
            <button class="btn-icon" (click)="close.emit()">✕</button>
          </div>
          <div class="modal-body">
            @if (tasks.length === 0) {
              <div class="empty-state">Không có công việc nào trong nhóm này.</div>
            } @else {
              @for (t of tasks; track t.id) {
                <div class="detail-row" (click)="selectTask.emit(t)">
                  <div class="row-left">
                    <span class="code-tag">{{ t.code }}</span>
                    <span class="row-title">{{ t.title }}</span>
                  </div>
                  <div class="row-right">
                    <span class="st-pill" [class]="'st-' + t.status">{{ statusLabel(t.status) }}</span>
                    <span class="date-txt">📅 {{ t.dueDate | date:'dd/MM/yyyy' }}</span>
                  </div>
                </div>
              }
            }
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(17, 24, 39, 0.5);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 940;
    }
    .modal-box {
      width: 620px;
      max-width: 94vw;
      max-height: 78vh;
      background: #fff;
      border-radius: 12px;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.25);
    }
    .modal-header {
      padding: 14px 18px;
      border-bottom: 1px solid #e5e7eb;
      display: flex;
      justify-content: space-between;
      align-items: center;
      h3 { font-size: 15px; font-weight: 700; color: #111827; margin-bottom: 2px; }
      .sub-count { font-size: 12px; color: #6b7280; }
    }
    .btn-icon {
      border: none;
      background: transparent;
      font-size: 16px;
      color: #6b7280;
      cursor: pointer;
    }
    .modal-body {
      padding: 12px 16px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .detail-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      padding: 10px 12px;
      border: 1px solid #e5e7eb;
      border-radius: 8px;
      cursor: pointer;
      &:hover { border-color: #1d8f56; background: #f0fdf4; }
    }
    .row-left {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }
    .code-tag {
      background: #f3f4f6;
      color: #374151;
      font-weight: 700;
      font-size: 11px;
      padding: 2px 6px;
      border-radius: 4px;
      flex-shrink: 0;
    }
    .row-title {
      font-weight: 600;
      font-size: 13px;
      color: #111827;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .row-right {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }
    .date-txt { font-size: 11px; color: #6b7280; }
    .st-pill {
      padding: 2px 7px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 600;
      &.st-0 { background: #f3f4f6; color: #4b5563; }
      &.st-1 { background: #dbeafe; color: #1d4ed8; }
      &.st-2 { background: #f3e8ff; color: #7e22ce; }
      &.st-3 { background: #dcfce7; color: #15803d; }
      &.st-4 { background: #ffedd5; color: #c2410c; }
      &.st-5 { background: #fee2e2; color: #b91c1c; }
      &.st-6 { background: #e0f2fe; color: #0369a1; }
      &.st-7 { background: #fef2f2; color: #dc2626; }
    }
    .empty-state {
      text-align: center;
      padding: 28px;
      color: #9ca3af;
      font-size: 13px;
    }
  `]
})
export class DashboardDetailModalComponent {
  @Input() open = false;
  @Input() title = '';
  @Input() tasks: WorkTaskResponse[] = [];

  @Output() close = new EventEmitter<void>();
  @Output() selectTask = new EventEmitter<WorkTaskResponse>();

  statusLabel(status: WorkTaskStatus): string {
    switch (status) {
      case WorkTaskStatus.Created: return 'Mới tạo';
      case WorkTaskStatus.Assigned: return 'Chờ xác nhận';
      case WorkTaskStatus.InProgress: return 'Đang thực hiện';
      case WorkTaskStatus.Declined: return 'Nhân viên từ chối';
      case WorkTaskStatus.Submitted: return 'Chờ duyệt';
      case WorkTaskStatus.Approved: return 'Hoàn thành';
      case WorkTaskStatus.Rejected: return 'Từ chối kết quả';
      case WorkTaskStatus.Cancelled: return 'Đã hủy';
      default: return 'Không rõ';
    }
  }
}
