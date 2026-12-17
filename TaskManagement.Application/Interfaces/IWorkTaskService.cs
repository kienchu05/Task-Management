using TaskManagement.Application.DTOs.Requests;
using TaskManagement.Application.DTOs.Response;
using TaskManagement.Domain.Entities;

namespace TaskManagement.Application.Services;

public interface IWorkTaskService
{
    Task<WorkTaskResponse> CreateTaskAsync(CreateTaskRequest request, string callerWallet, CancellationToken ct = default);
    Task<WorkTaskResponse> UpdateTaskAsync(Guid taskId, UpdateTaskRequest request, string callerWallet, CancellationToken ct = default);
    Task<WorkTaskResponse> AssignTaskAsync(Guid taskId, AssignTaskRequest request, string callerWallet, CancellationToken ct = default);
    Task<WorkTaskResponse> HandoverTaskAsync(Guid taskId, HandoverTaskRequest request, string callerWallet, CancellationToken ct = default);
    Task<WorkTaskResponse> AcceptTaskAsync(Guid taskId, string callerWallet, CancellationToken ct = default);
    Task<WorkTaskResponse> DeclineTaskAsync(Guid taskId, DeclineTaskRequest request, string callerWallet, CancellationToken ct = default);
    Task<WorkTaskResponse> SubmitWorkAsync(Guid taskId, SubmitWorkRequest request, string callerWallet, CancellationToken ct = default);
    Task<WorkTaskResponse> CompleteWorkAsync(Guid taskId, string callerWallet, CancellationToken ct = default);
    Task<WorkTaskResponse> ApproveWorkAsync(Guid taskId, string callerWallet, CancellationToken ct = default);
    Task<WorkTaskResponse> RejectWorkAsync(Guid taskId, RejectWorkRequest request, string callerWallet, CancellationToken ct = default);
    Task<WorkTaskResponse> CancelTaskAsync(Guid taskId, string callerWallet, CancellationToken ct = default);
    Task<WorkTaskResponse> GetByIdAsync(Guid taskId, CancellationToken ct = default);
    Task<(IReadOnlyList<WorkTaskResponse> Items, int TotalCount)> GetPagedAsync(int pageIndex, int pageSize, string? walletFilter, CancellationToken ct = default);
    
    // Giai đoạn 8: Kiểm chứng dữ liệu Off-chain với Blockchain
    Task<VerificationResultDto> VerifyTaskIntegrityAsync(Guid taskId, CancellationToken ct = default);
}