using TaskManagement.Domain.Enums;

namespace TaskManagement.Application.DTOs.Response;

public record WorkTaskResponse(
    Guid Id,
    string Code, // Mã công việc
    string Title,
    string? Description,
    string CreatorWallet,
    string? AssigneeWallet,
    WorkTaskStatus Status,
    string StatusName,
    DateTime DueDate,
    string? ResultProofUrl,
    string? RejectReason,
    string DataHash,
    string? LastTransactionHash,
    bool IsSyncedOnChain, // Trạng thái động bộ blockchains
    DateTime CreatedAt,
    IReadOnlyCollection<TaskAuditLogDto> AuditLogs // Một danh sách chỉ đọc, chứa nhiều đối tượng TaskAuditLogDto
);