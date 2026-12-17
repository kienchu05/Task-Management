import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, firstValueFrom } from 'rxjs';
import { BrowserProvider } from 'ethers';
import { AuthTokenResponse, EmployeeDto, NonceResponse } from '../models/task.models';

declare global {
  interface Window {
    ethereum?: any;
  }
}

const TOKEN_KEY = 'tm_jwt_token';
const REFRESH_TOKEN_KEY = 'tm_refresh_token';
const WALLET_KEY = 'tm_wallet_address';
const ROLE_KEY = 'tm_wallet_role';
const NAME_KEY = 'tm_full_name';
export const API_BASE_URL = 'http://localhost:5187';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private _token = signal<string | null>(localStorage.getItem(TOKEN_KEY));
  private _refreshToken = signal<string | null>(localStorage.getItem(REFRESH_TOKEN_KEY));
  private _wallet = signal<string | null>(localStorage.getItem(WALLET_KEY));
  private _role = signal<string>(localStorage.getItem(ROLE_KEY) || 'Employee');
  private _fullName = signal<string | null>(localStorage.getItem(NAME_KEY));
  private _loading = signal<boolean>(false);
  private _error = signal<string | null>(null);

  readonly token = this._token.asReadonly();
  readonly refreshToken = this._refreshToken.asReadonly();
  readonly wallet = this._wallet.asReadonly();
  readonly role = this._role.asReadonly();
  readonly fullName = this._fullName.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();
  readonly isAuthenticated = computed(() => !!this._token() && !!this._wallet());
  readonly isAdmin = computed(() => this._role() === 'Admin');

  readonly shortWallet = computed(() => {
    const w = this._wallet();
    if (!w) return '';
    return `${w.slice(0, 6)}...${w.slice(-4)}`;
  });

  readonly displayName = computed(() => this._fullName() || this.shortWallet() || 'bạn');

  constructor(private http: HttpClient) {}

  async loginWithPassword(username: string, password: string): Promise<boolean> {
    this._error.set(null);
    this._loading.set(true);
    try {
      const authRes = await firstValueFrom(
        this.http.post<AuthTokenResponse>(`${API_BASE_URL}/api/auth/login`, {
          username,
          password
        })
      );
      this.saveSession(authRes);
      return true;
    } catch (err: any) {
      const msg = err?.error?.Message || err?.error?.message || 'Sai tên đăng nhập hoặc mật khẩu.';
      this._error.set(msg);
      return false;
    } finally {
      this._loading.set(false);
    }
  }

  async registerAccount(payload: {
    username: string;
    password: string;
    fullName: string;
    walletAddress?: string;
  }): Promise<boolean> {
    this._error.set(null);
    this._loading.set(true);
    try {
      const authRes = await firstValueFrom(
        this.http.post<AuthTokenResponse>(`${API_BASE_URL}/api/auth/register`, payload)
      );
      this.saveSession(authRes);
      return true;
    } catch (err: any) {
      const msg = err?.error?.Message || err?.error?.message || 'Đăng ký tài khoản thất bại.';
      this._error.set(msg);
      return false;
    } finally {
      this._loading.set(false);
    }
  }

  createUser(payload: {
    username: string;
    password: string;
    fullName: string;
    role: 'Admin' | 'Employee';
    walletAddress?: string;
  }): Observable<EmployeeDto> {
    return this.http.post<EmployeeDto>(`${API_BASE_URL}/api/auth/users`, payload);
  }

  getEmployees(): Observable<EmployeeDto[]> {
    return this.http.get<EmployeeDto[]>(`${API_BASE_URL}/api/auth/employees`);
  }

  async connectAndLogin(): Promise<boolean> {
    this._error.set(null);
    if (!window.ethereum) {
      this._error.set('Chưa phát hiện ví MetaMask. Vui lòng cài đặt MetaMask trên trình duyệt.');
      return false;
    }

    this._loading.set(true);
    try {
      const provider = new BrowserProvider(window.ethereum);
      await provider.send('eth_requestAccounts', []);
      const signer = await provider.getSigner();
      const walletAddress = (await signer.getAddress()).toLowerCase();

      // 1. Lấy Nonce từ Backend
      const nonceRes = await firstValueFrom(
        this.http.get<NonceResponse>(`${API_BASE_URL}/api/auth/nonce/${walletAddress}`)
      );

      // 2. Ký thông điệp EIP-191 bằng MetaMask
      const signature = await signer.signMessage(nonceRes.messageToSign);

      // 3. Xác thực chữ ký để nhận JWT
      const authRes = await firstValueFrom(
        this.http.post<AuthTokenResponse>(`${API_BASE_URL}/api/auth/verify-signature`, {
          walletAddress,
          signature
        })
      );

      this.saveSession({ ...authRes, walletAddress });
      return true;
    } catch (err: any) {
      const msg = err?.error?.Message || err?.error?.message || err?.message || 'Đăng nhập bằng ví thất bại.';
      this._error.set(msg);
      return false;
    } finally {
      this._loading.set(false);
    }
  }

  async refreshAccessToken(): Promise<string | null> {
    const rt = this._refreshToken();
    if (!rt) return null;
    try {
      const authRes = await firstValueFrom(
        this.http.post<AuthTokenResponse>(`${API_BASE_URL}/api/auth/refresh`, {
          refreshToken: rt
        })
      );
      this.saveSession(authRes);
      return this._token();
    } catch {
      this.clearLocalSession();
      return null;
    }
  }

  private saveSession(authRes: AuthTokenResponse): void {
    const jwt = authRes.accessToken || authRes.token;
    const walletAddress = (authRes.walletAddress || '').toLowerCase();
    if (!jwt || !walletAddress) {
      throw new Error('Không nhận được thông tin phiên đăng nhập hợp lệ.');
    }
    const role = authRes.role || 'Employee';
    const fullName = authRes.fullName || '';

    localStorage.setItem(TOKEN_KEY, jwt);
    localStorage.setItem(WALLET_KEY, walletAddress);
    localStorage.setItem(ROLE_KEY, role);
    if (authRes.refreshToken) {
      localStorage.setItem(REFRESH_TOKEN_KEY, authRes.refreshToken);
      this._refreshToken.set(authRes.refreshToken);
    }
    if (fullName) localStorage.setItem(NAME_KEY, fullName);
    else localStorage.removeItem(NAME_KEY);

    this._token.set(jwt);
    this._wallet.set(walletAddress);
    this._role.set(role);
    this._fullName.set(fullName || null);
  }

  logout(): void {
    if (this._token()) {
      this.http.post(`${API_BASE_URL}/api/auth/logout`, {}).subscribe({ error: () => {} });
    }
    this.clearLocalSession();
  }

  private clearLocalSession(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(WALLET_KEY);
    localStorage.removeItem(ROLE_KEY);
    localStorage.removeItem(NAME_KEY);
    this._token.set(null);
    this._refreshToken.set(null);
    this._wallet.set(null);
    this._role.set('Employee');
    this._fullName.set(null);
    this._error.set(null);
  }
}
