namespace TaskManagement.Application.DTOs.Requests;

public record CreateTaskRequest(
    string Code,
    string Title,
    string? Description,
    DateTime DueDate
);