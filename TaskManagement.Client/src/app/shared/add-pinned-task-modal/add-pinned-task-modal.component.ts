import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { WorkTaskResponse } from '../../core/models/task.models';

@Component({
  selector: 'app-add-pinned-task-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    @if (open) {
      <div class="modal-backdrop" (click)="close.emit()">
        <div class="modal-box" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>📌 Chọn công việc ghim lên Tổng quan</h3>
            <button class="btn-icon" (click)="close.emit()">✕</button>
          </div>
          <div class="modal-search">
            <input type="text" [(ngModel)]="keyword" placeholder="Tìm theo tên hoặc mã công việc..." />
          </div>
          <div class="modal-list">
            @if (filtered.length === 0) {
              <div class="empty-msg">Không tìm thấy công việc phù hợp.</div>
            } @else {
              @for (t of filtered; track t.id) {
                <label class="task-row">
                  <input
                    type="checkbox"
                    [checked]="pinnedIds.includes(t.id)"
                    (change)="togglePin.emit(t.id)"
                  />
                  <div class="task-info">
                    <div class="task-title">{{ t.title }}</div>
                    <div class="task-meta">
                      <span class="code-pill">{{ t.code }}</span>
                      <span>Hạn: {{ t.dueDate | date:'dd/MM/yyyy' }}</span>
                    </div>
                  </div>
                </label>
              }
            }
          </div>
          <div class="modal-footer">
            <span class="hint">Đã ghim: <strong>{{ pinnedIds.length }}</strong> công việc</span>
            <button class="btn-primary" (click)="close.emit()">Xong</button>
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
      z-index: 1000;
    }
    .modal-box {
      width: 460px;
      max-width: 94vw;
      max-height: 80vh;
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
      h3 { font-size: 14px; font-weight: 600; color: #111827; }
    }
    .btn-icon {
      border: none;
      background: transparent;
      font-size: 16px;
      color: #6b7280;
      cursor: pointer;
    }
    .modal-search {
      padding: 10px 16px;
      border-bottom: 1px solid #f3f4f6;
      input {
        width: 100%;
        padding: 7px 10px;
        border: 1px solid #d1d5db;
        border-radius: 6px;
        font-size: 12px;
        outline: none;
        &:focus { border-color: #1d8f56; }
      }
    }
    .modal-list {
      flex: 1;
      overflow-y: auto;
      padding: 8px 12px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .task-row {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      padding: 8px 10px;
      border-radius: 8px;
      cursor: pointer;
      &:hover { background: #f9fafb; }
      input[type='checkbox'] { margin-top: 3px; accent-color: #1d8f56; cursor: pointer; }
    }
    .task-info { flex: 1; min-width: 0; }
    .task-title { font-size: 13px; font-weight: 500; color: #111827; }
    .task-meta {
      display: flex;
      gap: 8px;
      align-items: center;
      margin-top: 3px;
      font-size: 11px;
      color: #6b7280;
    }
    .code-pill {
      background: #f3f4f6;
      padding: 1px 6px;
      border-radius: 4px;
      font-weight: 600;
      color: #374151;
    }
    .empty-msg { text-align: center; padding: 24px; color: #9ca3af; font-size: 12px; }
    .modal-footer {
      padding: 10px 16px;
      border-top: 1px solid #e5e7eb;
      display: flex;
      justify-content: space-between;
      align-items: center;
      .hint { font-size: 12px; color: #6b7280; }
    }
    .btn-primary {
      padding: 7px 16px;
      border: none;
      background: #1d8f56;
      color: #fff;
      border-radius: 6px;
      font-weight: 600;
      font-size: 12px;
      cursor: pointer;
    }
  `]
})
export class AddPinnedTaskModalComponent {
  @Input() open = false;
  @Input() tasks: WorkTaskResponse[] = [];
  @Input() pinnedIds: string[] = [];

  @Output() close = new EventEmitter<void>();
  @Output() togglePin = new EventEmitter<string>();

  keyword = '';

  get filtered(): WorkTaskResponse[] {
    const q = this.keyword.trim().toLowerCase();
    if (!q) return this.tasks;
    return this.tasks.filter(
      t => t.title.toLowerCase().includes(q) || t.code.toLowerCase().includes(q)
    );
  }
}
