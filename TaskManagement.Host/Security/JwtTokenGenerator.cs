using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.IdentityModel.Tokens;
using TaskManagement.Host.Contracts;

namespace TaskManagement.Host.Security;

// IConfiguration configuration : cơ chế đọc cấu hình của ASP.NET Core trong file appsettings.json
public class JwtTokenGenerator(IConfiguration configuration) : IJwtTokenGenerator
{
    public AuthTokenResponse GenerateToken(
        string walletAddress,
        string? roleOverride = null,
        string? username = null,
        string? fullName = null,
        string? refreshToken = null,
        DateTime? refreshTokenExpiresAt = null)
    {
        var normalizedWallet = walletAddress.Trim().ToLowerInvariant(); // chuyển thành chữ thường
        var secretKey = configuration["Jwt:SecretKey"] 
                        ?? throw new InvalidOperationException("Chưa cấu hình 'Jwt:SecretKey'.");
        var issuer = configuration["Jwt:Issuer"] ?? "TaskManagement.Api";  // Đơn vị phát hành JWT
        var audience = configuration["Jwt:Audience"] ?? "TaskManagement.Client"; // Đối tượng được phép sử dụng JWT
        var expiryMinutes = int.TryParse(configuration["Jwt:ExpiryMinutes"], out var m) ? m : 30;

        var key = new SymmetricSecurityKey(
            Encoding.UTF8.GetBytes(secretKey)
            );
        var credentials = new SigningCredentials(
            key,
            SecurityAlgorithms.HmacSha256);
        var expiresAt = DateTime.UtcNow.AddMinutes(expiryMinutes);

        var adminWallets = configuration.GetSection("Auth:AdminWallets").Get<string[]>() ?? [];
        var isAdmin = adminWallets.Any(w => string.Equals(w?.Trim(), normalizedWallet, StringComparison.OrdinalIgnoreCase));
        var role = !string.IsNullOrWhiteSpace(roleOverride) ? roleOverride : (isAdmin ? "Admin" : "Employee");

        Claim[] claims =
        [
            new(JwtRegisteredClaimNames.Sub, normalizedWallet), //	Chủ thể sở hữu token
            new("wallet_address", normalizedWallet), //Địa chỉ ví người dùng
            new(ClaimTypes.Role, role), // Phân quyền Admin / Employee
            new("role", role),
            new("username", username ?? normalizedWallet),
            new("full_name", fullName ?? normalizedWallet),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()) //  ID duy nhất của token
        ];

        var token = new JwtSecurityToken(   
            issuer: issuer,
            audience: audience,
            claims: claims,
            expires: expiresAt,
            signingCredentials: credentials
        );

        var tokenString = new JwtSecurityTokenHandler().WriteToken(token); // chuyển đối tượng biểu diễn token thành chuỗi JWT để gửi qua HTTP
        return new AuthTokenResponse(tokenString, normalizedWallet, role, expiresAt, username, fullName, refreshToken, refreshTokenExpiresAt);
    }

    public (string RefreshToken, DateTime ExpiresAt) GenerateRefreshToken()
    {
        var randomBytes = RandomNumberGenerator.GetBytes(64);
        var token = Convert.ToBase64String(randomBytes);
        var days = int.TryParse(configuration["Jwt:RefreshTokenExpiryDays"], out var d) ? d : 7;
        return (token, DateTime.UtcNow.AddDays(days));
    }
}