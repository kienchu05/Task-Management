import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-login-screen',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="login-page">
      <div class="login-overlay"></div>
      <div class="login-card">
        <div class="login-brand">
          <div class="logo-box">📋</div>
          <div>
            <h1>Công việc — Blockchain</h1>
            <p>Hệ thống quản lý công việc &amp; Audit On-chain</p>
          </div>
        </div>

        <div class="mode-tabs">
          <button type="button" [class.active]="mode === 'login'" (click)="mode = 'login'">Đăng nhập</button>
          <button type="button" [class.active]="mode === 'register'" (click)="mode = 'register'">Đăng ký tài khoản</button>
        </div>

        @if (mode === 'login') {
          <form (ngSubmit)="onLogin()" class="login-form">
            <div class="form-group">
              <label>Tên đăng nhập</label>
              <input type="text" [(ngModel)]="username" name="username" placeholder="Nhập username (vd: admin, nhanvien1)" required />
            </div>
            <div class="form-group">
              <label>Mật khẩu</label>
              <input type="password" [(ngModel)]="password" name="password" placeholder="Nhập mật khẩu (mặc định: 123456)" required />
            </div>

            @if (errorMsg) {
              <div class="error-box">⚠️ {{ errorMsg }}</div>
            }

            <button type="submit" class="btn-submit" [disabled]="loading">
              {{ loading ? 'Đang đăng nhập...' : 'Đăng nhập' }}
            </button>
          </form>

          <div class="quick-accounts">
            <div class="quick-title">Chọn nhanh tài khoản demo (mật khẩu: 123456):</div>
            <div class="quick-btns">
              <button type="button" (click)="fillDemo('admin')">👑 Admin</button>
              <button type="button" (click)="fillDemo('nhanvien1')">👤 Nhân viên 1</button>
              <button type="button" (click)="fillDemo('nhanvien2')">👤 Nhân viên 2</button>
            </div>
          </div>

          <div class="divider"><span>hoặc</span></div>

          <button type="button" class="btn-metamask" [disabled]="loading" (click)="loginWallet.emit()">
            🦊 Đăng nhập trực tiếp bằng ví MetaMask
          </button>
        } @else {
          <form (ngSubmit)="onRegister()" class="login-form">
            <div class="form-group">
              <label>Họ và tên <span class="req">*</span></label>
              <input type="text" [(ngModel)]="regFullName" name="regFullName" placeholder="VD: Nguyễn Văn A" required />
            </div>
            <div class="form-group">
              <label>Tên đăng nhập <span class="req">*</span></label>
              <input type="text" [(ngModel)]="regUsername" name="regUsername" placeholder="Ít nhất 3 ký tự (vd: nhanvien3)" required />
            </div>
            <div class="form-group">
              <label>Mật khẩu <span class="req">*</span></label>
              <input type="password" [(ngModel)]="regPassword" name="regPassword" placeholder="Ít nhất 6 ký tự" required />
            </div>
            <div class="form-group">
              <label>Địa chỉ ví Ethereum (tùy chọn)</label>
              <input type="text" [(ngModel)]="regWallet" name="regWallet" placeholder="Để trống để hệ thống tự sinh ví 0x..." />
            </div>

            @if (errorMsg) {
              <div class="error-box">⚠️ {{ errorMsg }}</div>
            }

            <button type="submit" class="btn-submit" [disabled]="loading">
              {{ loading ? 'Đang tạo tài khoản...' : 'Đăng ký & Đăng nhập ngay' }}
            </button>
          </form>
        }
      </div>
    </div>
  `,
  styles: [`
    .login-page {
      height: 100vh;
      width: 100vw;
      background-image: url('https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1920&q=80');
      background-size: cover;
      background-position: center;
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
    }
    .login-overlay {
      position: absolute;
      inset: 0;
      background: rgba(15, 23, 42, 0.55);
      backdrop-filter: blur(4px);
    }
    .login-card {
      position: relative;
      z-index: 2;
      width: 430px;
      max-width: 94vw;
      background: #ffffff;
      border-radius: 14px;
      padding: 24px 26px;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.32);
    }
    .login-brand {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 16px;
      .logo-box {
        width: 44px;
        height: 44px;
        border-radius: 10px;
        background: linear-gradient(135deg, #1d8f56, #23a261);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 22px;
      }
      h1 { font-size: 18px; font-weight: 700; color: #111827; margin-bottom: 2px; }
      p { font-size: 12px; color: #6b7280; }
    }
    .mode-tabs {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px;
      background: #f3f4f6;
      padding: 4px;
      border-radius: 8px;
      margin-bottom: 16px;
      button {
        padding: 7px 10px;
        border: none;
        border-radius: 6px;
        background: transparent;
        font-size: 12px;
        font-weight: 600;
        color: #4b5563;
        cursor: pointer;
        &.active {
          background: #ffffff;
          color: #1d8f56;
          box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
        }
      }
    }
    .login-form {
      display: flex;
      flex-direction: column;
      gap: 11px;
    }
    .form-group {
      display: flex;
      flex-direction: column;
      gap: 4px;
      label { font-size: 12px; font-weight: 600; color: #374151; }
      .req { color: #ef4444; }
      input {
        padding: 9px 12px;
        border: 1px solid #d1d5db;
        border-radius: 8px;
        font-size: 13px;
        outline: none;
        &:focus { border-color: #1d8f56; box-shadow: 0 0 0 3px rgba(29, 143, 86, 0.14); }
      }
    }
    .error-box {
      background: #fef2f2;
      color: #b91c1c;
      border: 1px solid #fecaca;
      padding: 8px 10px;
      border-radius: 8px;
      font-size: 12px;
    }
    .btn-submit {
      margin-top: 4px;
      padding: 10px;
      border: none;
      border-radius: 8px;
      background: #1d8f56;
      color: #fff;
      font-weight: 600;
      font-size: 14px;
      cursor: pointer;
      &:hover { background: #177847; }
      &:disabled { opacity: 0.6; cursor: not-allowed; }
    }
    .quick-accounts {
      margin-top: 14px;
      background: #f9fafb;
      border: 1px solid #e5e7eb;
      border-radius: 8px;
      padding: 10px;
      .quick-title { font-size: 11px; color: #6b7280; margin-bottom: 8px; font-weight: 500; }
      .quick-btns {
        display: flex;
        gap: 6px;
        button {
          flex: 1;
          padding: 6px 8px;
          border: 1px solid #d1d5db;
          background: #fff;
          border-radius: 6px;
          font-size: 11px;
          font-weight: 600;
          color: #374151;
          cursor: pointer;
          &:hover { border-color: #1d8f56; color: #1d8f56; background: #ecfdf5; }
        }
      }
    }
    .divider {
      display: flex;
      align-items: center;
      text-align: center;
      margin: 14px 0;
      color: #9ca3af;
      font-size: 11px;
      &::before, &::after {
        content: '';
        flex: 1;
        border-bottom: 1px solid #e5e7eb;
      }
      span { padding: 0 10px; }
    }
    .btn-metamask {
      width: 100%;
      padding: 9px;
      border: 1px solid #d1d5db;
      background: #fff;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 600;
      color: #1f2937;
      cursor: pointer;
      &:hover { background: #f9fafb; }
    }
  `]
})
export class LoginScreenComponent {
  @Input() loading = false;
  @Input() errorMsg: string | null = null;

  @Output() loginPassword = new EventEmitter<{ username: string; password: string }>();
  @Output() registerAccount = new EventEmitter<{ username: string; password: string; fullName: string; walletAddress?: string }>();
  @Output() loginWallet = new EventEmitter<void>();

  mode: 'login' | 'register' = 'login';

  username = 'admin';
  password = '123456';

  regFullName = '';
  regUsername = '';
  regPassword = '';
  regWallet = '';

  fillDemo(user: string): void {
    this.username = user;
    this.password = '123456';
  }

  onLogin(): void {
    if (!this.username.trim() || !this.password) return;
    this.loginPassword.emit({ username: this.username.trim(), password: this.password });
  }

  onRegister(): void {
    if (!this.regFullName.trim() || !this.regUsername.trim() || !this.regPassword) return;
    this.registerAccount.emit({
      fullName: this.regFullName.trim(),
      username: this.regUsername.trim(),
      password: this.regPassword,
      walletAddress: this.regWallet.trim() || undefined
    });
  }
}
