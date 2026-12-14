using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TaskManagement.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddRejectReason : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "RejectReason",
                table: "work_tasks",
                type: "character varying(1000)",
                maxLength: 1000,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "RejectReason",
                table: "work_tasks");
        }
    }
}
//dotnet ef database update -p TaskManagement.Infrastructure -s TaskManagement.Host
//-p TaskManagement.Infrastructure: Project chứa AppDbContext và thư mục Migrations.
//-s TaskManagement.Host: Startup project chứa appsettings.json (có chuỗi kết nối PostgreSQL).