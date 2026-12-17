import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-create-user-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    @if (open) {
      <div class="modal-backdrop" (click)="close.emit()">
        <div class="modal-box" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>👤 Tạo tài khoản mới (Tự sinh ví Blockchain)</h3>
            <button class="btn-icon" (click)="close.emit()">✕</button>
          </div>
          <form (ngSubmit)="onSubmit()" class="modal-body">
            <div class="form-group">
              <label>Họ và tên <span class="req">*</span></label>
              <input type="text" [(ngModel)]="fullName" name="fullName" placeholder="VD: Phạm Nhân Viên 3" required />
            </div>
            <div class="form-row-2">
              <div class="form-group">
                <label>Tên đăng nhập <span class="req">*</span></label>
                <input type="text" [(ngModel)]="username" name="username" placeholder="vd: nhanvien3" required />
              </div>
              <div class="form-group">
                <label>Mật khẩu <span class="req">*</span></label>
                <input type="password" [(ngModel)]="password" name="password" placeholder="Tối thiểu 6 ký tự" required />
              </div>
            </div>
            <div class="form-row-2">
              <div class="form-group">
                <label>Vai trò</label>
                <select [(ngModel)]="role" name="role">
                  <option value="Employee">👤 Nhân viên (Employee)</option>
                  <option value="Admin">👑 Quản lý (Admin)</option>
                </select>
              </div>
              <div class="form-group">
                <label>Địa chỉ ví (tùy chọn)</label>
                <input type="text" [(ngModel)]="walletAddress" name="walletAddress" placeholder="Để trống để tự sinh 0x..." />
              </div>
            </div>

            @if (errorMsg) {
              <div class="error-banner">⚠️ {{ errorMsg }}</div>
            }
            @if (successMsg) {
              <div class="success-banner">✅ {{ successMsg }}</div>
            }

            <div class="modal-footer">
              <button type="button" class="btn-secondary" (click)="close.emit()">Đóng</button>
              <button type="submit" class="btn-primary" [disabled]="saving">
                {{ saving ? 'Đang tạo...' : 'Tạo tài khoản' }}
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
      h3 { font-size: 14px; font-weight: 600; color: #111827; }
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
    .form-row-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }
    .form-group {
      display: flex;
      flex-direction: column;
      gap: 5px;
      label { font-size: 12px; font-weight: 600; color: #374151; }
      .req { color: #ef4444; }
      input, select {
        padding: 8px 10px;
        border: 1px solid #d1d5db;
        border-radius: 6px;
        font-size: 13px;
        background: #fff;
        outline: none;
        &:focus { border-color: #1d8f56; }
      }
    }
    .error-banner {
      background: #fef2f2;
      color: #b91c1c;
      border: 1px solid #fecaca;
      padding: 8px 10px;
      border-radius: 6px;
      font-size: 12px;
    }
    .success-banner {
      background: #ecfdf5;
      color: #065f46;
      border: 1px solid #6ee7b7;
      padding: 8px 10px;
      border-radius: 6px;
      font-size: 12px;
      word-break: break-all;
    }
    .modal-footer {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      margin-top: 4px;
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
export class CreateUserModalComponent {
  @Input() open = false;
  @Input() saving = false;
  @Input() errorMsg: string | null = null;
  @Input() successMsg: string | null = null;

  @Output() close = new EventEmitter<void>();
  @Output() createUser = new EventEmitter<{
    username: string;
    password: string;
    fullName: string;
    role: 'Admin' | 'Employee';
    walletAddress?: string;
  }>();

  fullName = '';
  username = '';
  password = '';
  role: 'Admin' | 'Employee' = 'Employee';
  walletAddress = '';

  onSubmit(): void {
    if (!this.fullName.trim() || !this.username.trim() || !this.password) return;
    this.createUser.emit({
      fullName: this.fullName.trim(),
      username: this.username.trim(),
      password: this.password,
      role: this.role,
      walletAddress: this.walletAddress.trim() || undefined
    });
  }
}
