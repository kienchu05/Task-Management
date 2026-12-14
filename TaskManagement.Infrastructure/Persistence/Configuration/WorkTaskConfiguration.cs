using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TaskManagement.Domain.Entities;

namespace TaskManagement.Infrastructure.Persistence.Configuration;

public class WorkTaskConfiguration : IEntityTypeConfiguration<WorkTask>
{
    public void Configure(EntityTypeBuilder<WorkTask> builder)
    {
        builder.ToTable("work_tasks");

        builder.HasKey(x => x.Id);

        builder.Property(x => x.Code)
            .HasMaxLength(50)
            .IsRequired();

        // Đánh Index Unique cho mã công việc (chỉ tính các bản ghi chưa xóa mềm)
        builder.HasIndex(x => x.Code)
            .IsUnique()
            .HasFilter("\"IsDeleted\" = false");

        builder.Property(x => x.Title)
            .HasMaxLength(250)
            .IsRequired();

        builder.Property(x => x.CreatorWallet)
            .HasMaxLength(42)
            .IsRequired();

        builder.Property(x => x.AssigneeWallet)
            .HasMaxLength(42);

        builder.Property(x => x.DataHash)
            .HasMaxLength(66)
            .IsRequired();

        builder.Property(x => x.LastTransactionHash)
            .HasMaxLength(66);

        builder.Property(x => x.RejectReason)
            .HasMaxLength(1000);

        // Bộ lọc tự động bỏ qua các bản ghi đã xóa mềm (Global Query Filter)
        builder.HasQueryFilter(x => !x.IsDeleted);

        // Quan hệ 1-Nhiều với bảng lịch sử AuditLogs
        builder.HasMany(x => x.AuditLogs)
            .WithOne()
            .HasForeignKey(x => x.WorkTaskId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}