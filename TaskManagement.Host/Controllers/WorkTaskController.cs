using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TaskManagement.Application.DTOs.Requests;
using TaskManagement.Application.DTOs.Response;
using TaskManagement.Application.Services;

namespace TaskManagement.Host.Controllers;

[Authorize]
[ApiController]
[Route("api/tasks")]
public class WorkTaskController(IWorkTaskService workTaskService) : ControllerBase
{
    private string CurrentWallet =>
        User.FindFirstValue("wallet_address")
        ?? User.FindFirstValue(ClaimTypes.NameIdentifier)
        ?? throw new UnauthorizedAccessException("Không tìm thấy địa chỉ ví trong phiên đăng nhập.");

    [HttpGet]
    public async Task<IActionResult> GetPaged(
        [FromQuery] int pageIndex = 1,
        [FromQuery] int pageSize = 10,
        [FromQuery] string? walletFilter = null,
        CancellationToken ct = default)
    {
        var (items, totalCount) = await workTaskService.GetPagedAsync(pageIndex, pageSize, walletFilter, ct);
        return Ok(new { Items = items, TotalCount = totalCount, PageIndex = pageIndex, PageSize = pageSize });
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<WorkTaskResponse>> GetById(Guid id, CancellationToken ct)
    {
        var result = await workTaskService.GetByIdAsync(id, ct);
        return Ok(result);
    }

    [Authorize(Roles = "Admin")]
    [HttpPost]
    public async Task<ActionResult<WorkTaskResponse>> Create([FromBody] CreateTaskRequest request, CancellationToken ct)
    {
        var result = await workTaskService.CreateTaskAsync(request, CurrentWallet, ct);
        return CreatedAtAction(nameof(GetById), new { id = result.Id }, result);
    }

    [Authorize(Roles = "Admin")]
    [HttpPut("{id:guid}")]
    public async Task<ActionResult<WorkTaskResponse>> Update(Guid id, [FromBody] UpdateTaskRequest request, CancellationToken ct)
    {
        var result = await workTaskService.UpdateTaskAsync(id, request, CurrentWallet, ct);
        return Ok(result);
    }

    [Authorize(Roles = "Admin")]
    [HttpPut("{id:guid}/assign")]
    public async Task<ActionResult<WorkTaskResponse>> Assign(Guid id, [FromBody] AssignTaskRequest request, CancellationToken ct)
    {
        var result = await workTaskService.AssignTaskAsync(id, request, CurrentWallet, ct);
        return Ok(result);
    }

    [Authorize(Roles = "Admin")]
    [HttpPut("{id:guid}/handover")]
    public async Task<ActionResult<WorkTaskResponse>> Handover(Guid id, [FromBody] HandoverTaskRequest request, CancellationToken ct)
    {
        var result = await workTaskService.HandoverTaskAsync(id, request, CurrentWallet, ct);
        return Ok(result);
    }

    [HttpPut("{id:guid}/accept")]
    public async Task<ActionResult<WorkTaskResponse>> Accept(Guid id, CancellationToken ct)
    {
        var result = await workTaskService.AcceptTaskAsync(id, CurrentWallet, ct);
        return Ok(result);
    }

    [HttpPut("{id:guid}/decline")]
    public async Task<ActionResult<WorkTaskResponse>> Decline(Guid id, [FromBody] DeclineTaskRequest request, CancellationToken ct)
    {
        var result = await workTaskService.DeclineTaskAsync(id, request, CurrentWallet, ct);
        return Ok(result);
    }

    [HttpPut("{id:guid}/submit")]
    public async Task<ActionResult<WorkTaskResponse>> Submit(Guid id, [FromBody] SubmitWorkRequest request, CancellationToken ct)
    {
        var result = await workTaskService.SubmitWorkAsync(id, request, CurrentWallet, ct);
        return Ok(result);
    }

    [HttpPut("{id:guid}/complete")]
    public async Task<ActionResult<WorkTaskResponse>> Complete(Guid id, CancellationToken ct)
    {
        var result = await workTaskService.CompleteWorkAsync(id, CurrentWallet, ct);
        return Ok(result);
    }

    [Authorize(Roles = "Admin")]
    [HttpPut("{id:guid}/approve")]
    public async Task<ActionResult<WorkTaskResponse>> Approve(Guid id, CancellationToken ct)
    {
        var result = await workTaskService.ApproveWorkAsync(id, CurrentWallet, ct);
        return Ok(result);
    }

    [Authorize(Roles = "Admin")]
    [HttpPut("{id:guid}/reject")]
    public async Task<ActionResult<WorkTaskResponse>> Reject(Guid id, [FromBody] RejectWorkRequest request, CancellationToken ct)
    {
        var result = await workTaskService.RejectWorkAsync(id, request, CurrentWallet, ct);
        return Ok(result);
    }

    [Authorize(Roles = "Admin")]
    [HttpPut("{id:guid}/cancel")]
    public async Task<ActionResult<WorkTaskResponse>> Cancel(Guid id, CancellationToken ct)
    {
        var result = await workTaskService.CancelTaskAsync(id, CurrentWallet, ct);
        return Ok(result);
    }

    // Endpoint Giai đoạn 8: Đối chiếu tính toàn vẹn dữ liệu giữa PostgreSQL và Smart Contract
    [AllowAnonymous]
    [HttpGet("{id:guid}/verify-integrity")]
    public async Task<ActionResult<VerificationResultDto>> VerifyIntegrity(Guid id, CancellationToken ct)
    {
        var result = await workTaskService.VerifyTaskIntegrityAsync(id, ct);
        return Ok(result);
    }
}