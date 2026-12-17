using TaskManagement.Application.DTOs.Requests;
using TaskManagement.Application.DTOs.Response;
using TaskManagement.Application.Interfaces;
using TaskManagement.Domain.Common;
using TaskManagement.Domain.Entities;

namespace TaskManagement.Application.Services;
//CancellationToken : Hỗ trợ hủy thao tác bất đồng bộ
public class WorkTaskService(IWorkTaskRepository taskRepo, IBlockchainService blockchainService) : IWorkTaskService
{
    public async Task<WorkTaskResponse> CreateTaskAsync(CreateTaskRequest request, string callerWallet, CancellationToken ct = default)
    {
        if (await taskRepo.ExistsByCodeAsync(request.Code, ct))
            throw new DomainExceptions($"Mã công việc '{request.Code}' đã tồn tại.", "DUPLICATE_CODE");

        // 1. Khởi tạo Domain Entity (tự động kiểm tra các Domain Rules)
        var task = new WorkTask(request.Code, request.Title, request.Description, callerWallet, request.DueDate);

        // 2. Tính Hash dữ liệu và đồng bộ lên Smart Contract
        await SyncTaskWithBlockchainAsync(task, callerWallet, ct);

        // 3. Lưu xuống PostgreSQL
        await taskRepo.AddAsync(task, ct);
        await taskRepo.SaveChangesAsync(ct);

        return MapToResponse(task);
    }

    public async Task<WorkTaskResponse> UpdateTaskAsync(Guid taskId, UpdateTaskRequest request, string callerWallet, CancellationToken ct = default)
    {
        var task = await GetTaskOrThrowAsync(taskId, ct);
        await EnsureTaskIntegrityBeforeMutationAsync(task, ct);

        task.UpdateInfo(request.Title, request.Description, request.DueDate, callerWallet);
        await SyncTaskWithBlockchainAsync(task, callerWallet, ct);

        await taskRepo.SaveChangesAsync(ct);
        return MapToResponse(task);
    }

    public async Task<WorkTaskResponse> AssignTaskAsync(Guid taskId, AssignTaskRequest request, string callerWallet, CancellationToken ct = default)
    {
        var task = await GetTaskOrThrowAsync(taskId, ct);
        await EnsureTaskIntegrityBeforeMutationAsync(task, ct);

        task.AssignTask(request.AssigneeWallet, callerWallet);
        await SyncTaskWithBlockchainAsync(task, callerWallet, ct);

        await taskRepo.SaveChangesAsync(ct);
        return MapToResponse(task);
    }

    public async Task<WorkTaskResponse> HandoverTaskAsync(Guid taskId, HandoverTaskRequest request, string callerWallet, CancellationToken ct = default)
    {
        var task = await GetTaskOrThrowAsync(taskId, ct);
        await EnsureTaskIntegrityBeforeMutationAsync(task, ct);

        task.HandoverTask(request.NewAssigneeWallet, request.Reason, callerWallet);
        await SyncTaskWithBlockchainAsync(task, callerWallet, ct);

        await taskRepo.SaveChangesAsync(ct);
        return MapToResponse(task);
    }

    public async Task<WorkTaskResponse> AcceptTaskAsync(Guid taskId, string callerWallet, CancellationToken ct = default)
    {
        var task = await GetTaskOrThrowAsync(taskId, ct);
        await EnsureTaskIntegrityBeforeMutationAsync(task, ct);

        task.AcceptTask(callerWallet);
        await SyncTaskWithBlockchainAsync(task, callerWallet, ct);

        await taskRepo.SaveChangesAsync(ct);
        return MapToResponse(task);
    }

    public async Task<WorkTaskResponse> DeclineTaskAsync(Guid taskId, DeclineTaskRequest request, string callerWallet, CancellationToken ct = default)
    {
        var task = await GetTaskOrThrowAsync(taskId, ct);
        await EnsureTaskIntegrityBeforeMutationAsync(task, ct);

        task.DeclineTask(request.Reason, callerWallet);
        await SyncTaskWithBlockchainAsync(task, callerWallet, ct);

        await taskRepo.SaveChangesAsync(ct);
        return MapToResponse(task);
    }

