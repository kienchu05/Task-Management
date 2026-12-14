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
            <p>Đăng nhập hệ thống quản lý công việc &amp; Audit On-chain</p>
          </div>
        </div>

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
      width: 420px;
      max-width: 94vw;
      background: #ffffff;
      border-radius: 14px;
      padding: 28px 26px;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.32);
    }
    .login-brand {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 20px;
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
    .login-form {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .form-group {
      display: flex;
      flex-direction: column;
      gap: 5px;
      label { font-size: 12px; font-weight: 600; color: #374151; }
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
      margin-top: 16px;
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
      margin: 16px 0;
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
  @Output() loginWallet = new EventEmitter<void>();

  username = 'admin';
  password = '123456';

  fillDemo(user: string): void {
    this.username = user;
    this.password = '123456';
  }

  onLogin(): void {
    if (!this.username.trim() || !this.password) return;
    this.loginPassword.emit({ username: this.username.trim(), password: this.password });
  }
}
