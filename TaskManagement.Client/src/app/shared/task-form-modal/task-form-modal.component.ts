import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TaskPriority, WorkTaskResponse } from '../../core/models/task.models';

@Component({
  selector: 'app-task-form-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    @if (open) {
      <div class="modal-backdrop" (click)="close.emit()">
        <div class="modal-box" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>{{ editingTask ? 'Cập nhật công việc' : 'Thêm công việc mới (Ghi nhận On-chain)' }}</h3>
            <button class="btn-icon" (click)="close.emit()">✕</button>
          </div>
          <form (ngSubmit)="onSubmit()" class="modal-body">
            @if (!editingTask) {
              <div class="form-group">
                <label>Mã công việc <span class="req">*</span></label>
                <input type="text" [(ngModel)]="code" name="code" placeholder="VD: TASK-001" required />
              </div>
            }
            <div class="form-group">
              <label>Tiêu đề công việc <span class="req">*</span></label>
              <input type="text" [(ngModel)]="title" name="title" placeholder="Nhập tên công việc..." required />
            </div>
            <div class="form-group">
              <label>Mô tả chi tiết</label>
              <textarea [(ngModel)]="description" name="description" rows="3" placeholder="Nội dung yêu cầu, tiêu chí nghiệm thu..."></textarea>
            </div>
            <div class="form-row-2">
              <div class="form-group">
                <label>Hạn hoàn thành <span class="req">*</span></label>
                <input type="datetime-local" [(ngModel)]="dueDateLocal" name="dueDateLocal" required />
              </div>
              <div class="form-group">
                <label>Mức độ ưu tiên</label>
                <select [(ngModel)]="priority" name="priority">
                  <option [ngValue]="Priority.Low">🟢 Thấp</option>
                  <option [ngValue]="Priority.Medium">🔵 Trung bình</option>
                  <option [ngValue]="Priority.High">🟠 Cao</option>
                  <option [ngValue]="Priority.Urgent">🔴 Khẩn cấp</option>
                </select>
              </div>
            </div>
            @if (errorMsg) {
              <div class="error-banner">{{ errorMsg }}</div>
            }
            <div class="modal-footer">
              <button type="button" class="btn-secondary" (click)="close.emit()">Hủy</button>
              <button type="submit" class="btn-primary" [disabled]="saving">
                {{ saving ? 'Đang ghi lên Blockchain...' : (editingTask ? 'Lưu thay đổi' : 'Tạo công việc') }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [`
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(17, 24, 39, 0.55);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
    }
    .modal-box {
      width: 480px;
      max-width: 94vw;
      background: #fff;
      border-radius: 12px;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.25);
      overflow: hidden;
    }
    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 14px 18px;
      border-bottom: 1px solid #e5e7eb;
      h3 { font-size: 15px; font-weight: 600; color: #111827; }
    }
    .btn-icon {
      border: none;
      background: transparent;
      font-size: 16px;
      color: #6b7280;
      cursor: pointer;
    }
    .modal-body {
      padding: 16px 18px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .form-group {
      display: flex;
      flex-direction: column;
      gap: 5px;
      label { font-size: 12px; font-weight: 600; color: #374151; }
      .req { color: #ef4444; }
      input, textarea, select {
        padding: 8px 10px;
        border: 1px solid #d1d5db;
        border-radius: 6px;
        font-size: 13px;
        font-family: inherit;
        background: #fff;
        outline: none;
        &:focus { border-color: #1d8f56; box-shadow: 0 0 0 2px rgba(29, 143, 86, 0.15); }
      }
    }
    .form-row-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }
    .error-banner {
      background: #fef2f2;
      color: #b91c1c;
      border: 1px solid #fecaca;
      padding: 8px 10px;
      border-radius: 6px;
      font-size: 12px;
    }
    .modal-footer {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      margin-top: 6px;
    }
    .btn-secondary {
      padding: 8px 14px;
      border: 1px solid #d1d5db;
      background: #fff;
      border-radius: 6px;
      cursor: pointer;
      font-weight: 500;
    }
    .btn-primary {
      padding: 8px 16px;
      border: none;
      background: #1d8f56;
      color: #fff;
      border-radius: 6px;
      cursor: pointer;
      font-weight: 600;
      &:disabled { opacity: 0.6; cursor: not-allowed; }
    }
  `]
})
export class TaskFormModalComponent implements OnChanges {
  readonly Priority = TaskPriority;

  @Input() open = false;
  @Input() editingTask: WorkTaskResponse | null = null;
  @Input() duplicateFrom: WorkTaskResponse | null = null;
  @Input() saving = false;
  @Input() errorMsg: string | null = null;

  @Output() close = new EventEmitter<void>();
  @Output() submitForm = new EventEmitter<{ code: string; title: string; description: string; dueDate: string; priority: TaskPriority }>();

  code = '';
  title = '';
  description = '';
  dueDateLocal = '';
  priority: TaskPriority = TaskPriority.Medium;

  ngOnChanges(): void {
    if (this.open) {
      if (this.editingTask) {
        this.code = this.editingTask.code;
        this.title = this.editingTask.title;
        this.description = this.editingTask.description || '';
        this.dueDateLocal = this.toLocalInput(this.editingTask.dueDate);
        this.priority = this.editingTask.priority ?? TaskPriority.Medium;
      } else if (this.duplicateFrom) {
        this.code = `${this.duplicateFrom.code}-COPY`;
        this.title = `${this.duplicateFrom.title} (Bản sao)`;
        this.description = this.duplicateFrom.description || '';
        this.priority = this.duplicateFrom.priority ?? TaskPriority.Medium;
        const tomorrow = new Date(Date.now() + 86400000);
        this.dueDateLocal = this.toLocalInput(tomorrow.toISOString());
      } else {
        this.code = `TASK-${Math.floor(100 + Math.random() * 900)}`;
        this.title = '';
        this.description = '';
        this.priority = TaskPriority.Medium;
        const tomorrow = new Date(Date.now() + 86400000);
        this.dueDateLocal = this.toLocalInput(tomorrow.toISOString());
      }
    }
  }

  onSubmit(): void {
    if (!this.title.trim() || !this.dueDateLocal) return;
    this.submitForm.emit({
      code: this.code.trim(),
      title: this.title.trim(),
      description: this.description.trim(),
      dueDate: new Date(this.dueDateLocal).toISOString(),
      priority: Number(this.priority) as TaskPriority
    });
  }

  private toLocalInput(iso: string): string {
    const d = new Date(iso);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
}
