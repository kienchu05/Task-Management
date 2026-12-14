import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  CreateTaskRequest,
  PagedTasksResponse,
  UpdateTaskRequest,
  UploadProofResponse,
  VerificationResultDto,
  WorkTaskResponse
} from '../models/task.models';
import { API_BASE_URL } from './auth.service';

@Injectable({ providedIn: 'root' })
export class TaskService {
  private readonly baseUrl = `${API_BASE_URL}/api/tasks`;

  constructor(private http: HttpClient) {}

  getPaged(pageIndex = 1, pageSize = 100, walletFilter?: string): Observable<PagedTasksResponse> {
    let params = new HttpParams()
      .set('pageIndex', pageIndex)
      .set('pageSize', pageSize);
    if (walletFilter) {
      params = params.set('walletFilter', walletFilter);
    }
    return this.http.get<PagedTasksResponse>(this.baseUrl, { params });
  }

  getById(id: string): Observable<WorkTaskResponse> {
    return this.http.get<WorkTaskResponse>(`${this.baseUrl}/${id}`);
  }

  create(req: CreateTaskRequest): Observable<WorkTaskResponse> {
    return this.http.post<WorkTaskResponse>(this.baseUrl, req);
  }

  update(id: string, req: UpdateTaskRequest): Observable<WorkTaskResponse> {
    return this.http.put<WorkTaskResponse>(`${this.baseUrl}/${id}`, req);
  }

  assign(id: string, assigneeWallet: string): Observable<WorkTaskResponse> {
    return this.http.put<WorkTaskResponse>(`${this.baseUrl}/${id}/assign`, { assigneeWallet });
  }

  handover(id: string, newAssigneeWallet: string, reason: string): Observable<WorkTaskResponse> {
    return this.http.put<WorkTaskResponse>(`${this.baseUrl}/${id}/handover`, { newAssigneeWallet, reason });
  }

  uploadProof(file: File): Observable<UploadProofResponse> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<UploadProofResponse>(`${this.baseUrl}/upload-proof`, formData);
  }

  accept(id: string): Observable<WorkTaskResponse> {
    return this.http.put<WorkTaskResponse>(`${this.baseUrl}/${id}/accept`, {});
  }

  decline(id: string, reason: string): Observable<WorkTaskResponse> {
    return this.http.put<WorkTaskResponse>(`${this.baseUrl}/${id}/decline`, { reason });
  }

  submit(id: string, resultProofUrl: string): Observable<WorkTaskResponse> {
    return this.http.put<WorkTaskResponse>(`${this.baseUrl}/${id}/submit`, { resultProofUrl });
  }

  approve(id: string): Observable<WorkTaskResponse> {
    return this.http.put<WorkTaskResponse>(`${this.baseUrl}/${id}/approve`, {});
  }

  reject(id: string, reason: string): Observable<WorkTaskResponse> {
    return this.http.put<WorkTaskResponse>(`${this.baseUrl}/${id}/reject`, { reason });
  }

  cancel(id: string): Observable<WorkTaskResponse> {
    return this.http.put<WorkTaskResponse>(`${this.baseUrl}/${id}/cancel`, {});
  }

  verifyIntegrity(id: string): Observable<VerificationResultDto> {
    return this.http.get<VerificationResultDto>(`${this.baseUrl}/${id}/verify-integrity`);
  }
}
