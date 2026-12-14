import { Component, EventEmitter, Input, Output, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { firstValueFrom } from 'rxjs';
import {
  EmployeeDto,
  TaskPriority,
  VerificationResultDto,
  WorkTaskResponse,
  WorkTaskStatus
} from '../../core/models/task.models';
import { TaskService } from '../../core/services/task.service';

@Component({
  selector: 'app-reports-audit',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="reports-wrap">
      <div class="reports-header">
        <div>
          <h2>📊 Báo cáo Hiệu suất &amp; Kiểm toán Blockchain</h2>
          <p>Thống kê tiến độ thực hiện công việc và kiểm chứng tính toàn vẹn dữ liệu On-chain</p>
        </div>
        <div class="header-actions">
          <button class="btn-verify-all" [disabled]="verifyingAll() || tasks.length === 0" (click)="verifyAllOnChain()">
            {{ verifyingAll() ? 'Đang quét Blockchain...' : '🛡 Kiểm chứng toàn bộ Blockchain (Verify All)' }}
          </button>
          <button class="btn-export" [disabled]="tasks.length === 0" (click)="exportCsv()">
            📥 Xuất báo cáo CSV
          </button>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <span class="kpi-label">Tổng công việc</span>
          <strong class="kpi-val">{{ tasks.length }}</strong>
        </div>
        <div class="kpi-card green">
          <span class="kpi-label">Đã hoàn thành</span>
          <strong class="kpi-val">{{ completedCount }}</strong>
        </div>
        <div class="kpi-card blue">
          <span class="kpi-label">Đang thực hiện / Chờ duyệt</span>
          <strong class="kpi-val">{{ inProgressCount }}</strong>
        </div>
        <div class="kpi-card red">
          <span class="kpi-label">Quá hạn</span>
          <strong class="kpi-val">{{ overdueCount }}</strong>
        </div>
        <div class="kpi-card teal">
          <span class="kpi-label">Đã đồng bộ On-chain</span>
          <strong class="kpi-val">{{ syncedCount }} / {{ tasks.length }}</strong>
        </div>
      </div>

      @if (verifyResults().length > 0) {
        <div class="panel-card">
          <div class="panel-title">
            <span>🛡 Kết quả đối chiếu PostgreSQL ↔ Ethereum Smart Contract</span>
            <span class="summary-pill" [class.bad]="tamperedCount > 0">
              {{ tamperedCount === 0 ? '✅ 100% Toàn vẹn (' + verifyResults().length + ' bản ghi)' : '⚠️ Phát hiện ' + tamperedCount + ' bản ghi bị sửa trái phép!' }}
            </span>
          </div>
          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Mã</th>
                  <th>Kết quả kiểm chứng</th>
                  <th>Off-chain Hash (DB)</th>
                  <th>On-chain Hash (Blockchain)</th>
                </tr>
              </thead>
              <tbody>
                @for (r of verifyResults(); track r.taskId) {
                  <tr [class.row-tampered]="!r.isAuthentic">
                    <td><strong>{{ r.taskCode }}</strong></td>
                    <td>
                      <span class="badge" [class.ok]="r.isAuthentic" [class.err]="!r.isAuthentic">
                        {{ r.isAuthentic ? '✅ Toàn vẹn' : '⚠️ Bị thay đổi' }}
                      </span>
                    </td>
                    <td class="mono">{{ r.currentOffChainHash.slice(0, 18) }}...</td>
                    <td class="mono">{{ r.onChainHash ? (r.onChainHash.slice(0, 18) + '...') : '(Chưa ghi)' }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <div class="panel-card">
        <div class="panel-title">👥 Hiệu suất thực hiện theo Nhân viên</div>
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>Nhân viên / Ví</th>
                <th>Tổng được giao</th>
                <th>Hoàn thành</th>
                <th>Đang làm / Chờ duyệt</th>
                <th>Quá hạn</th>
                <th>Từ chối</th>
                <th>Tỷ lệ hoàn thành</th>
              </tr>
            </thead>
            <tbody>
              @if (employeeStats.length === 0) {
                <tr><td colspan="7" class="empty-cell">Chưa có dữ liệu giao việc cho nhân viên.</td></tr>
              } @else {
                @for (e of employeeStats; track e.wallet) {
                  <tr>
                    <td>
                      <div class="emp-name">{{ e.name }}</div>
                      <div class="mono small">{{ e.wallet }}</div>
                    </td>
                    <td><strong>{{ e.total }}</strong></td>
                    <td class="txt-green">{{ e.approved }}</td>
                    <td class="txt-blue">{{ e.active }}</td>
                    <td class="txt-red">{{ e.overdue }}</td>
                    <td class="txt-orange">{{ e.declined }}</td>
                    <td>
                      <div class="rate-bar">
                        <div class="rate-fill" [style.width.%]="e.rate"></div>
                      </div>
                      <span class="rate-text">{{ e.rate }}%</span>
                    </td>
                  </tr>
                }
              }
            </tbody>
          </table>
        </div>
      </div>

      <div class="panel-card">
        <div class="panel-title">📋 Toàn bộ danh sách công việc &amp; Giao dịch Blockchain</div>
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>Mã</th>
                <th>Tiêu đề</th>
                <th>Ưu tiên</th>
                <th>Trạng thái</th>
                <th>Hạn hoàn thành</th>
                <th>Tx Hash gần nhất</th>
              </tr>
            </thead>
            <tbody>
              @for (t of tasks; track t.id) {
                <tr class="clickable-row" (click)="selectTask.emit(t)">
                  <td><strong>{{ t.code }}</strong></td>
                  <td>{{ t.title }}</td>
                  <td><span class="prio-pill" [class]="'p-' + t.priority">{{ priorityLabel(t.priority) }}</span></td>
                  <td>{{ statusLabel(t.status) }}</td>
                  <td>{{ t.dueDate | date:'dd/MM/yyyy' }}</td>
                  <td class="mono">{{ t.lastTransactionHash ? (t.lastTransactionHash.slice(0, 16) + '...') : '—' }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .reports-wrap {
      position: relative;
      z-index: 2;
      display: flex;
      flex-direction: column;
      gap: 14px;
      max-width: 1280px;
      margin: 0 auto;
    }
    .reports-header {
      background: rgba(255, 255, 255, 0.96);
      border-radius: 12px;
      padding: 16px 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.12);
      h2 { font-size: 17px; font-weight: 700; color: #111827; margin-bottom: 3px; }
      p { font-size: 12px; color: #6b7280; }
    }
    .header-actions { display: flex; gap: 8px; flex-wrap: wrap; }
    .btn-verify-all {
      background: #0f766e;
      color: #fff;
      border: none;
      border-radius: 8px;
      padding: 8px 14px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      &:disabled { opacity: 0.6; cursor: not-allowed; }
    }
    .btn-export {
      background: #1d8f56;
      color: #fff;
      border: none;
      border-radius: 8px;
      padding: 8px 14px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      &:disabled { opacity: 0.6; cursor: not-allowed; }
    }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 12px;
    }
    .kpi-card {
      background: #fff;
      border-radius: 10px;
      padding: 14px;
      display: flex;
      flex-direction: column;
      gap: 4px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
      border-left: 4px solid #6b7280;
      &.green { border-left-color: #16a34a; .kpi-val { color: #15803d; } }
      &.blue { border-left-color: #2563eb; .kpi-val { color: #1d4ed8; } }
      &.red { border-left-color: #dc2626; .kpi-val { color: #b91c1c; } }
      &.teal { border-left-color: #0d9488; .kpi-val { color: #0f766e; } }
    }
    .kpi-label { font-size: 11px; color: #6b7280; font-weight: 600; }
    .kpi-val { font-size: 22px; font-weight: 700; color: #111827; }
    .panel-card {
      background: #fff;
      border-radius: 10px;
      padding: 14px 16px;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
    }
    .panel-title {
      font-weight: 700;
      font-size: 13px;
      color: #111827;
      margin-bottom: 10px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
    }
    .summary-pill {
      font-size: 11px;
      padding: 3px 10px;
      border-radius: 999px;
      background: #dcfce7;
      color: #15803d;
      &.bad { background: #fee2e2; color: #b91c1c; }
    }
    .table-scroll { overflow-x: auto; }
    .data-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
      th, td {
        padding: 8px 10px;
        border-bottom: 1px solid #f3f4f6;
        text-align: left;
      }
      th { background: #f9fafb; font-weight: 600; color: #4b5563; }
    }
    .clickable-row {
      cursor: pointer;
      &:hover { background: #f0fdf4; }
    }
    .row-tampered { background: #fef2f2; }
    .badge {
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 600;
      &.ok { background: #dcfce7; color: #15803d; }
      &.err { background: #fee2e2; color: #b91c1c; }
    }
    .prio-pill {
      padding: 2px 7px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 600;
      &.p-0 { background: #f3f4f6; color: #4b5563; }
      &.p-1 { background: #dbeafe; color: #1d4ed8; }
      &.p-2 { background: #ffedd5; color: #c2410c; }
      &.p-3 { background: #fee2e2; color: #dc2626; }
    }
    .mono { font-family: monospace; font-size: 11px; color: #4b5563; }
    .small { font-size: 10px; color: #9ca3af; }
    .emp-name { font-weight: 600; color: #111827; }
    .txt-green { color: #15803d; font-weight: 600; }
    .txt-blue { color: #1d4ed8; font-weight: 600; }
    .txt-red { color: #dc2626; font-weight: 600; }
    .txt-orange { color: #c2410c; font-weight: 600; }
    .rate-bar {
      width: 72px;
      height: 6px;
      background: #e5e7eb;
      border-radius: 999px;
      display: inline-block;
      margin-right: 6px;
      overflow: hidden;
      vertical-align: middle;
    }
    .rate-fill { height: 100%; background: #1d8f56; }
    .rate-text { font-size: 11px; font-weight: 600; color: #374151; }
    .empty-cell { text-align: center; color: #9ca3af; padding: 18px !important; }
    @media (max-width: 900px) {
      .kpi-grid { grid-template-columns: repeat(2, 1fr); }
    }
  `]
})
export class ReportsAuditComponent {
  private readonly taskService = inject(TaskService);

  @Input() tasks: WorkTaskResponse[] = [];
  @Input() employees: EmployeeDto[] = [];
  @Output() selectTask = new EventEmitter<WorkTaskResponse>();

  verifyingAll = signal<boolean>(false);
  verifyResults = signal<VerificationResultDto[]>([]);

  get completedCount(): number {
    return this.tasks.filter(t => t.status === WorkTaskStatus.Approved).length;
  }

  get inProgressCount(): number {
    return this.tasks.filter(
      t =>
        t.status === WorkTaskStatus.Assigned ||
        t.status === WorkTaskStatus.InProgress ||
        t.status === WorkTaskStatus.Submitted
    ).length;
  }

  get overdueCount(): number {
    const now = Date.now();
    return this.tasks.filter(
      t =>
        t.status !== WorkTaskStatus.Approved &&
        t.status !== WorkTaskStatus.Cancelled &&
        new Date(t.dueDate).getTime() < now
    ).length;
  }

  get syncedCount(): number {
    return this.tasks.filter(t => t.isSyncedOnChain).length;
  }

  get tamperedCount(): number {
    return this.verifyResults().filter(r => !r.isAuthentic).length;
  }

  get employeeStats() {
    const map = new Map<string, { wallet: string; name: string; total: number; approved: number; active: number; overdue: number; declined: number; rate: number }>();
    const empByWallet = new Map(this.employees.map(e => [e.walletAddress.toLowerCase(), e.fullName]));
    const now = Date.now();

    for (const t of this.tasks) {
      if (!t.assigneeWallet) continue;
      const w = t.assigneeWallet.toLowerCase();
      if (!map.has(w)) {
        map.set(w, {
          wallet: w,
          name: empByWallet.get(w) || `${w.slice(0, 6)}...${w.slice(-4)}`,
          total: 0,
          approved: 0,
          active: 0,
          overdue: 0,
          declined: 0,
          rate: 0
        });
      }
      const stat = map.get(w)!;
      stat.total++;
      if (t.status === WorkTaskStatus.Approved) stat.approved++;
      else if (t.status === WorkTaskStatus.Declined) stat.declined++;
      else if (t.status !== WorkTaskStatus.Cancelled) {
        stat.active++;
        if (new Date(t.dueDate).getTime() < now) stat.overdue++;
      }
    }

    return Array.from(map.values()).map(s => ({
      ...s,
      rate: s.total > 0 ? Math.round((s.approved / s.total) * 100) : 0
    }));
  }

  async verifyAllOnChain(): Promise<void> {
    this.verifyingAll.set(true);
    const results: VerificationResultDto[] = [];
    for (const t of this.tasks) {
      try {
        const res = await firstValueFrom(this.taskService.verifyIntegrity(t.id));
        results.push(res);
      } catch {
        results.push({
          taskId: t.id,
          taskCode: t.code,
          isAuthentic: false,
          currentOffChainHash: t.dataHash,
          storedOffChainHash: t.dataHash,
          onChainHash: '',
          offChainStatus: t.status,
          onChainStatus: t.status,
          verificationMessage: 'Lỗi kết nối Blockchain khi kiểm chứng.'
        });
      }
    }
    this.verifyResults.set(results);
    this.verifyingAll.set(false);
  }

  exportCsv(): void {
    const header = ['Ma', 'TieuDe', 'UuTien', 'TrangThai', 'NguoiGiao', 'NguoiNhan', 'HanHoanThanh', 'DataHash', 'TxHash'];
    const rows = this.tasks.map(t => [
      t.code,
      `"${(t.title || '').replace(/"/g, '""')}"`,
      this.priorityLabel(t.priority),
      this.statusLabel(t.status),
      t.creatorWallet,
      t.assigneeWallet || '',
      new Date(t.dueDate).toLocaleString('vi-VN'),
      t.dataHash,
      t.lastTransactionHash || ''
    ]);
    const csv = '\uFEFF' + [header.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `BaoCao_CongViec_Blockchain_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  priorityLabel(p: TaskPriority): string {
    switch (p) {
      case TaskPriority.Low: return 'Thấp';
      case TaskPriority.Medium: return 'Trung bình';
      case TaskPriority.High: return 'Cao';
      case TaskPriority.Urgent: return 'Khẩn cấp';
      default: return 'Trung bình';
    }
  }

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
