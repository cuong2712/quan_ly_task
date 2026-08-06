using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace project_CRUD.Migrations
{
    /// <inheritdoc />
    public partial class AddCreatedColumnsToExisting : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Add CreatedAt and UpdatedAt columns to existing tables if they don't exist
            migrationBuilder.Sql(@"
DO $$
BEGIN
    ALTER TABLE ""Departments"" ADD COLUMN IF NOT EXISTS ""CreatedAt"" timestamp without time zone NOT NULL DEFAULT TIMESTAMP '2026-07-30T04:29:11';
    ALTER TABLE ""Departments"" ADD COLUMN IF NOT EXISTS ""UpdatedAt"" timestamp without time zone;

    ALTER TABLE ""ChatMessages"" ADD COLUMN IF NOT EXISTS ""CreatedAt"" timestamp without time zone NOT NULL DEFAULT TIMESTAMP '2026-07-30T04:29:11';
    ALTER TABLE ""ChatMessages"" ADD COLUMN IF NOT EXISTS ""UpdatedAt"" timestamp without time zone;

    ALTER TABLE ""Tasks"" ADD COLUMN IF NOT EXISTS ""CreatedAt"" timestamp without time zone NOT NULL DEFAULT TIMESTAMP '2026-07-30T04:29:11';
    ALTER TABLE ""Tasks"" ADD COLUMN IF NOT EXISTS ""UpdatedAt"" timestamp without time zone;

    ALTER TABLE ""Users"" ADD COLUMN IF NOT EXISTS ""CreatedAt"" timestamp without time zone NOT NULL DEFAULT TIMESTAMP '2026-07-30T04:29:11';
    ALTER TABLE ""Users"" ADD COLUMN IF NOT EXISTS ""UpdatedAt"" timestamp without time zone;
END
$$;");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(name: "CreatedAt", table: "Departments");
            migrationBuilder.DropColumn(name: "UpdatedAt", table: "Departments");

            migrationBuilder.DropColumn(name: "CreatedAt", table: "ChatMessages");
            migrationBuilder.DropColumn(name: "UpdatedAt", table: "ChatMessages");

            migrationBuilder.DropColumn(name: "CreatedAt", table: "Tasks");
            migrationBuilder.DropColumn(name: "UpdatedAt", table: "Tasks");

            migrationBuilder.DropColumn(name: "CreatedAt", table: "Users");
            migrationBuilder.DropColumn(name: "UpdatedAt", table: "Users");
        }
    }
}
