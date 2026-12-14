using Microsoft.EntityFrameworkCore;
using TaskManagement.Application.Interfaces;
using TaskManagement.Domain.Entities;

namespace TaskManagement.Infrastructure.Persistence.Repository;

public class WorkTaskRepository(AppDbContext dbContext) : IWorkTaskRepository
{
    public async Task<WorkTask?> GetByIdAsync(Guid id, bool includeAuditLogs = false, CancellationToken ct = default)
    {
        IQueryable<WorkTask> query = dbContext.WorkTasks;

        if (includeAuditLogs)
        {
            query = query.Include(x => x.AuditLogs);
        }

        return await query.FirstOrDefaultAsync(x => x.Id == id, ct);
    }

    public async Task<bool> ExistsByCodeAsync(string code, CancellationToken ct = default)
    {
        var normalizedCode = code.Trim().ToUpperInvariant();
        return await dbContext.WorkTasks.AnyAsync(x => x.Code == normalizedCode, ct);
    }

    public async Task<(IReadOnlyList<WorkTask> Items, int TotalCount)> GetPagedAsync(
        int pageIndex,
        int pageSize,
        string? walletFilter = null,
        CancellationToken ct = default)
    {
        IQueryable<WorkTask> query = dbContext.WorkTasks.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(walletFilter))
        {
            var wallet = walletFilter.Trim().ToLowerInvariant();
            query = query.Where(x => x.CreatorWallet == wallet || x.AssigneeWallet == wallet);
        }

        var totalCount = await query.CountAsync(ct);

        var items = await query
            .OrderByDescending(x => x.CreatedAt)
            .Skip((pageIndex - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(ct);

        return (items, totalCount);
    }

    public async Task AddAsync(WorkTask task, CancellationToken ct = default)
    {
        await dbContext.WorkTasks.AddAsync(task, ct);
    }

    public async Task SaveChangesAsync(CancellationToken ct = default)
    {
        await dbContext.SaveChangesAsync(ct);
    }
}