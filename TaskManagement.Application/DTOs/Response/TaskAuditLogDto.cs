using TaskManagement.Domain.Enums;

namespace TaskManagement.Application.DTOs.Response;

public record TaskAuditLogDto(
    Guid Id,
    WorkTaskStatus Status,
    string DataHash,
    string TransactionHash,
    long BlockNumber,
    string ActorWallet,
    DateTime CreatedAt
);