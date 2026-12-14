namespace TaskManagement.Host.Contracts;

public record VerifySignatureRequest(
    string WalletAddress,
    string Signature
);