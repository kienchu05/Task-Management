namespace TaskManagement.Application.DTOs.Requests;

public record HandoverTaskRequest(
    string NewAssigneeWallet,
    string Reason
);

