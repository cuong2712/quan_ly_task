using project_CRUD.DTOs;
using project_CRUD.Models;

namespace project_CRUD.Services
{
    public interface IUserService
    {
        Task<IEnumerable<UserAdminResponseDto>> GetAllUsersAsync(int currentUserId, string currentUserRole);
        Task<PagedResultDto<UserAdminResponseDto>> GetUsersPagedAsync(
            string? search,
            int? departmentId,
            string? role,
            string? status,
            int pageNumber,
            int pageSize,
            int currentUserId,
            string currentUserRole);
        Task<UserAdminResponseDto?> GetUserByIdAsync(int id);
        Task<User> CreateUserAsync(CreateUserByAdminDto dto);
        Task<bool> UpdateUserAsync(int id, UpdateUserByAdminDto dto);
        Task<bool> ToggleUserStatusAsync(int id);
        Task<bool> ResetUserPasswordAsync(int id, string newPassword);
        Task<bool> DeleteUserAsync(int id, int currentAdminId);

        // Lấy số liệu tóm tắt cho dashboard Admin
        Task<AdminDashboardDto> GetDashboardSummaryAsync();
    }
}
