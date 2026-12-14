using Nethereum.ABI.FunctionEncoding.Attributes;

namespace TaskManagement.Infrastructure.Blockchain.Contracts;

[FunctionOutput]
public class GetLatestAuditOutputDto : IFunctionOutputDTO
{
    [Parameter("bool", "exists", 1)]
    public bool Exists { get; set; }

    [Parameter("bytes32", "dataHash", 2)]
    public byte[] DataHash { get; set; } = [];

    [Parameter("uint8", "status", 3)]
    public byte Status { get; set; }

    [Parameter("address", "updatedBy", 4)]
    public string UpdatedBy { get; set; } = string.Empty;

    [Parameter("uint64", "timestamp", 5)]
    public ulong Timestamp { get; set; }
}