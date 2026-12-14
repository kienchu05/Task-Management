import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { EmployeeDto, TaskPriority, VerificationResultDto, WorkTaskResponse, WorkTaskStatus } from '../../core/models/task.models';
import { TaskService } from '../../core/services/task.service';

@Component({
  selector: 'app-task-detail-drawer',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    @if (task) {
      <div class="drawer-backdrop" (click)="close.emit()">
        <div class="drawer-panel" (click)="$event.stopPropagation()">
          <div class="drawer-header">
            <div>
              <span class="task-code-pill">{{ task.code }}</span>
              <span class="status-badge" [class]="'st-' + task.status">{{ statusLabel(task.status) }}</span>
              <span class="prio-badge" [class]="'p-' + task.priority">{{ priorityLabel(task.priority) }}</span>
              @if (task.isSyncedOnChain) {
                <span class="chain-badge">⛓ On-chain</span>
              }
            </div>
            <div class="drawer-header-actions">
              <button class="btn-pin" [class.pinned]="isPinned" (click)="togglePin.emit(task.id)" title="Ghim lên Tổng quan">
                {{ isPinned ? '📌 Đã ghim' : '📌 Ghim' }}
              </button>
              <button class="btn-icon" (click)="close.emit()">✕</button>
            </div>
          </div>

          <div class="drawer-content">
            <h2 class="task-title">{{ task.title }}</h2>
            <p class="task-desc">{{ task.description || 'Không có mô tả chi tiết.' }}</p>

            <div class="meta-grid">
              <div class="meta-item">
                <span class="meta-label">Người giao (Creator)</span>
                <span class="meta-val mono">{{ task.creatorWallet }}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">Người thực hiện (Assignee)</span>
                <span class="meta-val mono">{{ task.assigneeWallet || 'Chưa giao' }}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">Hạn hoàn thành</span>
                <span class="meta-val">{{ task.dueDate | date:'dd/MM/yyyy HH:mm' }}</span>
              </div>
              @if (task.resultProofUrl) {
                <div class="meta-item">
                  <span class="meta-label">Bằng chứng / IPFS CID</span>
                  <a class="meta-link" [href]="task.resultProofUrl" target="_blank">{{ task.resultProofUrl }}</a>
                </div>
              }
              @if (task.rejectReason) {
                <div class="meta-item reject-box">
                  <span class="meta-label">Lý do từ chối</span>
                  <span class="meta-val">{{ task.rejectReason }}</span>
                </div>
              }
            </div>

            <!-- Khu vực các nút thao tác công việc -->
            @if (actionError) {
              <div class="error-banner">{{ actionError }}</div>
            }

            <div class="actions-section">
              <h4>Thao tác công việc</h4>
              <div class="action-buttons">
                @if (isCreator && task.status !== Status.Approved && task.status !== Status.Cancelled) {
                  <button class="btn-outline" (click)="editTask.emit(task)">✎ Sửa thông tin</button>
                }
                @if (isCreator) {
                  <button class="btn-outline" (click)="duplicateTask.emit(task)">❐ Nhân bản</button>
                }
                @if (isCreator && (task.status === Status.Created || task.status === Status.Declined)) {
                  <button class="btn-blue" (click)="activeForm = activeForm === 'assign' ? null : 'assign'">
                    {{ task.status === Status.Declined ? '👤 Giao lại cho người khác' : '👤 Giao việc' }}
                  </button>
                }
                @if (isCreator && (task.status === Status.Assigned || task.status === Status.InProgress || task.status === Status.Rejected)) {
                  <button class="btn-outline" (click)="activeForm = activeForm === 'handover' ? null : 'handover'">⇄ Bàn giao</button>
                }
                @if (isAssignee && task.status === Status.Assigned) {
                  <button class="btn-green" [disabled]="busy" (click)="accept.emit(task.id)">✓ Xác nhận nhận việc</button>
                  <button class="btn-orange" (click)="activeForm = activeForm === 'decline' ? null : 'decline'">✕ Từ chối nhận việc</button>
                }
                @if (isAssignee && (task.status === Status.InProgress || task.status === Status.Rejected)) {
                  <button class="btn-green" (click)="activeForm = activeForm === 'submit' ? null : 'submit'">📤 Nộp kết quả</button>
                }
                @if (isCreator && task.status === Status.Submitted) {
                  <button class="btn-green" [disabled]="busy" (click)="approve.emit(task.id)">✓ Nghiệm thu</button>
                  <button class="btn-orange" (click)="activeForm = activeForm === 'reject' ? null : 'reject'">✕ Từ chối kết quả</button>
                }
                @if (isCreator && task.status !== Status.Approved && task.status !== Status.Cancelled) {
                  <button class="btn-danger" [disabled]="busy" (click)="cancel.emit(task.id)">⊘ Hủy việc</button>
                }
              </div>

              @if (activeForm === 'assign') {
                <div class="inline-form">
                  @if (employees.length > 0) {
                    <select [(ngModel)]="assigneeInput">
                      <option value="">-- Chọn nhân viên để giao việc --</option>
                      @for (emp of employees; track emp.id) {
                        <option [value]="emp.walletAddress">{{ emp.fullName }} ({{ emp.username }})</option>
                      }
                    </select>
                  } @else {
                    <input [(ngModel)]="assigneeInput" placeholder="Nhập địa chỉ ví nhân viên (0x...)" />
                  }
                  <button class="btn-blue" [disabled]="busy || !assigneeInput.trim()" (click)="onAssign()">Xác nhận giao</button>
                </div>
              }

              @if (activeForm === 'decline') {
                <div class="inline-form">
                  <input [(ngModel)]="declineReasonInput" placeholder="Nhập lý do cụ thể từ chối nhận việc..." />
                  <button class="btn-orange" [disabled]="busy || !declineReasonInput.trim()" (click)="onDecline()">Gửi từ chối</button>
                </div>
              }

              @if (activeForm === 'handover') {
                <div class="inline-form-col">
                  @if (employees.length > 0) {
                    <select [(ngModel)]="handoverWalletInput">
                      <option value="">-- Chọn nhân viên nhận bàn giao --</option>
                      @for (emp of employees; track emp.id) {
                        <option [value]="emp.walletAddress">{{ emp.fullName }} ({{ emp.username }})</option>
                      }
                    </select>
                  } @else {
                    <input [(ngModel)]="handoverWalletInput" placeholder="Địa chỉ ví nhân viên mới (0x...)" />
                  }
                  <div class="inline-form">
                    <input [(ngModel)]="handoverReasonInput" placeholder="Nhập lý do bàn giao công việc..." />
                    <button class="btn-blue" [disabled]="busy || !handoverWalletInput.trim() || !handoverReasonInput.trim()" (click)="onHandover()">Xác nhận bàn giao</button>
                  </div>
                </div>
              }

              @if (activeForm === 'submit') {
                <div class="inline-form-col">
                  <div class="upload-row">
                    <label class="btn-upload">
                      📎 {{ uploadingProof ? 'Đang tải tệp & băm CID...' : 'Chọn tệp minh chứng (PDF/Word/Ảnh)' }}
                      <input type="file" hidden (change)="onFileSelected($event)" [disabled]="uploadingProof" />
                    </label>
                    @if (uploadedCid) {
                      <span class="cid-pill" title="IPFS CID tự động tạo">CID: {{ uploadedCid.slice(0, 14) }}...</span>
                    }
                  </div>
                  <div class="inline-form">
                    <input [(ngModel)]="proofInput" placeholder="Hoặc dán link kết quả / IPFS CID (ipfs://...)" />
                    <button class="btn-green" [disabled]="busy || !proofInput.trim()" (click)="onSubmitWork()">Gửi nghiệm thu</button>
                  </div>
                </div>
              }

              @if (activeForm === 'reject') {
                <div class="inline-form">
                  <input [(ngModel)]="rejectReasonInput" placeholder="Nhập lý do từ chối..." />
                  <button class="btn-orange" [disabled]="busy || !rejectReasonInput.trim()" (click)="onReject()">Xác nhận từ chối</button>
                </div>
              }
            </div>

            <!-- Danh sách đầu việc con (Checklist) -->
            <div class="subtasks-section">
              <div class="subtasks-header">
                <h4>☑ Đầu việc con ({{ completedSubtasks }}/{{ subtasks.length }} · {{ subtaskPercent }}%)</h4>
              </div>
              <div class="progress-track">
                <div class="progress-fill" [style.width.%]="subtaskPercent"></div>
              </div>
              <div class="inline-form">
                <input [(ngModel)]="subtaskInput" placeholder="Thêm đầu việc con..." (keyup.enter)="onAddSubtask()" />
                <button type="button" class="btn-outline" [disabled]="!subtaskInput.trim()" (click)="onAddSubtask()">+ Thêm</button>
              </div>
              @if (subtasks.length > 0) {
                <div class="subtask-list">
                  @for (st of subtasks; track st.id) {
                    <div class="subtask-item">
                      <label>
                        <input type="checkbox" [checked]="st.done" (change)="onToggleSubtask(st.id)" />
                        <span [class.done]="st.done">{{ st.title }}</span>
                      </label>
                      <button type="button" class="btn-del-st" (click)="onDeleteSubtask(st.id)">✕</button>
                    </div>
                  }
                </div>
              }
            </div>

            <!-- Khu vực kiểm chứng tính toàn vẹn trên Blockchain -->
            <div class="verify-section">
              <div class="verify-header">
                <h4>Kiểm chứng toàn vẹn Blockchain</h4>
                <button class="btn-verify" [disabled]="verifying" (click)="verify.emit(task.id)">
                  {{ verifying ? 'Đang đối chiếu...' : '🛡 Verify Integrity' }}
                </button>
              </div>
              @if (verification) {
                <div class="verify-result" [class.authentic]="verification.isAuthentic" [class.tampered]="!verification.isAuthentic">
                  <div class="verify-title">
                    {{ verification.isAuthentic ? '✅ DỮ LIỆU TOÀN VẸN 100%' : '⚠️ CẢNH BÁO: DỮ LIỆU KHÔNG KHỚP!' }}
                  </div>
                  <p>{{ verification.verificationMessage }}</p>
                  <div class="hash-row"><span>Off-chain Hash:</span> <code>{{ verification.currentOffChainHash }}</code></div>
                  <div class="hash-row"><span>On-chain Hash:</span> <code>{{ verification.onChainHash || '(Trống)' }}</code></div>
                </div>
              }
            </div>

            <!-- Các tab: Lịch sử Audit On-chain & Bình luận trao đổi -->
            <div class="audit-section">
              <div class="drawer-tabs">
                <button type="button" [class.active]="activeTab === 'audit'" (click)="activeTab = 'audit'">
                  ⛓ Lịch sử Audit ({{ task.auditLogs.length }})
                </button>
                <button type="button" [class.active]="activeTab === 'comments'" (click)="activeTab = 'comments'">
                  💬 Bình luận ({{ comments.length }})
                </button>
              </div>

              @if (activeTab === 'audit') {
                @if (!task.auditLogs || task.auditLogs.length === 0) {
                  <p class="empty-text">Chưa có bản ghi Audit.</p>
                } @else {
                  <div class="audit-list">
                    @for (log of task.auditLogs; track log.id) {
                      <div class="audit-item">
                        <div class="audit-top">
                          <span class="status-badge" [class]="'st-' + log.status">{{ statusLabel(log.status) }}</span>
                          <span class="block-tag">Block #{{ log.blockNumber }}</span>
                          <span class="audit-time">{{ log.createdAt | date:'dd/MM/yyyy HH:mm' }}</span>
                        </div>
                        <div class="audit-line">Tx: <code>{{ log.transactionHash }}</code></div>
                        <div class="audit-line">Actor: <code>{{ log.actorWallet }}</code></div>
                      </div>
                    }
                  </div>
                }
              } @else {
                <div class="comment-composer">
                  <input
                    [(ngModel)]="commentInput"
                    placeholder="Viết bình luận trao đổi về công việc..."
                    (keyup.enter)="onAddComment()"
                  />
                  <button type="button" class="btn-green" [disabled]="!commentInput.trim()" (click)="onAddComment()">Gửi</button>
                </div>
                @if (comments.length === 0) {
                  <p class="empty-text">Chưa có bình luận nào. Hãy bắt đầu trao đổi!</p>
                } @else {
                  <div class="comment-list">
                    @for (c of comments; track c.id) {
                      <div class="comment-item">
                        <div class="comment-top">
                          <strong>{{ c.author }}</strong>
                          <span class="audit-time">{{ c.createdAt | date:'dd/MM/yyyy HH:mm' }}</span>
                        </div>
                        <div class="comment-text">{{ c.content }}</div>
                      </div>
                    }
                  </div>
                }
              }
            </div>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .drawer-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(17, 24, 39, 0.45);
      display: flex;
      justify-content: flex-end;
      z-index: 950;
    }
    .drawer-panel {
      width: 540px;
      max-width: 96vw;
      height: 100%;
      background: #fff;
      display: flex;
      flex-direction: column;
      box-shadow: -8px 0 30px rgba(0, 0, 0, 0.18);
    }
    .drawer-header {
      padding: 14px 18px;
      border-bottom: 1px solid #e5e7eb;
      display: flex;
      justify-content: space-between;
      align-items: center;
      > div { display: flex; align-items: center; gap: 8px; }
    }
    .task-code-pill {
      background: #f3f4f6;
      color: #374151;
      font-weight: 700;
      padding: 3px 8px;
      border-radius: 5px;
      font-size: 12px;
    }
    .chain-badge {
      background: #ecfdf5;
      color: #047857;
      padding: 3px 8px;
      border-radius: 5px;
      font-size: 11px;
      font-weight: 600;
    }
    .status-badge {
      padding: 3px 8px;
      border-radius: 5px;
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
    .prio-badge {
      padding: 3px 8px;
      border-radius: 5px;
      font-size: 11px;
      font-weight: 600;
      &.p-0 { background: #f3f4f6; color: #4b5563; }
      &.p-1 { background: #dbeafe; color: #1d4ed8; }
      &.p-2 { background: #ffedd5; color: #c2410c; }
      &.p-3 { background: #fee2e2; color: #dc2626; }
    }
    .inline-form-col {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-top: 10px;
      select, input {
        padding: 7px 10px;
        border: 1px solid #d1d5db;
        border-radius: 6px;
        font-size: 12px;
        background: #fff;
      }
      .inline-form { margin-top: 0; }
    }
    .upload-row {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .btn-upload {
      display: inline-block;
      padding: 6px 10px;
      border: 1px dashed #1d8f56;
      background: #f0fdf4;
      color: #15803d;
      border-radius: 6px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .cid-pill {
      background: #ecfdf5;
      color: #047857;
      padding: 3px 8px;
      border-radius: 5px;
      font-family: monospace;
      font-size: 11px;
    }
    .subtasks-section {
      border-top: 1px solid #e5e7eb;
      padding-top: 12px;
      h4 { font-size: 13px; font-weight: 600; margin-bottom: 6px; color: #111827; }
    }
    .progress-track {
      width: 100%;
      height: 6px;
      background: #e5e7eb;
      border-radius: 999px;
      overflow: hidden;
      margin-bottom: 8px;
    }
    .progress-fill {
      height: 100%;
      background: #1d8f56;
      transition: width 0.2s ease;
    }
    .subtask-list {
      display: flex;
      flex-direction: column;
      gap: 5px;
      margin-top: 8px;
    }
    .subtask-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 5px 8px;
      background: #f9fafb;
      border-radius: 6px;
      font-size: 12px;
      label { display: flex; align-items: center; gap: 7px; cursor: pointer; flex: 1; }
      input[type='checkbox'] { accent-color: #1d8f56; }
      span.done { text-decoration: line-through; color: #9ca3af; }
      .btn-del-st { border: none; background: transparent; color: #9ca3af; cursor: pointer; font-size: 11px; &:hover { color: #dc2626; } }
    }
    .btn-icon {
      border: none;
      background: transparent;
      font-size: 18px;
      color: #6b7280;
      cursor: pointer;
    }
    .drawer-header-actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .btn-pin {
      border: 1px solid #d1d5db;
      background: #fff;
      color: #374151;
      border-radius: 6px;
      padding: 4px 9px;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
      &.pinned { background: #fef3c7; border-color: #f59e0b; color: #b45309; }
    }
    .drawer-tabs {
      display: flex;
      gap: 8px;
      margin-bottom: 10px;
      button {
        padding: 6px 12px;
        border: 1px solid #e5e7eb;
        background: #f9fafb;
        border-radius: 6px;
        font-size: 12px;
        font-weight: 600;
        color: #4b5563;
        cursor: pointer;
        &.active { background: #e8f5ee; border-color: #1d8f56; color: #1d8f56; }
      }
    }
    .comment-composer {
      display: flex;
      gap: 8px;
      margin-bottom: 10px;
      input {
        flex: 1;
        padding: 7px 10px;
        border: 1px solid #d1d5db;
        border-radius: 6px;
        font-size: 12px;
        outline: none;
        &:focus { border-color: #1d8f56; }
      }
      button {
        padding: 7px 14px;
        border: none;
        border-radius: 6px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
      }
    }
    .comment-list { display: flex; flex-direction: column; gap: 8px; }
    .comment-item {
      background: #f9fafb;
      border: 1px solid #e5e7eb;
      border-radius: 8px;
      padding: 8px 10px;
      font-size: 12px;
    }
    .comment-top {
      display: flex;
      justify-content: space-between;
      margin-bottom: 4px;
      strong { color: #111827; font-size: 12px; }
    }
    .comment-text { color: #374151; line-height: 1.45; }
    .drawer-content {
      padding: 18px;
      overflow-y: auto;
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .task-title { font-size: 17px; font-weight: 700; color: #111827; }
    .task-desc { color: #4b5563; line-height: 1.5; }
    .meta-grid {
      display: flex;
      flex-direction: column;
      gap: 8px;
      background: #f9fafb;
      padding: 12px;
      border-radius: 8px;
      border: 1px solid #e5e7eb;
    }
    .meta-item {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .meta-label { font-size: 11px; color: #6b7280; font-weight: 600; }
    .meta-val { font-size: 12px; color: #111827; word-break: break-all; }
    .mono { font-family: monospace; }
    .meta-link { color: #1d8f56; font-size: 12px; word-break: break-all; }
    .reject-box { background: #fff7ed; padding: 8px; border-radius: 6px; border: 1px solid #fed7aa; }
    .error-banner { background: #fef2f2; color: #b91c1c; padding: 8px 10px; border-radius: 6px; font-size: 12px; border: 1px solid #fecaca; }
    .actions-section, .verify-section, .audit-section {
      border-top: 1px solid #e5e7eb;
      padding-top: 12px;
      h4 { font-size: 13px; font-weight: 600; margin-bottom: 10px; color: #111827; }
    }
    .action-buttons {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      button {
        padding: 6px 12px;
        border-radius: 6px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        border: none;
        &:disabled { opacity: 0.6; cursor: not-allowed; }
      }
    }
    .btn-outline { background: #fff; border: 1px solid #d1d5db !important; color: #374151; }
    .btn-blue { background: #2563eb; color: #fff; }
    .btn-green { background: #1d8f56; color: #fff; }
    .btn-orange { background: #ea580c; color: #fff; }
    .btn-danger { background: #dc2626; color: #fff; }
    .inline-form {
      display: flex;
      gap: 8px;
      margin-top: 10px;
      input, select {
        flex: 1;
        padding: 7px 10px;
        border: 1px solid #d1d5db;
        border-radius: 6px;
        font-size: 12px;
        background: #fff;
      }
      button {
        padding: 7px 12px;
        border: none;
        border-radius: 6px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
      }
    }
    .verify-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 10px;
      h4 { margin: 0; }
    }
    .btn-verify {
      background: #0f766e;
      color: #fff;
      border: none;
      padding: 6px 12px;
      border-radius: 6px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .verify-result {
      padding: 10px 12px;
      border-radius: 8px;
      font-size: 12px;
      &.authentic { background: #ecfdf5; border: 1px solid #6ee7b7; color: #065f46; }
      &.tampered { background: #fef2f2; border: 1px solid #fca5a5; color: #991b1b; }
      .verify-title { font-weight: 700; margin-bottom: 4px; }
      .hash-row { margin-top: 4px; word-break: break-all; code { font-size: 11px; } }
    }
    .audit-list { display: flex; flex-direction: column; gap: 8px; }
    .audit-item {
      background: #f9fafb;
      border: 1px solid #e5e7eb;
      border-radius: 8px;
      padding: 8px 10px;
      font-size: 11px;
    }
    .audit-top {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 4px;
    }
    .block-tag { font-weight: 600; color: #1d8f56; }
    .audit-time { margin-left: auto; color: #6b7280; }
    .audit-line { color: #4b5563; word-break: break-all; margin-top: 2px; }
    .empty-text { color: #9ca3af; font-size: 12px; }
  `]
})
export class TaskDetailDrawerComponent {
  private readonly taskService = inject(TaskService);
  readonly Status = WorkTaskStatus;

  @Input() task: WorkTaskResponse | null = null;
  @Input() currentWallet: string | null = null;
  @Input() currentAuthorName = 'Người dùng';
  @Input() isPinned = false;
  @Input() employees: EmployeeDto[] = [];
  @Input() busy = false;
  @Input() verifying = false;
  @Input() actionError: string | null = null;
  @Input() verification: VerificationResultDto | null = null;

  @Output() close = new EventEmitter<void>();
  @Output() editTask = new EventEmitter<WorkTaskResponse>();
  @Output() duplicateTask = new EventEmitter<WorkTaskResponse>();
  @Output() togglePin = new EventEmitter<string>();
  @Output() assign = new EventEmitter<{ id: string; wallet: string }>();
  @Output() handover = new EventEmitter<{ id: string; wallet: string; reason: string }>();
  @Output() accept = new EventEmitter<string>();
  @Output() decline = new EventEmitter<{ id: string; reason: string }>();
  @Output() submitWork = new EventEmitter<{ id: string; proofUrl: string }>();
  @Output() approve = new EventEmitter<string>();
  @Output() reject = new EventEmitter<{ id: string; reason: string }>();
  @Output() cancel = new EventEmitter<string>();
  @Output() verify = new EventEmitter<string>();

  activeTab: 'audit' | 'comments' = 'audit';
  activeForm: 'assign' | 'handover' | 'decline' | 'submit' | 'reject' | null = null;
  assigneeInput = '';
  handoverWalletInput = '';
  handoverReasonInput = '';
  declineReasonInput = '';
  proofInput = '';
  rejectReasonInput = '';
  commentInput = '';
  subtaskInput = '';
  uploadingProof = false;
  uploadedCid: string | null = null;

  get subtasks(): Array<{ id: string; title: string; done: boolean }> {
    if (!this.task) return [];
    try {
      return JSON.parse(localStorage.getItem(`tm_subtasks_${this.task.id}`) || '[]');
    } catch {
      return [];
    }
  }

  get completedSubtasks(): number {
    return this.subtasks.filter(s => s.done).length;
  }

  get subtaskPercent(): number {
    const list = this.subtasks;
    if (list.length === 0) return this.task?.status === WorkTaskStatus.Approved ? 100 : 0;
    return Math.round((this.completedSubtasks / list.length) * 100);
  }

  onAddSubtask(): void {
    if (!this.task || !this.subtaskInput.trim()) return;
    const list = this.subtasks;
    list.push({ id: String(Date.now()), title: this.subtaskInput.trim(), done: false });
    localStorage.setItem(`tm_subtasks_${this.task.id}`, JSON.stringify(list));
    this.subtaskInput = '';
  }

  onToggleSubtask(id: string): void {
    if (!this.task) return;
    const list = this.subtasks.map(s => (s.id === id ? { ...s, done: !s.done } : s));
    localStorage.setItem(`tm_subtasks_${this.task.id}`, JSON.stringify(list));
  }

  onDeleteSubtask(id: string): void {
    if (!this.task) return;
    const list = this.subtasks.filter(s => s.id !== id);
    localStorage.setItem(`tm_subtasks_${this.task.id}`, JSON.stringify(list));
  }

  onHandover(): void {
    if (!this.task || !this.handoverWalletInput.trim() || !this.handoverReasonInput.trim()) return;
    this.handover.emit({
      id: this.task.id,
      wallet: this.handoverWalletInput.trim(),
      reason: this.handoverReasonInput.trim()
    });
    this.handoverWalletInput = '';
    this.handoverReasonInput = '';
    this.activeForm = null;
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.uploadingProof = true;
    this.taskService.uploadProof(file).subscribe({
      next: res => {
        this.proofInput = res.proofUrl;
        this.uploadedCid = res.ipfsCid;
        this.uploadingProof = false;
      },
      error: () => {
        this.uploadingProof = false;
      }
    });
  }

  priorityLabel(p: TaskPriority): string {
    switch (p) {
      case TaskPriority.Low: return '🟢 Thấp';
      case TaskPriority.Medium: return '🔵 Trung bình';
      case TaskPriority.High: return '🟠 Cao';
      case TaskPriority.Urgent: return '🔴 Khẩn cấp';
      default: return '🔵 Trung bình';
    }
  }

  get comments(): Array<{ id: string; author: string; content: string; createdAt: string }> {
    if (!this.task) return [];
    try {
      return JSON.parse(localStorage.getItem(`tm_comments_${this.task.id}`) || '[]');
    } catch {
      return [];
    }
  }

  onAddComment(): void {
    if (!this.task || !this.commentInput.trim()) return;
    const list = this.comments;
    list.unshift({
      id: String(Date.now()),
      author: this.currentAuthorName,
      content: this.commentInput.trim(),
      createdAt: new Date().toISOString()
    });
    localStorage.setItem(`tm_comments_${this.task.id}`, JSON.stringify(list));
    this.commentInput = '';
  }

  get isCreator(): boolean {
    if (!this.task || !this.currentWallet) return false;
    return this.task.creatorWallet.toLowerCase() === this.currentWallet.toLowerCase();
  }

  get isAssignee(): boolean {
    if (!this.task?.assigneeWallet || !this.currentWallet) return false;
    return this.task.assigneeWallet.toLowerCase() === this.currentWallet.toLowerCase();
  }

  onAssign(): void {
    if (!this.task || !this.assigneeInput.trim()) return;
    this.assign.emit({ id: this.task.id, wallet: this.assigneeInput.trim() });
    this.assigneeInput = '';
    this.activeForm = null;
  }

  onDecline(): void {
    if (!this.task || !this.declineReasonInput.trim()) return;
    this.decline.emit({ id: this.task.id, reason: this.declineReasonInput.trim() });
    this.declineReasonInput = '';
    this.activeForm = null;
  }

  onSubmitWork(): void {
    if (!this.task || !this.proofInput.trim()) return;
    this.submitWork.emit({ id: this.task.id, proofUrl: this.proofInput.trim() });
    this.proofInput = '';
    this.activeForm = null;
  }

  onReject(): void {
    if (!this.task || !this.rejectReasonInput.trim()) return;
    this.reject.emit({ id: this.task.id, reason: this.rejectReasonInput.trim() });
    this.rejectReasonInput = '';
    this.activeForm = null;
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
