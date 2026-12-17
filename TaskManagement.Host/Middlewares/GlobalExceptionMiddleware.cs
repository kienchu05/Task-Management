using System.Net;
using System.Text.Json;
using TaskManagement.Domain.Common;

namespace TaskManagement.Host.Middlewares;

//Middleware bắt lỗi tập trung
public class GlobalExceptionMiddleware(RequestDelegate next, ILogger<GlobalExceptionMiddleware> logger)
{
    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            //khi request đi đến Middleware này, next cho phép request tiếp tục đi đến các thành phần phía sau
            await next(context);
        }
        catch (DomainExceptions ex)
        {
            logger.LogWarning("Vi phạm Domain Rule [{Code}]: {Message}", ex.Code, ex.Message);

            var statusCode = ex.Code switch
            {
                "TASK_NOT_FOUND" => HttpStatusCode.NotFound,
                "UNAUTHORIZED_WALLET" => HttpStatusCode.Forbidden,
                "DATA_TAMPERED" => HttpStatusCode.Conflict,
                _ => HttpStatusCode.BadRequest //Các lỗi khác : request không hợp lệ (400)
            };

            await WriteErrorResponseAsync(context, statusCode, ex.Code, ex.Message);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Lỗi hệ thống chưa xác định.");
            await WriteErrorResponseAsync(
                context,
                HttpStatusCode.InternalServerError,
                "INTERNAL_SERVER_ERROR",
                "Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau."
            );
        }
    }

    private static async Task WriteErrorResponseAsync(
        HttpContext context,
        HttpStatusCode statusCode,
        string errorCode,
        string message)
    {
        context.Response.ContentType = "application/json";
        context.Response.StatusCode = (int)statusCode;

        var payload = new
        {
            Code = errorCode,
            Message = message,
            Timestamp = DateTime.UtcNow
        };

        await context.Response.WriteAsync(JsonSerializer.Serialize(payload)); //ghi chuỗi JSON vào HTTP Response để trả về frontend.
    }
}