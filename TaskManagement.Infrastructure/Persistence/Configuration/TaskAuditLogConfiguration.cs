using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TaskManagement.Domain.Entities;

namespace TaskManagement.Infrastructure.Persistence.Configuration;

public class TaskAuditLogConfiguration : IEntityTypeConfiguration<TaskAuditLog>
{
    public void Configure(EntityTypeBuilder<TaskAuditLog> builder)
    {
        builder.ToTable("task_audit_logs");

        builder.HasKey(x => x.Id);

        builder.Property(x => x.DataHash)
            .HasMaxLength(66)
            .IsRequired();

        builder.Property(x => x.TransactionHash)
            .HasMaxLength(66)
            .IsRequired();

        builder.Property(x => x.ActorWallet)
            .HasMaxLength(42)
            .IsRequired();

        builder.HasIndex(x => x.WorkTaskId);
    }
}