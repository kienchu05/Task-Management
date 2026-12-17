import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from './core/services/auth.service';
import { TaskService } from './core/services/task.service';
import {
  EmployeeDto,
  TaskPriority,
  VerificationResultDto,
  WorkTaskResponse,
  WorkTaskStatus
} from './core/models/task.models';
import { DonutCardComponent, DonutSegment } from './shared/donut-card/donut-card.component';
import { TaskFormModalComponent } from './shared/task-form-modal/task-form-modal.component';
import { TaskDetailDrawerComponent } from './shared/task-detail-drawer/task-detail-drawer.component';
import { LoginScreenComponent } from './shared/login-screen/login-screen.component';
import { AddPinnedTaskModalComponent } from './shared/add-pinned-task-modal/add-pinned-task-modal.component';
import {
  DashboardCustomizePopoverComponent,
  DashboardPreferences,
  WALLPAPER_OPTIONS
} from './shared/dashboard-customize-popover/dashboard-customize-popover.component';
import { DashboardDetailModalComponent } from './shared/dashboard-detail-modal/dashboard-detail-modal.component';
import { ReportsAuditComponent } from './shared/reports-audit/reports-audit.component';
import { CreateUserModalComponent } from './shared/create-user-modal/create-user-modal.component';

const DEFAULT_PREFS: DashboardPreferences = {
  bgId: 'mountain',
  showPinned: true,
  showTodayStats: true,
  showEisenhower: true,
  showDonuts: true,
  showTodoList: true
};

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DonutCardComponent,
    TaskFormModalComponent,
    TaskDetailDrawerComponent,
    LoginScreenComponent,
    AddPinnedTaskModalComponent,
    DashboardCustomizePopoverComponent,
    DashboardDetailModalComponent,
    ReportsAuditComponent,
    CreateUserModalComponent
  ],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent implements OnInit, OnDestroy {
  readonly auth = inject(AuthService);
  private readonly taskService = inject(TaskService);
  readonly Status = WorkTaskStatus;

  // Điều hướng & Tìm kiếm
  activeNav = signal<'overview' | 'my-tasks' | 'assigned-by-me' | 'reports'>('overview');
  searchQuery = signal<string>('');
  sidebarSearch = signal<string>('');
  filterFromDate = signal<string>('');   // Lọc từ ngày (YYYY-MM-DD)
  filterToDate = signal<string>('');     // Lọc đến ngày (YYYY-MM-DD)
  filterEmployee = signal<string>('');   // Lọc theo ví nhân viên ('unassigned' hoặc wallet)
  personalExpanded = signal<boolean>(true);
  companyExpanded = signal<boolean>(true);

  // Đồng hồ thời gian thực
  currentTime = signal<string>(this.formatTime(new Date()));
  private clockTimer?: ReturnType<typeof setInterval>;

  // Danh sách công việc & nhân viên
  tasks = signal<WorkTaskResponse[]>([]);
  employees = signal<EmployeeDto[]>([]);
  loadingTasks = signal<boolean>(false);
  apiError = signal<string | null>(null);

  // Trạng thái Modal & Drawer chi tiết
  formModalOpen = signal<boolean>(false);
  editingTask = signal<WorkTaskResponse | null>(null);
  duplicateFrom = signal<WorkTaskResponse | null>(null);
  savingForm = signal<boolean>(false);
  formError = signal<string | null>(null);

  // Tính năng mở rộng: Ghim công việc, Tùy chỉnh Dashboard, Modal chi tiết thống kê
  pinnedIds = signal<string[]>(this.loadStoredJson<string[]>('tm_pinned_tasks', []));
  pinModalOpen = signal<boolean>(false);
  customizeOpen = signal<boolean>(false);
  prefs = signal<DashboardPreferences>(this.loadStoredJson<DashboardPreferences>('tm_dashboard_prefs', DEFAULT_PREFS));
  detailModalOpen = signal<boolean>(false);
  detailModalTitle = signal<string>('');
  detailModalTasks = signal<WorkTaskResponse[]>([]);

  // Modal tạo tài khoản cho Admin
  createUserModalOpen = signal<boolean>(false);
  creatingUser = signal<boolean>(false);
  createUserError = signal<string | null>(null);
  createUserSuccess = signal<string | null>(null);

  pinnedTasks = computed(() => {
    const ids = new Set(this.pinnedIds());
    return this.tasks().filter(t => ids.has(t.id));
  });

  canvasBgImage = computed(() => {
    const wp = WALLPAPER_OPTIONS.find(w => w.id === this.prefs().bgId) || WALLPAPER_OPTIONS[0];
    return wp.url ? `url('${wp.url}')` : wp.thumb;
  });

  selectedTask = signal<WorkTaskResponse | null>(null);
  drawerBusy = signal<boolean>(false);
  drawerError = signal<string | null>(null);
  verifying = signal<boolean>(false);
  verificationResult = signal<VerificationResultDto | null>(null);

  // Danh sách công việc đã lọc theo menu, từ khóa, ngày, tháng và nhân viên
  filteredTasks = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const nav = this.activeNav();
    const wallet = this.auth.wallet()?.toLowerCase();
    const fFrom = this.filterFromDate();
    const fTo = this.filterToDate();
    const fEmp = this.filterEmployee().toLowerCase();
    let list = this.tasks();

    if (nav === 'my-tasks' && wallet) {
      list = list.filter(t => t.assigneeWallet?.toLowerCase() === wallet);
    } else if (nav === 'assigned-by-me' && wallet) {
      list = list.filter(t => t.creatorWallet.toLowerCase() === wallet);
    }

    if (fEmp === 'unassigned') {
      list = list.filter(t => !t.assigneeWallet);
    } else if (fEmp) {
      list = list.filter(t => t.assigneeWallet?.toLowerCase() === fEmp);
    }

    if (fFrom) {
      list = list.filter(t => this.toLocalDateKey(t.dueDate) >= fFrom);
    }
    if (fTo) {
      list = list.filter(t => this.toLocalDateKey(t.dueDate) <= fTo);
    }

    if (q) {
      list = list.filter(
        t =>
          t.title.toLowerCase().includes(q) ||
          t.code.toLowerCase().includes(q) ||
          (t.description || '').toLowerCase().includes(q)
      );
    }
    return list;
  });

  hasActiveFilter = computed(() => !!(this.filterFromDate() || this.filterToDate() || this.filterEmployee()));

  // Số liệu thống kê công việc hôm nay
  metrics = computed(() => {
    const now = Date.now();
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);
    const soonThreshold = now + 3 * 86400000;

    let overdue = 0;
    let dueToday = 0;
    let dueSoon = 0;
    let pendingApproval = 0;
    let needAssign = 0;

    for (const t of this.tasks()) {
      if (t.status === WorkTaskStatus.Approved || t.status === WorkTaskStatus.Cancelled) continue;
      const due = new Date(t.dueDate).getTime();
      if (due < now) overdue++;
      else if (due <= endOfToday.getTime()) dueToday++;
      else if (due <= soonThreshold) dueSoon++;

      if (t.status === WorkTaskStatus.Submitted) pendingApproval++;
      if (t.status === WorkTaskStatus.Created) needAssign++;
    }

    return { overdue, dueToday, dueSoon, pendingApproval, needAssign };
  });

  // Phân loại theo Ma trận Eisenhower (kết hợp Mức độ ưu tiên + Hạn hoàn thành)
  eisenhower = computed(() => {
    const now = Date.now();
    const soonThreshold = now + 3 * 86400000;
    let doNow = 0;
    let schedule = 0;
    let delegate = 0;
    let eliminate = 0;

    for (const t of this.tasks()) {
      if (t.status === WorkTaskStatus.Approved || t.status === WorkTaskStatus.Cancelled) {
        if (t.status === WorkTaskStatus.Approved) eliminate++;
        continue;
      }
      const isImportant = t.priority === TaskPriority.Urgent || t.priority === TaskPriority.High;
      const isUrgentTime = new Date(t.dueDate).getTime() <= soonThreshold;
      if (isImportant && isUrgentTime) doNow++;
      else if (isImportant && !isUrgentTime) schedule++;
      else if (!isImportant && isUrgentTime) delegate++;
      else eliminate++;
    }
    return { doNow, schedule, delegate, eliminate };
  });

  // Dữ liệu cho 3 biểu đồ Donut
  relatedDonut = computed<DonutSegment[]>(() => this.buildDonutSegments(this.tasks()));

  assignedByMeDonut = computed<DonutSegment[]>(() => {
    const wallet = this.auth.wallet()?.toLowerCase();
    const list = wallet
      ? this.tasks().filter(t => t.creatorWallet.toLowerCase() === wallet)
      : this.tasks();
    return this.buildDonutSegments(list);
  });

  myTasksDonut = computed<DonutSegment[]>(() => {
    const wallet = this.auth.wallet()?.toLowerCase();
    const list = wallet
      ? this.tasks().filter(t => t.assigneeWallet?.toLowerCase() === wallet)
      : this.tasks();
    return this.buildDonutSegments(list);
  });

  ngOnInit(): void {
    this.clockTimer = setInterval(() => {
      this.currentTime.set(this.formatTime(new Date()));
    }, 15000);

    if (this.auth.isAuthenticated()) {
      this.loadTasks();
      this.loadEmployees();
    }
  }

  ngOnDestroy(): void {
    if (this.clockTimer) clearInterval(this.clockTimer);
  }

  async loginWithPassword(e: { username: string; password: string }): Promise<void> {
    const ok = await this.auth.loginWithPassword(e.username, e.password);
    if (ok) {
      this.loadTasks();
      this.loadEmployees();
    }
  }

  async registerAccount(e: { username: string; password: string; fullName: string; walletAddress?: string }): Promise<void> {
    const ok = await this.auth.registerAccount(e);
    if (ok) {
      this.loadTasks();
      this.loadEmployees();
    }
  }

  openCreateUserModal(): void {
    this.createUserError.set(null);
    this.createUserSuccess.set(null);
    this.createUserModalOpen.set(true);
  }

  handleCreateUser(payload: {
    username: string;
    password: string;
    fullName: string;
    role: 'Admin' | 'Employee';
    walletAddress?: string;
  }): void {
    this.creatingUser.set(true);
    this.createUserError.set(null);
    this.createUserSuccess.set(null);
    this.auth.createUser(payload).subscribe({
      next: created => {
        this.creatingUser.set(false);
        this.createUserSuccess.set(`Đã tạo tài khoản "${created.username}" (${created.fullName}) — Ví: ${created.walletAddress}`);
        this.loadEmployees();
      },
      error: err => {
        this.creatingUser.set(false);
        this.createUserError.set(err?.error?.Message || err?.error?.message || 'Không thể tạo tài khoản.');
      }
    });
  }

  async connectWallet(): Promise<void> {
    const ok = await this.auth.connectAndLogin();
    if (ok) {
      this.loadTasks();
      this.loadEmployees();
    }
  }

  loadEmployees(): void {
    if (!this.auth.isAdmin()) return;
    this.auth.getEmployees().subscribe({
      next: list => this.employees.set(list || []),
      error: () => {}
    });
  }

  logout(): void {
    this.auth.logout();
    this.tasks.set([]);
    this.selectedTask.set(null);
  }

  loadTasks(): void {
    this.loadingTasks.set(true);
    this.apiError.set(null);
    const walletFilter = this.auth.isAdmin() ? undefined : (this.auth.wallet() || undefined);
    this.taskService.getPaged(1, 100, walletFilter).subscribe({
      next: res => {
        this.tasks.set(res.items || []);
        this.loadingTasks.set(false);
      },
      error: err => {
        this.loadingTasks.set(false);
        if (err.status === 401) {
          this.auth.logout();
          this.apiError.set('Phiên đăng nhập đã hết hạn. Vui lòng kết nối lại ví MetaMask.');
        } else {
          this.apiError.set('Không thể tải danh sách công việc từ Backend (http://localhost:5187).');
        }
      }
    });
  }

  openCreateModal(): void {
    if (!this.auth.isAuthenticated()) {
      this.connectWallet();
      return;
    }
    this.editingTask.set(null);
    this.duplicateFrom.set(null);
    this.formError.set(null);
    this.formModalOpen.set(true);
  }

  openEditModal(task: WorkTaskResponse): void {
    this.editingTask.set(task);
    this.duplicateFrom.set(null);
    this.formError.set(null);
    this.formModalOpen.set(true);
  }

  openDuplicateModal(task: WorkTaskResponse): void {
    this.editingTask.set(null);
    this.duplicateFrom.set(task);
    this.formError.set(null);
    this.formModalOpen.set(true);
  }

  togglePinTask(taskId: string): void {
    const cur = this.pinnedIds();
    const next = cur.includes(taskId) ? cur.filter(id => id !== taskId) : [taskId, ...cur];
    this.pinnedIds.set(next);
    localStorage.setItem('tm_pinned_tasks', JSON.stringify(next));
  }

  updatePrefs(next: DashboardPreferences): void {
    this.prefs.set(next);
    localStorage.setItem('tm_dashboard_prefs', JSON.stringify(next));
  }

  openStatDetail(type: 'overdue' | 'dueToday' | 'dueSoon' | 'pendingApproval' | 'needAssign' | 'completed'): void {
    const now = Date.now();
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);
    const soonThreshold = now + 3 * 86400000;

    let title = '';
    let list: WorkTaskResponse[] = [];
    const active = this.tasks().filter(t => t.status !== WorkTaskStatus.Approved && t.status !== WorkTaskStatus.Cancelled);

    switch (type) {
      case 'overdue':
        title = 'Công việc Quá hạn';
        list = active.filter(t => new Date(t.dueDate).getTime() < now);
        break;
      case 'dueToday':
        title = 'Công việc Đến hạn hôm nay';
        list = active.filter(t => {
          const d = new Date(t.dueDate).getTime();
          return d >= now && d <= endOfToday.getTime();
        });
        break;
      case 'dueSoon':
        title = 'Công việc Sắp đến hạn (3 ngày tới)';
        list = active.filter(t => {
          const d = new Date(t.dueDate).getTime();
          return d > endOfToday.getTime() && d <= soonThreshold;
        });
        break;
      case 'pendingApproval':
        title = 'Công việc Chờ duyệt nghiệm thu';
        list = this.tasks().filter(t => t.status === WorkTaskStatus.Submitted);
        break;
      case 'needAssign':
        title = 'Công việc Cần giao cho nhân viên';
        list = this.tasks().filter(t => t.status === WorkTaskStatus.Created);
        break;
      case 'completed':
        title = 'Công việc Đã hoàn thành';
        list = this.tasks().filter(t => t.status === WorkTaskStatus.Approved);
        break;
    }

    this.detailModalTitle.set(title);
    this.detailModalTasks.set(list);
    this.detailModalOpen.set(true);
  }

  selectFromDetailModal(task: WorkTaskResponse): void {
    this.detailModalOpen.set(false);
    this.openTaskDetail(task);
  }

  quickFilterToday(): void {
    const today = this.toLocalDateKey(new Date().toISOString());
    this.filterFromDate.set(today);
    this.filterToDate.set(today);
  }

  quickFilterThisMonth(): void {
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    this.filterFromDate.set(this.toLocalDateKey(firstDay.toISOString()));
    this.filterToDate.set(this.toLocalDateKey(lastDay.toISOString()));
  }

  clearFilters(): void {
    this.filterFromDate.set('');
    this.filterToDate.set('');
    this.filterEmployee.set('');
  }

  private toLocalDateKey(iso: string): string {
    const d = new Date(iso);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  private loadStoredJson<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return Array.isArray(fallback) ? (Array.isArray(parsed) ? parsed as T : fallback) : { ...fallback, ...parsed };
    } catch {
      return fallback;
    }
  }

  handleFormSubmit(payload: { code: string; title: string; description: string; dueDate: string; priority: TaskPriority }): void {
    this.savingForm.set(true);
    this.formError.set(null);
    const editing = this.editingTask();

    const obs = editing
      ? this.taskService.update(editing.id, {
          title: payload.title,
          description: payload.description,
          dueDate: payload.dueDate,
          priority: payload.priority
        })
      : this.taskService.create({
          code: payload.code,
          title: payload.title,
          description: payload.description,
          dueDate: payload.dueDate,
          priority: payload.priority
        });

    obs.subscribe({
      next: updated => {
        this.savingForm.set(false);
        this.formModalOpen.set(false);
        this.loadTasks();
        if (this.selectedTask()?.id === updated.id) {
          this.selectedTask.set(updated);
        }
      },
      error: err => {
        this.savingForm.set(false);
        this.formError.set(err?.error?.Message || err?.error?.message || 'Thao tác thất bại.');
      }
    });
  }

  openTaskDetail(task: WorkTaskResponse): void {
    this.selectedTask.set(task);
    this.drawerError.set(null);
    this.verificationResult.set(null);
    this.taskService.getById(task.id).subscribe({
      next: full => this.selectedTask.set(full),
      error: () => {}
    });
  }

  handleAssign(e: { id: string; wallet: string }): void {
    this.runDrawerAction(() => this.taskService.assign(e.id, e.wallet));
  }

  handleHandover(e: { id: string; wallet: string; reason: string }): void {
    this.runDrawerAction(() => this.taskService.handover(e.id, e.wallet, e.reason));
  }

  handleAccept(id: string): void {
    this.runDrawerAction(() => this.taskService.accept(id));
  }

  handleDecline(e: { id: string; reason: string }): void {
    this.runDrawerAction(() => this.taskService.decline(e.id, e.reason));
  }

  handleSubmitWork(e: { id: string; proofUrl: string }): void {
    this.runDrawerAction(() => this.taskService.submit(e.id, e.proofUrl));
  }

  handleCompleteWork(id: string): void {
    this.runDrawerAction(() => this.taskService.complete(id));
  }

  handleApprove(id: string): void {
    this.runDrawerAction(() => this.taskService.approve(id));
  }

  handleReject(e: { id: string; reason: string }): void {
    this.runDrawerAction(() => this.taskService.reject(e.id, e.reason));
  }

  handleCancel(id: string): void {
    this.runDrawerAction(() => this.taskService.cancel(id));
  }

  handleVerify(id: string): void {
    this.verifying.set(true);
    this.drawerError.set(null);
    this.taskService.verifyIntegrity(id).subscribe({
      next: res => {
        this.verificationResult.set(res);
        this.verifying.set(false);
      },
      error: err => {
        this.verifying.set(false);
        this.drawerError.set(err?.error?.Message || 'Không thể kiểm chứng trên Blockchain.');
      }
    });
  }

  isOverdue(task: WorkTaskResponse): boolean {
    if (task.status === WorkTaskStatus.Approved || task.status === WorkTaskStatus.Cancelled) return false;
    return new Date(task.dueDate).getTime() < Date.now();
  }

  cardHeaderClass(task: WorkTaskResponse): string {
    if (task.status === WorkTaskStatus.Submitted) return 'hdr-purple';
    if (task.status === WorkTaskStatus.Approved) return 'hdr-green';
    if (task.status === WorkTaskStatus.Rejected || task.status === WorkTaskStatus.Declined) return 'hdr-orange';
    if (this.isOverdue(task)) return 'hdr-red';
    return 'hdr-blue';
  }

  cardHeaderLabel(task: WorkTaskResponse): string {
    if (task.status === WorkTaskStatus.Submitted) return 'Chờ duyệt';
    if (task.status === WorkTaskStatus.Approved) return 'Hoàn thành';
    if (task.status === WorkTaskStatus.Rejected) return 'Bị từ chối kết quả';
    if (task.status === WorkTaskStatus.Declined) return 'Nhân viên từ chối';
    if (task.status === WorkTaskStatus.Cancelled) return 'Đã hủy';
    if (task.status === WorkTaskStatus.Assigned) return 'Chờ xác nhận nhận việc';
    if (this.isOverdue(task)) return 'Quá hạn';
    if (task.status === WorkTaskStatus.InProgress) return 'Đang thực hiện';
    return 'Mới tạo';
  }

  shortAddr(addr?: string | null): string {
    if (!addr) return 'Chưa giao';
    const emp = this.employees().find(e => e.walletAddress.toLowerCase() === addr.toLowerCase());
    if (emp) return emp.fullName;
    if (this.auth.wallet()?.toLowerCase() === addr.toLowerCase()) return this.auth.displayName();
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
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

  getSubtaskProgress(task: WorkTaskResponse): string {
    try {
      const list = JSON.parse(localStorage.getItem(`tm_subtasks_${task.id}`) || '[]') as Array<{ done: boolean }>;
      if (list.length === 0) return task.status === WorkTaskStatus.Approved ? '100%' : '0%';
      const done = list.filter(x => x.done).length;
      return `${Math.round((done / list.length) * 100)}% (${done}/${list.length})`;
    } catch {
      return '0%';
    }
  }

  private runDrawerAction(call: () => any): void {
    this.drawerBusy.set(true);
    this.drawerError.set(null);
    call().subscribe({
      next: (updated: WorkTaskResponse) => {
        this.drawerBusy.set(false);
        this.selectedTask.set(updated);
        this.verificationResult.set(null);
        this.loadTasks();
      },
      error: (err: any) => {
        this.drawerBusy.set(false);
        this.drawerError.set(err?.error?.Message || err?.error?.message || 'Thao tác thất bại.');
      }
    });
  }

  private buildDonutSegments(list: WorkTaskResponse[]): DonutSegment[] {
    const now = Date.now();
    let approved = 0;
    let submitted = 0;
    let rejected = 0;
    let assignedOrActive = 0;
    let waitingAssign = 0;
    let overdue = 0;

    for (const t of list) {
      if (t.status === WorkTaskStatus.Approved) {
        approved++;
      } else if (t.status === WorkTaskStatus.Submitted) {
        submitted++;
      } else if (t.status === WorkTaskStatus.Rejected || t.status === WorkTaskStatus.Declined) {
        rejected++;
      } else if (t.status !== WorkTaskStatus.Cancelled) {
        if (new Date(t.dueDate).getTime() < now) {
          overdue++;
        } else if (t.status === WorkTaskStatus.Created) {
          waitingAssign++;
        } else {
          assignedOrActive++;
        }
      }
    }

    return [
      { label: 'Hoàn thành', count: approved, color: '#22c55e' },
      { label: 'Chờ duyệt', count: submitted, color: '#8b5cf6' },
      { label: 'Đã giao / Đang làm', count: assignedOrActive, color: '#3b82f6' },
      { label: 'Mới tạo (Chờ giao)', count: waitingAssign, color: '#6b7280' },
      { label: 'Từ chối', count: rejected, color: '#f59e0b' },
      { label: 'Quá hạn', count: overdue, color: '#ef4444' }
    ];
  }

  private formatTime(d: Date): string {
    return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  }
}
