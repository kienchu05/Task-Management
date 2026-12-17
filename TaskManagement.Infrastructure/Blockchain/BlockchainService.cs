using System.Text;
using Microsoft.Extensions.Configuration;
using Nethereum.Hex.HexConvertors.Extensions;
using Nethereum.Util;
using Nethereum.Web3;
using Nethereum.Web3.Accounts;
using TaskManagement.Application.Interfaces;
using TaskManagement.Domain.Entities;
using TaskManagement.Domain.Enums;
using TaskManagement.Infrastructure.Blockchain.Contracts;

namespace TaskManagement.Infrastructure.Blockchain;

public class BlockchainService : IBlockchainService
{
    private readonly Web3 _web3;
    private readonly string _contractAddress;

    public BlockchainService(IConfiguration configuration)
    {
        var rpcUrl = configuration["Blockchain:RpcUrl"]
            ?? throw new InvalidOperationException("Chưa cấu hình 'Blockchain:RpcUrl'.");
        var privateKey = configuration["Blockchain:RelayerPrivateKey"]
            ?? throw new InvalidOperationException("Chưa cấu hình 'Blockchain:RelayerPrivateKey'.");
        var chainId = int.Parse(configuration["Blockchain:ChainId"] ?? "31337");
        _contractAddress = configuration["Blockchain:ContractAddress"]
            ?? throw new InvalidOperationException("Chưa cấu hình 'Blockchain:ContractAddress'.");

        var account = new Account(privateKey, chainId);
        _web3 = new Web3(account, rpcUrl);
    }

    public string ComputeTaskDataHash(WorkTask task)
    {
        var rawPayload = string.Join("|",
            task.Id.ToString("N"),
            task.Code.Trim().ToUpperInvariant(),
            task.Title.Trim(),
            task.CreatorWallet.Trim().ToLowerInvariant(),
            task.AssigneeWallet?.Trim().ToLowerInvariant() ?? string.Empty,
            ((byte)task.Status).ToString(),
            task.DueDate.ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ"),
            task.ResultProofUrl?.Trim() ?? string.Empty
        );

        var keccak = new Sha3Keccack();
        var hashBytes = keccak.CalculateHash(Encoding.UTF8.GetBytes(rawPayload));
        return "0x" + hashBytes.ToHex();
    }

    public async Task<OnChainReceipt> RecordTaskAuditAsync(
        Guid taskId,
        string dataHash,
        WorkTaskStatus status,
        string actorWallet,
        CancellationToken ct = default)
    {
        var functionMessage = new RecordAuditFunction()
        {
            TaskId = taskId.ToByteArray(),
            DataHash = dataHash.HexToByteArray(),
            Status = (byte)status,
            Actor = actorWallet
        };

        var handler = _web3.Eth.GetContractTransactionHandler<RecordAuditFunction>();
        var receipt = await handler.SendRequestAndWaitForReceiptAsync(_contractAddress, functionMessage, ct);

        return new OnChainReceipt(
            TransactionHash: receipt.TransactionHash,
            BlockNumber: (long)receipt.BlockNumber.Value
        );
    }

    public async Task<OnChainAuditData> GetLatestAuditFromChainAsync(Guid taskId, CancellationToken ct = default)
    {
        var functionMessage = new GetLatestAuditFunction
        {
            TaskId = taskId.ToByteArray()
        };

        var handler = _web3.Eth.GetContractQueryHandler<GetLatestAuditFunction>();
        var result = await handler.QueryDeserializingToObjectAsync<GetLatestAuditOutputDto>(
            functionMessage,
                _contractAddress
        );

        if (!result.Exists)
        {
            return new OnChainAuditData(false, string.Empty, WorkTaskStatus.Created, string.Empty, 0);
        }

        return new OnChainAuditData(
            Exists: true,
            DataHash: "0x" + result.DataHash.ToHex(),
            Status: (WorkTaskStatus)result.Status,
            UpdatedByWallet: result.UpdatedBy,
            Timestamp: (long)result.Timestamp
        );
    }
}