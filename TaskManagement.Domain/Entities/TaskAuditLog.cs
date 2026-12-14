using TaskManagement.Domain.Common;
using TaskManagement.Domain.Enums;

namespace TaskManagement.Domain.Entities;

public class TaskAuditLog : BaseEntity
{
    public Guid WorkTaskId { get; private set; }
    public WorkTaskStatus Status { get; private set; }
    public string DataHash { get; private set; } = string.Empty;
    public string TransactionHash { get; private set; } = string.Empty;
    public long BlockNumber { get; private set; }
    public string ActorWallet { get; private set; } = string.Empty;
    
    private TaskAuditLog() { }

    public TaskAuditLog(Guid workTaskId, WorkTaskStatus status, string dataHash, string txHash, long blockNumber, string actorWallet)
    {
        WorkTaskId = workTaskId;
        Status = status;
        DataHash = dataHash;
        TransactionHash = txHash;
        BlockNumber = blockNumber;
        ActorWallet = NormalizeWallet(actorWallet);
        SetCreatedAudit(actorWallet);
    }
}