    public async Task<WorkTaskResponse> SubmitWorkAsync(Guid taskId, SubmitWorkRequest request, string callerWallet, CancellationToken ct = default)
    {
        var task = await GetTaskOrThrowAsync(taskId, ct);
        await EnsureTaskIntegrityBeforeMutationAsync(task, ct);

        task.SubmitWork(request.ResultProofUrl, callerWallet);
        await SyncTaskWithBlockchainAsync(task, callerWallet, ct);

        await taskRepo.SaveChangesAsync(ct);
        return MapToResponse(task);
    }

    public async Task<WorkTaskResponse> CompleteWorkAsync(Guid taskId, string callerWallet, CancellationToken ct = default)
    {
        var task = await GetTaskOrThrowAsync(taskId, ct);
        await EnsureTaskIntegrityBeforeMutationAsync(task, ct);

        task.CompleteWork(callerWallet);
        await SyncTaskWithBlockchainAsync(task, callerWallet, ct);

        await taskRepo.SaveChangesAsync(ct);
        return MapToResponse(task);
    }

    public async Task<WorkTaskResponse> ApproveWorkAsync(Guid taskId, string callerWallet, CancellationToken ct = default)
    {
        var task = await GetTaskOrThrowAsync(taskId, ct);
        await EnsureTaskIntegrityBeforeMutationAsync(task, ct);

        task.ApproveWork(callerWallet);
        await SyncTaskWithBlockchainAsync(task, callerWallet, ct);

        await taskRepo.SaveChangesAsync(ct);
        return MapToResponse(task);
    }

    public async Task<WorkTaskResponse> RejectWorkAsync(Guid taskId, RejectWorkRequest request, string callerWallet, CancellationToken ct = default)
    {
        var task = await GetTaskOrThrowAsync(taskId, ct);
        await EnsureTaskIntegrityBeforeMutationAsync(task, ct);

        task.RejectWork(request.Reason, callerWallet);
        await SyncTaskWithBlockchainAsync(task, callerWallet, ct);

        await taskRepo.SaveChangesAsync(ct);
        return MapToResponse(task);
    }

    public async Task<WorkTaskResponse> CancelTaskAsync(Guid taskId, string callerWallet, CancellationToken ct = default)
    {
        var task = await GetTaskOrThrowAsync(taskId, ct);
        await EnsureTaskIntegrityBeforeMutationAsync(task, ct);

        task.CancelTask(callerWallet);
        await SyncTaskWithBlockchainAsync(task, callerWallet, ct);

        await taskRepo.SaveChangesAsync(ct);
        return MapToResponse(task);
    }

    public async Task<WorkTaskResponse> GetByIdAsync(Guid taskId, CancellationToken ct = default)
    {
        var task = await GetTaskOrThrowAsync(taskId, ct);
        return MapToResponse(task);
    }

    public async Task<(IReadOnlyList<WorkTaskResponse> Items, int TotalCount)> GetPagedAsync(
        int pageIndex, int pageSize, string? walletFilter, CancellationToken ct = default)
    {
        var (items, total) = await taskRepo.GetPagedAsync(pageIndex, pageSize, walletFilter, ct);
        return (items.Select(MapToResponse).ToList(), total);
    }

