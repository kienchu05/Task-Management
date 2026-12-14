namespace TaskManagement.Host.Contracts;

public record AuthTokenResponse(
    string AccessToken,
    string WalletAddress,
    string Role,
    DateTime ExpiresAt,
    string? Username = null,
    string? FullName = null,
    string? RefreshToken = null,
    DateTime? RefreshTokenExpiresAt = null
);