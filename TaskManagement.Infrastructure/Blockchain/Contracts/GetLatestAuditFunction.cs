using Nethereum.ABI.FunctionEncoding.Attributes;
using Nethereum.Contracts;

namespace TaskManagement.Infrastructure.Blockchain.Contracts;

[Function("getLatestAudit", typeof(GetLatestAuditOutputDto))]
public class GetLatestAuditFunction : FunctionMessage
{
    [Parameter("bytes16", "taskId", 1)]
    public byte[] TaskId { get; set; } = [];
}