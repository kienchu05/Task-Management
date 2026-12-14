namespace TaskManagement.Domain.Common;

public class DomainExceptions(string message, string code = "DOMAIN_RULES_VIOLATION") : Exception(message)
{
    public string Code { get; } = code;
}