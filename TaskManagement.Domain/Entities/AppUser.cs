using TaskManagement.Domain.Common;

namespace TaskManagement.Domain.Entities;

public class AppUser : BaseEntity
{
    public string Username { get; private set; } = string.Empty;
    public string PasswordHash { get; private set; } = string.Empty;
    public string FullName { get; private set; } = string.Empty;
    public string Role { get; private set; } = "Employee"; // "Admin" hoặc "Employee"
    public string WalletAddress { get; private set; } = string.Empty;
    public string? RefreshToken { get; private set; }
    public DateTime? RefreshTokenExpiresAt { get; private set; }

    private AppUser() { }

    public AppUser(string username, string passwordHash, string fullName, string role, string walletAddress)
    {
        Username = username.Trim().ToLowerInvariant();
        PasswordHash = passwordHash;
        FullName = fullName.Trim();
        Role = role.Trim();
        WalletAddress = NormalizeWallet(walletAddress);
        SetCreatedAudit(WalletAddress);
    }

    public void SetRefreshToken(string refreshToken, DateTime expiresAt)
    {
        RefreshToken = refreshToken;
        RefreshTokenExpiresAt = expiresAt;
        SetUpdatedAudit(WalletAddress);
    }

    public void RevokeRefreshToken()
    {
        RefreshToken = null;
        RefreshTokenExpiresAt = null;
        SetUpdatedAudit(WalletAddress);
    }
}
