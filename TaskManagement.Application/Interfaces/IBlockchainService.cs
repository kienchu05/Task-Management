using TaskManagement.Domain.Entities;
using TaskManagement.Domain.Enums;

namespace TaskManagement.Application.Interfaces;

public record OnChainReceipt(string TransactionHash, long BlockNumber);

public record OnChainAuditData(bool Exists, string DataHash, WorkTaskStatus Status, string UpdatedByWallet, long Timestamp);

public interface IBlockchainService
{
    // Tính mã băm Keccak-256 chuẩn Ethereum từ trạng thái hiện tại của WorkTask
    string ComputeTaskDataHash(WorkTask task);

    // Ghi nhận trạng thái và mã băm của Task lên Smart Contract
    Task<OnChainReceipt> RecordTaskAuditAsync(Guid taskId, string dataHash, WorkTaskStatus status, string actorWallet, CancellationToken ct = default);

    // Đọc dữ liệu Audit mới nhất từ Smart Contract để kiểm chứng tính toàn vẹn
    Task<OnChainAuditData> GetLatestAuditFromChainAsync(Guid taskId, CancellationToken ct = default);
}