    // Đối chiếu dữ liệu PostgreSQL và Smart Contract
    public async Task<VerificationResultDto> VerifyTaskIntegrityAsync(Guid taskId, CancellationToken ct = default)
    {
        var task = await GetTaskOrThrowAsync(taskId, ct);

        // Bước 1: Băm lại các trường dữ liệu hiện tại trong DB (Title, Wallets, Status, DueDate, Proof)
        var recalculatedHash = blockchainService.ComputeTaskDataHash(task);

        // Bước 2: Đọc bản ghi Audit lưu trên Ethereum Smart Contract
        var onChainAudit = await blockchainService.GetLatestAuditFromChainAsync(task.Id, ct);

        if (!onChainAudit.Exists)
        {
            return new VerificationResultDto(
                task.Id, task.Code, false, recalculatedHash, task.DataHash, string.Empty,
                task.Status, task.Status, task.LastTransactionHash, null,
                "Không tìm thấy dữ liệu của công việc này trên Blockchain."
            );
        }

        // Bước 3: Kiểm tra xem Hash tính lại từ DB có khớp với Hash trên Blockchain không
        bool isAuthentic = string.Equals(recalculatedHash, onChainAudit.DataHash, StringComparison.OrdinalIgnoreCase)
                           && task.Status == onChainAudit.Status;

        string message = isAuthentic
            ? "Dữ liệu toàn vẹn 100%, khớp hoàn toàn với bản ghi trên Blockchain."
            : "CẢNH BÁO: Dữ liệu trong cơ sở dữ liệu đã bị thay đổi trái phép so với Blockchain!";

        return new VerificationResultDto(
            TaskId: task.Id,
            TaskCode: task.Code,
            IsAuthentic: isAuthentic,
            CurrentOffChainHash: recalculatedHash,
            StoredOffChainHash: task.DataHash,
            OnChainHash: onChainAudit.DataHash,
            OffChainStatus: task.Status,
            OnChainStatus: onChainAudit.Status,
            LastTransactionHash: task.LastTransactionHash,
            OnChainTimestamp: DateTimeOffset.FromUnixTimeSeconds(onChainAudit.Timestamp).UtcDateTime,
            VerificationMessage: message
        );
    }

    // Kiểm tra toàn vẹn với Blockchain trước mọi thao tác thay đổi để chặn ghi đè dữ liệu bị sửa lén
    private async Task EnsureTaskIntegrityBeforeMutationAsync(WorkTask task, CancellationToken ct)
    {
        if (!task.IsSyncedOnChain) return;

        var recalculatedHash = blockchainService.ComputeTaskDataHash(task);
        var onChainAudit = await blockchainService.GetLatestAuditFromChainAsync(task.Id, ct);

        bool isAuthentic = onChainAudit.Exists
                           && string.Equals(recalculatedHash, onChainAudit.DataHash, StringComparison.OrdinalIgnoreCase)
                           && task.Status == onChainAudit.Status;

        if (!isAuthentic)
        {
            throw new DomainExceptions(
                "PHÁT HIỆN GIAN LẬN: Dữ liệu công việc trong cơ sở dữ liệu không khớp với Blockchain!",
                "DATA_TAMPERED"
            );
        }
    }

    // Helper: Tính Hash và gọi Smart Contract
    private async Task SyncTaskWithBlockchainAsync(WorkTask task, string actorWallet, CancellationToken ct)
    {
        var dataHash = blockchainService.ComputeTaskDataHash(task);
        task.SetComputedHash(dataHash);

        var receipt = await blockchainService.RecordTaskAuditAsync(task.Id, dataHash, task.Status, actorWallet, ct);
        task.ApplyBlockchainAudit(dataHash, receipt.TransactionHash, receipt.BlockNumber, actorWallet);
    }

    private async Task<WorkTask> GetTaskOrThrowAsync(Guid taskId, CancellationToken ct)
    {
        return await taskRepo.GetByIdAsync(taskId, includeAuditLogs: true, ct)
               ?? throw new DomainExceptions("Không tìm thấy công việc yêu cầu.", "TASK_NOT_FOUND");
    }

    private static WorkTaskResponse MapToResponse(WorkTask task) => new(
        task.Id,
        task.Code,
        task.Title,
        task.Description,
        task.CreatorWallet,
        task.AssigneeWallet,
        task.Status,
        task.Status.ToString(),
        task.DueDate,
        task.ResultProofUrl,
        task.RejectReason,
        task.DataHash,
        task.LastTransactionHash,
        task.IsSyncedOnChain,
        task.CreatedAt,
        task.AuditLogs.Select(a => new TaskAuditLogDto(
            a.Id, a.Status, a.DataHash, a.TransactionHash, a.BlockNumber, a.ActorWallet, a.CreatedAt
        )).OrderByDescending(x => x.CreatedAt).ToList()
    );
}