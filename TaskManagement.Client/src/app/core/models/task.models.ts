export enum WorkTaskStatus {
  Created = 0,
  Assigned = 1,
  Submitted = 2,
  Approved = 3,
  Rejected = 4,
  Cancelled = 5,
  InProgress = 6,
  Declined = 7
}

export enum TaskPriority {
  Low = 0,
  Medium = 1,
  High = 2,
  Urgent = 3
}

export interface UploadProofResponse {
  fileName: string;
  size: number;
  contentHash: string;
  ipfsCid: string;
  proofUrl: string;
}

export interface TaskAuditLogDto {
  id: string;
  status: WorkTaskStatus;
  dataHash: string;
  transactionHash: string;
  blockNumber: number;
  actorWallet: string;
  createdAt: string;
}

export interface WorkTaskResponse {
  id: string;
  code: string;
  title: string;
  description?: string | null;
  creatorWallet: string;
  assigneeWallet?: string | null;
  status: WorkTaskStatus;
  statusName: string;
  priority: TaskPriority;
  dueDate: string;
  resultProofUrl?: string | null;
  rejectReason?: string | null;
  dataHash: string;
  lastTransactionHash?: string | null;
  isSyncedOnChain: boolean;
  createdAt: string;
  auditLogs: TaskAuditLogDto[];
}

export interface PagedTasksResponse {
  items: WorkTaskResponse[];
  totalCount: number;
  pageIndex: number;
  pageSize: number;
}

export interface VerificationResultDto {
  taskId: string;
  taskCode: string;
  isAuthentic: boolean;
  currentOffChainHash: string;
  storedOffChainHash: string;
  onChainHash: string;
  offChainStatus: WorkTaskStatus;
  onChainStatus: WorkTaskStatus;
  lastTransactionHash?: string | null;
  onChainTimestamp?: string | null;
  verificationMessage: string;
}

export interface CreateTaskRequest {
  code: string;
  title: string;
  description?: string;
  dueDate: string;
  priority?: TaskPriority;
}

export interface UpdateTaskRequest {
  title: string;
  description?: string;
  dueDate: string;
  priority?: TaskPriority;
}

export interface NonceResponse {
  walletAddress: string;
  nonce: string;
  messageToSign: string;
}

export interface AuthTokenResponse {
  accessToken?: string;
  token?: string;
  refreshToken?: string | null;
  refreshTokenExpiresAt?: string | null;
  walletAddress?: string;
  role?: 'Admin' | 'Employee' | string;
  username?: string | null;
  fullName?: string | null;
  expiresAt?: string;
}

export interface EmployeeDto {
  id: string;
  username: string;
  fullName: string;
  walletAddress: string;
  role: string;
}
