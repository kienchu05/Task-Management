using Nethereum.ABI.FunctionEncoding.Attributes;
using Nethereum.Contracts;

namespace TaskManagement.Infrastructure.Blockchain.Contracts;

[Function("recordAudit")]
public class RecordAuditFunction : FunctionMessage
{
    [Parameter("bytes16", "taskId", 1)]
    public byte[] TaskId { get; set; } = [];

    [Parameter("bytes32", "dataHash", 2)]
    public byte[] DataHash { get; set; } = [];

    [Parameter("uint8", "status", 3)]
    public byte Status { get; set; }

    [Parameter("address", "actor", 4)]
    public string Actor { get; set; } = string.Empty;
}