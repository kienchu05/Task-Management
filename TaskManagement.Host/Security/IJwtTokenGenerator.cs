using TaskManagement.Host.Contracts;

namespace TaskManagement.Host.Security;

public interface IJwtTokenGenerator
{
    AuthTokenResponse GenerateToken(
        string walletAddress,
        string? roleOverride = null,
        string? username = null,
        string? fullName = null,
        string? refreshToken = null,
        DateTime? refreshTokenExpiresAt = null);

    (string RefreshToken, DateTime ExpiresAt) GenerateRefreshToken();
}