namespace TaskManagement.Host.Contracts;

public record RegisterRequest(
    string Username,
    string Password,
    string FullName,
    string? WalletAddress = null
);

public record CreateUserRequest(
    string Username,
    string Password,
    string FullName,
    string Role = "Employee",
    string? WalletAddress = null
);
