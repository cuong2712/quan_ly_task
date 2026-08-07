using System.ComponentModel.DataAnnotations;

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
        [Required(ErrorMessage = "Tên đăng nhập không được để trống.")]
        [StringLength(50, ErrorMessage = "Tên đăng nhập không được vượt quá 50 ký tự.")]
        public string Username { get; set; } = string.Empty;

        [Required(ErrorMessage = "Mật khẩu không được để trống.")]
        [MinLength(6, ErrorMessage = "Mật khẩu phải chứa ít nhất 6 ký tự.")]
        public string Password { get; set; } = string.Empty;

        public string Role { get; set; } = "Employee"; // "Admin", "Manager", "Employee"

        [Required(ErrorMessage = "Vui lòng chọn phòng ban cho tài khoản.")]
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
        public int? ManagerId { get; set; }
        public string? ManagerName { get; set; }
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