using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace project_CRUD.Migrations
{
    /// <inheritdoc />
    public partial class RemoveDeterministicSeeds : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
DELETE FROM ""Tasks""
WHERE ""Id"" = 96;

DELETE FROM ""Users""
WHERE ""Id"" = 1
  AND NOT EXISTS (SELECT 1 FROM ""ChatMessages"" WHERE ""SenderId"" = 1 OR ""ReceiverId"" = 1);
");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.InsertData(
                table: "Users",
                columns: new[] { "Id", "CreatedAt", "DepartmentId", "IsActive", "ManagerId", "Password", "Role", "UpdatedAt", "Username" },
                values: new object[] { 1, new DateTime(2026, 7, 30, 4, 29, 11, 683, DateTimeKind.Unspecified).AddTicks(2690), null, true, null, "admin123", "Admin", null, "Admin" });

            migrationBuilder.InsertData(
                table: "Tasks",
                columns: new[] { "Id", "CreatedAt", "Description", "DueDate", "Feedback", "Priority", "ReviewedAt", "StartDate", "Status", "SubmissionNote", "SubmissionUrl", "SubmittedAt", "Title", "UpdatedAt", "UserId" },
                values: new object[] { 96, new DateTime(2026, 7, 30, 4, 29, 11, 689, DateTimeKind.Unspecified).AddTicks(716), "Seeded task for debugging status/submit endpoints", new DateTime(2026, 8, 2, 4, 29, 11, 689, DateTimeKind.Unspecified).AddTicks(286), null, "Medium", null, new DateTime(2026, 7, 30, 4, 29, 11, 689, DateTimeKind.Unspecified).AddTicks(250), "To Do", null, null, null, "Sample seeded task", null, 1 });
        }
    }
}
