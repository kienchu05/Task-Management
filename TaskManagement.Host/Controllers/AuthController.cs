using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Nethereum.Signer;
using TaskManagement.Domain.Entities;
using TaskManagement.Host.Contracts;
using TaskManagement.Host.Security;
using TaskManagement.Infrastructure.Persistence;

namespace TaskManagement.Host.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController(
    IMemoryCache memoryCache,
    IJwtTokenGenerator jwtTokenGenerator,
    AppDbContext dbContext) : ControllerBase
{
    [AllowAnonymous]
    [HttpPost("login")]
    public async Task<ActionResult<AuthTokenResponse>> Login([FromBody] LoginRequest request, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.Username) || string.IsNullOrWhiteSpace(request.Password))
            return BadRequest(new { Code = "INVALID_CREDENTIALS", Message = "Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu." });

        var normalizedUsername = request.Username.Trim().ToLowerInvariant();
        var user = await dbContext.Users.FirstOrDefaultAsync(u => u.Username == normalizedUsername, ct);
        if (user is null)
            return Unauthorized(new { Code = "INVALID_CREDENTIALS", Message = "Sai tên đăng nhập hoặc mật khẩu." });

        var hasher = new PasswordHasher<AppUser>();
        var verify = hasher.VerifyHashedPassword(user, user.PasswordHash, request.Password);
        if (verify == PasswordVerificationResult.Failed)
            return Unauthorized(new { Code = "INVALID_CREDENTIALS", Message = "Sai tên đăng nhập hoặc mật khẩu." });

        var (refreshToken, refreshExpiresAt) = jwtTokenGenerator.GenerateRefreshToken();
        user.SetRefreshToken(refreshToken, refreshExpiresAt);
        await dbContext.SaveChangesAsync(ct);

        var tokenResponse = jwtTokenGenerator.GenerateToken(
            user.WalletAddress, user.Role, user.Username, user.FullName, refreshToken, refreshExpiresAt);
        return Ok(tokenResponse);
    }

    [AllowAnonymous]
    [HttpPost("register")]
    public async Task<ActionResult<AuthTokenResponse>> Register([FromBody] RegisterRequest request, CancellationToken ct)
    {
        var (user, error) = await CreateAppUserInternalAsync(
            request.Username, request.Password, request.FullName, "Employee", request.WalletAddress, ct);
        if (error is not null || user is null)
            return BadRequest(error);

        var (refreshToken, refreshExpiresAt) = jwtTokenGenerator.GenerateRefreshToken();
        user.SetRefreshToken(refreshToken, refreshExpiresAt);
        dbContext.Users.Add(user);
        await dbContext.SaveChangesAsync(ct);

        var tokenResponse = jwtTokenGenerator.GenerateToken(
            user.WalletAddress, user.Role, user.Username, user.FullName, refreshToken, refreshExpiresAt);
        return Ok(tokenResponse);
    }

    [Authorize(Roles = "Admin")]
    [HttpPost("users")]
    public async Task<IActionResult> CreateUser([FromBody] CreateUserRequest request, CancellationToken ct)
    {
        var role = string.Equals(request.Role?.Trim(), "Admin", StringComparison.OrdinalIgnoreCase)
            ? "Admin"
            : "Employee";

        var (user, error) = await CreateAppUserInternalAsync(
            request.Username, request.Password, request.FullName, role, request.WalletAddress, ct);
        if (error is not null || user is null)
            return BadRequest(error);

        dbContext.Users.Add(user);
        await dbContext.SaveChangesAsync(ct);

        return Ok(new
        {
            user.Id,
            user.Username,
            user.FullName,
            user.Role,
            user.WalletAddress
        });
    }

    private async Task<(AppUser? User, object? Error)> CreateAppUserInternalAsync(
        string username,
        string password,
        string fullName,
        string role,
        string? walletAddress,
        CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(username) || username.Trim().Length < 3)
            return (null, new { Code = "INVALID_USERNAME", Message = "Tên đăng nhập phải có ít nhất 3 ký tự." });
        if (string.IsNullOrWhiteSpace(password) || password.Length < 6)
            return (null, new { Code = "INVALID_PASSWORD", Message = "Mật khẩu phải có ít nhất 6 ký tự." });
        if (string.IsNullOrWhiteSpace(fullName))
            return (null, new { Code = "INVALID_FULLNAME", Message = "Vui lòng nhập họ và tên." });

        var normalizedUsername = username.Trim().ToLowerInvariant();
        if (await dbContext.Users.AnyAsync(u => u.Username == normalizedUsername, ct))
            return (null, new { Code = "DUPLICATE_USERNAME", Message = $"Tên đăng nhập '{normalizedUsername}' đã tồn tại." });

        string normalizedWallet;
        if (string.IsNullOrWhiteSpace(walletAddress))
        {
            // Tự động sinh địa chỉ ví Ethereum hợp lệ cho tài khoản mới
            normalizedWallet = EthECKey.GenerateKey().GetPublicAddress().ToLowerInvariant();
        }
        else
        {
            normalizedWallet = walletAddress.Trim().ToLowerInvariant();
            if (!normalizedWallet.StartsWith("0x") || normalizedWallet.Length != 42)
                return (null, new { Code = "INVALID_WALLET", Message = "Địa chỉ ví Ethereum không hợp lệ (cần bắt đầu bằng 0x và dài 42 ký tự)." });
        }

        if (await dbContext.Users.AnyAsync(u => u.WalletAddress == normalizedWallet, ct))
            return (null, new { Code = "DUPLICATE_WALLET", Message = "Địa chỉ ví này đã được gắn cho tài khoản khác." });

        var tempUser = new AppUser(normalizedUsername, "", fullName, role, normalizedWallet);
        var hasher = new PasswordHasher<AppUser>();
        var passwordHash = hasher.HashPassword(tempUser, password);
        var user = new AppUser(normalizedUsername, passwordHash, fullName, role, normalizedWallet);
        return (user, null);
    }

    [AllowAnonymous]
    [HttpPost("refresh")]
    public async Task<ActionResult<AuthTokenResponse>> Refresh([FromBody] RefreshTokenRequest request, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.RefreshToken))
            return Unauthorized(new { Code = "INVALID_REFRESH_TOKEN", Message = "Refresh token không hợp lệ." });

        var user = await dbContext.Users.FirstOrDefaultAsync(u => u.RefreshToken == request.RefreshToken, ct);
        if (user is null || user.RefreshTokenExpiresAt is null || user.RefreshTokenExpiresAt <= DateTime.UtcNow)
            return Unauthorized(new { Code = "REFRESH_TOKEN_EXPIRED", Message = "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại." });

        // Refresh Token Rotation: cấp refresh token mới mỗi lần làm mới
        var (newRefreshToken, newRefreshExpiresAt) = jwtTokenGenerator.GenerateRefreshToken();
        user.SetRefreshToken(newRefreshToken, newRefreshExpiresAt);
        await dbContext.SaveChangesAsync(ct);

        var tokenResponse = jwtTokenGenerator.GenerateToken(
            user.WalletAddress, user.Role, user.Username, user.FullName, newRefreshToken, newRefreshExpiresAt);
        return Ok(tokenResponse);
    }

    [Authorize]
    [HttpPost("logout")]
    public async Task<IActionResult> Logout(CancellationToken ct)
    {
        var wallet = User.FindFirst("wallet_address")?.Value;
        if (!string.IsNullOrWhiteSpace(wallet))
        {
            var user = await dbContext.Users.FirstOrDefaultAsync(u => u.WalletAddress == wallet, ct);
            if (user is not null)
            {
                user.RevokeRefreshToken();
                await dbContext.SaveChangesAsync(ct);
            }
        }
        return Ok(new { Message = "Đã đăng xuất và thu hồi refresh token." });
    }

    [Authorize]
    [HttpGet("employees")]
    public async Task<IActionResult> GetEmployees(CancellationToken ct)
    {
        var employees = await dbContext.Users
            .AsNoTracking()
            .Where(u => u.Role == "Employee")
            .OrderBy(u => u.FullName)
            .Select(u => new { u.Id, u.Username, u.FullName, u.WalletAddress, u.Role })
            .ToListAsync(ct);

        return Ok(employees);
    } 
    [AllowAnonymous]
    [HttpGet("nonce/{walletAddress}")]
    public ActionResult<NonceResponse> GetNonce(string walletAddress)
    {
        if (string.IsNullOrWhiteSpace(walletAddress) || !walletAddress.StartsWith("0x") || walletAddress.Length != 42)
            return BadRequest(new { Code = "INVALID_WALLET", Message = "Địa chỉ ví Ethereum không hợp lệ." });

        var normalizedWallet = walletAddress.Trim().ToLowerInvariant();
        var nonce = Guid.NewGuid().ToString("N");
        var message = BuildSignMessage(normalizedWallet, nonce);

        // Lưu Nonce vào bộ nhớ tạm trong 5 phút (chống Replay Attack)
        memoryCache.Set(GetCacheKey(normalizedWallet), nonce, TimeSpan.FromMinutes(5));

        return Ok(new NonceResponse(normalizedWallet, nonce, message));
    }
    
    [AllowAnonymous]
    [HttpPost("verify-signature")]
    public ActionResult<AuthTokenResponse> VerifySignature([FromBody] VerifySignatureRequest request)
    {
        var normalizedWallet = request.WalletAddress.Trim().ToLowerInvariant();
        var cacheKey = GetCacheKey(normalizedWallet);

        if (!memoryCache.TryGetValue<string>(cacheKey, out var nonce) || string.IsNullOrEmpty(nonce))
            return Unauthorized(new { Code = "NONCE_EXPIRED", Message = "Mã xác thực đã hết hạn hoặc chưa được khởi tạo." });

        var messageToVerify = BuildSignMessage(normalizedWallet, nonce); // dựng lại messageToSign
        var signer = new EthereumMessageSigner();

        string recoveredAddress;
        try
        {
            // Khôi phục địa chỉ ví từ chữ ký EIP-191 (personal_sign)
            recoveredAddress = signer.EncodeUTF8AndEcRecover(messageToVerify, request.Signature);
        }
        catch
        {
            return Unauthorized(new { Code = "INVALID_SIGNATURE", Message = "Định dạng chữ ký không hợp lệ." });
        }

        if (!string.Equals(recoveredAddress, normalizedWallet, StringComparison.OrdinalIgnoreCase))
            return Unauthorized(new { Code = "SIGNATURE_MISMATCH", Message = "Chữ ký không khớp với địa chỉ ví." });

        // Xóa Nonce ngay sau khi xác thực thành công để không thể dùng lại
        memoryCache.Remove(cacheKey);

        var tokenResponse = jwtTokenGenerator.GenerateToken(normalizedWallet);
        return Ok(tokenResponse);
    }

    private static string GetCacheKey(string wallet) => $"AUTH_NONCE_{wallet}";

    private static string BuildSignMessage(string wallet, string nonce) =>
        $"Xác thực đăng nhập TaskManagement.\nVí: {wallet}\nMã phiên (Nonce): {nonce}";
}