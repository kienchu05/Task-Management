namespace TaskManagement.Application.DTOs.Requests;

public record UpdateTaskRequest(
    string Title,
    string? Description,
    DateTime DueDate
);
