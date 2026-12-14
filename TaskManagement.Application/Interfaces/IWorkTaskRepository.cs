using TaskManagement.Domain.Entities;

namespace TaskManagement.Application.Interfaces;

public interface IWorkTaskRepository
{
    //Nếu includeAuditLogs = true, Repository có thể dùng EF Core Include() để lấy thêm AuditLogs
    Task<WorkTask?> GetByIdAsync(Guid id, bool includeAuditLogs = false, CancellationToken ct = default);
    Task<bool> ExistsByCodeAsync(string code, CancellationToken ct = default);
    
    //Dùng để lấy danh sách công việc có phân trang
    Task<(IReadOnlyList<WorkTask> Items, int TotalCount)> GetPagedAsync(int pageIndex, int pageSize, string? walletFilter = null, CancellationToken ct = default);
    
    //Thêm một Entity WorkTask vào DbContext 
    //Chưa thực sự ghi xuống Database cho đến khi gọi SaveChangesAsync
    Task AddAsync(WorkTask task, CancellationToken ct = default);
    Task SaveChangesAsync(CancellationToken ct = default);
}
