namespace project_CRUD.DTOs
{
    // 1. DTO Trả về thông tin chi tiết User cho Admin
    public class UserAdminResponseDto
    {
        public int Id { get; set; }
        public string Username { get; set; } = string.Empty;
        public string Role { get; set; } = string.Empty;
        public bool IsActive { get; set; }
        public int? DepartmentId { get; set; }
        public string? DepartmentName { get; set; }
        public int? ManagerId { get; set; }
        public string? ManagerName { get; set; }
    }

    // 2. DTO Tạo User mới từ trang Admin
    public class CreateUserByAdminDto
    {
        public string Username { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
        public string Role { get; set; } = "Employee"; // "Admin", "Manager", "Employee"
        public int? DepartmentId { get; set; }
        public int? ManagerId { get; set; }
    }

    // 3. DTO Cập nhật User (Phân vai trò, gán Manager, gán Phòng ban)
    public class UpdateUserByAdminDto
    {
        public string Role { get; set; } = "Employee";
        public int? DepartmentId { get; set; }
        public int? ManagerId { get; set; }
        public bool IsActive { get; set; } = true;
    }

    // 4. DTO Reset mật khẩu
    public class ResetPasswordDto
    {
        public string NewPassword { get; set; } = string.Empty;
    }

    // 5. DTO Tạo / Cập nhật Phòng ban
    public class DepartmentDto
    {
        public string Name { get; set; } = string.Empty;
        public string? Description { get; set; }
    }

    // 6. DTO Trả về thông tin Phòng ban
    public class DepartmentResponseDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? Description { get; set; }
        public DateTime CreatedAt { get; set; }
        public int MemberCount { get; set; }
    }

    // DTO cho dashboard tóm tắt (Admin)
    public class AdminDashboardDto
    {
        public int TotalUsers { get; set; }
        public int TotalAdmins { get; set; }
        public int TotalManagers { get; set; }
        public int TotalEmployees { get; set; }
        public int ActiveAccounts { get; set; }
        public int LockedAccounts { get; set; }
    }
}