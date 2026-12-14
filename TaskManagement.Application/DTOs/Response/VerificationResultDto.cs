using TaskManagement.Domain.Enums;

namespace TaskManagement.Application.DTOs.Response;

public record VerificationResultDto(
    Guid TaskId,
    string TaskCode,
    bool IsAuthentic,              // True: Dữ liệu PostgreSQL khớp 100% với Blockchain
    string CurrentOffChainHash,    // Mã băm tính lại từ PostgreSQL ngay lúc kiểm tra
    string StoredOffChainHash,     // Mã băm đang lưu trong cột DataHash của PostgreSQL
    string OnChainHash,            // Mã băm bất biến đọc trực tiếp từ Smart Contract
    WorkTaskStatus OffChainStatus,
    WorkTaskStatus OnChainStatus,
    string? LastTransactionHash,
    DateTime? OnChainTimestamp,
    string VerificationMessage
);