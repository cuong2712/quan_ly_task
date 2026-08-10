using System;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using project_CRUD.DTOs;
using project_CRUD.Services;

namespace project_CRUD.Controllers
{
    [Route("api/admin")]
    [ApiController]
    [Authorize(Roles = "Admin,admin,ADMIN")]
    public class AdminController : ControllerBase
    {
        private readonly IUserService _userService;
        private readonly IDepartmentService _departmentService;

        // Khởi tạo controller và inject các service cần thiết cho admin.
        public AdminController(IUserService userService, IDepartmentService departmentService)
        {
            _userService = userService;
            _departmentService = departmentService;
        }

        // Lấy ID của admin đang đăng nhập từ claim trong token.
        private bool TryGetCurrentUserId(out int currentAdminId)
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                ?? User.FindFirst("nameid")?.Value
                ?? User.FindFirst("id")?.Value
                ?? User.FindFirst("sub")?.Value;

            return int.TryParse(userIdClaim, out currentAdminId);
        }

        // Lấy danh sách người dùng phân trang để admin quản lý.
        [HttpGet("users")]
        public async Task<IActionResult> GetAllUsers(
            [FromQuery] string? search,
            [FromQuery] int? departmentId,
            [FromQuery] string? role,
            [FromQuery] string? status,
            [FromQuery] int pageNumber = 1,
            [FromQuery] int pageSize = 7)
        {
            if (!TryGetCurrentUserId(out int currentAdminId))
                return Unauthorized(ApiResponse<object>.Fail("Token không hợp lệ.", 401));

            var pagedResult = await _userService.GetUsersPagedAsync(
                search, departmentId, role, status, pageNumber, pageSize, currentAdminId, "Admin");

            return Ok(ApiResponse<PagedResultDto<UserAdminResponseDto>>.Success(pagedResult, "Lấy danh sách người dùng thành công!", 200));
        }

        // Lấy toàn bộ danh sách người dùng (dùng cho dropdown/modal)
        [HttpGet("all-users")]
        public async Task<IActionResult> GetAllUsersList()
        {
            if (!TryGetCurrentUserId(out int currentAdminId))
                return Unauthorized(ApiResponse<object>.Fail("Token không hợp lệ.", 401));

            var users = await _userService.GetAllUsersAsync(currentAdminId, "Admin");
            return Ok(ApiResponse<IEnumerable<UserAdminResponseDto>>.Success(users, "Lấy toàn bộ danh sách người dùng thành công!", 200));
        }

        // Lấy dữ liệu tổng quan cho dashboard admin.
        [HttpGet("dashboard-summary")]
        public async Task<IActionResult> GetDashboardSummary()
        {
            var summary = await _userService.GetDashboardSummaryAsync();
            return Ok(ApiResponse<AdminDashboardDto>.Success(summary, "Lấy tóm tắt dashboard thành công!", 200));
        }

        // Lấy thông tin chi tiết của một người dùng theo ID.
        [HttpGet("users/{id}")]
        public async Task<IActionResult> GetUserById(int id)
        {
            var user = await _userService.GetUserByIdAsync(id);
            if (user == null)
                return NotFound(ApiResponse<object>.Fail("Không tìm thấy người dùng!", 404));

            return Ok(ApiResponse<UserAdminResponseDto>.Success(user, "Lấy thông tin người dùng thành công!", 200));
        }

        // Tạo tài khoản mới cho người dùng từ phía admin.
        [HttpPost("users")]
        public async Task<IActionResult> CreateUser([FromBody] CreateUserByAdminDto dto)
        {
            try
            {
                var user = await _userService.CreateUserAsync(dto);
                return Ok(ApiResponse<object>.Success(new { user.Id, user.Username, user.Role }, "Tạo người dùng thành công!", 200));
            }
            catch (ArgumentException ex)
            {
                return Ok(ApiResponse<object>.Fail(ex.Message, 400));
            }
            catch (InvalidOperationException ex)
            {
                return Ok(ApiResponse<object>.Fail(ex.Message, 400));
            }
        }
        // Cập nhật thông tin tài khoản của người dùng.
        [HttpPut("users/{id}")]
        public async Task<IActionResult> UpdateUser(int id, [FromBody] UpdateUserByAdminDto dto)
        {
            try
            {
                var updated = await _userService.UpdateUserAsync(id, dto);
                if (!updated)
                    return NotFound(ApiResponse<object>.Fail("Không tìm thấy người dùng hoặc không thể cập nhật Admin.", 404));

                return Ok(ApiResponse<object>.Success(null, "Cập nhật người dùng thành công!", 200));
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ApiResponse<object>.Fail(ex.Message, 400));
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ApiResponse<object>.Fail(ex.Message, 400));
            }
        }

        // Bật hoặc tắt trạng thái hoạt động của một tài khoản.
        [HttpPatch("users/{id}/toggle-status")]
        public async Task<IActionResult> ToggleUserStatus(int id)
        {
            if (!await _userService.ToggleUserStatusAsync(id))
                return NotFound(ApiResponse<object>.Fail("Không tìm thấy người dùng hoặc không thể thay đổi trạng thái.", 404));

            return Ok(ApiResponse<object>.Success(null, "Đã thay đổi trạng thái tài khoản!", 200));
        }

        // Đặt lại mật khẩu cho một người dùng.
        [HttpPost("users/{id}/reset-password")]
        public async Task<IActionResult> ResetPassword(int id, [FromBody] ResetPasswordDto dto)
        {
            if (!await _userService.ResetUserPasswordAsync(id, dto.NewPassword))
                return NotFound(ApiResponse<object>.Fail("Không tìm thấy người dùng!", 404));

            return Ok(ApiResponse<object>.Success(null, "Đã đặt lại mật khẩu thành công!", 200));
        }

        // Xóa một người dùng khỏi hệ thống nếu được phép.
        [HttpDelete("users/{id}")]
        public async Task<IActionResult> DeleteUser(int id)
        {
            if (!TryGetCurrentUserId(out int currentAdminId))
                return Unauthorized(ApiResponse<object>.Fail("Token không hợp lệ.", 401));

            if (!await _userService.DeleteUserAsync(id, currentAdminId))
                return BadRequest(ApiResponse<object>.Fail("Không thể xóa người dùng. Có thể bạn đang cố gắng xóa Admin hoặc chính mình.", 400));

            return Ok(ApiResponse<object>.Success(null, "Xóa người dùng thành công!", 200));
        }

        // Lấy danh sách phòng ban trong hệ thống.
        [HttpGet("departments")]
        public async Task<IActionResult> GetDepartments()
        {
            var departments = await _departmentService.GetDepartmentsAsync();
            return Ok(ApiResponse<IEnumerable<DepartmentResponseDto>>.Success(departments, "Lấy danh sách phòng ban thành công!", 200));
        }

        // Lấy thông tin chi tiết của một phòng ban theo ID.
        [HttpGet("departments/{id}")]
        public async Task<IActionResult> GetDepartmentById(int id)
        {
            var department = await _departmentService.GetDepartmentByIdAsync(id);
            if (department == null)
                return NotFound(ApiResponse<object>.Fail("Không tìm thấy phòng ban!", 404));

            return Ok(ApiResponse<DepartmentResponseDto>.Success(department, "Lấy thông tin phòng ban thành công!", 200));
        }

        // Tạo một phòng ban mới.
        [HttpPost("departments")]
        public async Task<IActionResult> CreateDepartment([FromBody] DepartmentDto dto)
        {
            try
            {
                var dept = await _departmentService.CreateDepartmentAsync(dto);
                return Ok(ApiResponse<object>.Success(new { dept.Id, dept.Name, dept.Description }, "Tạo phòng ban thành công!", 200));
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ApiResponse<object>.Fail(ex.Message, 400));
            }
        }

        // Cập nhật thông tin phòng ban hiện có.
        [HttpPut("departments/{id}")]
        public async Task<IActionResult> UpdateDepartment(int id, [FromBody] DepartmentDto dto)
        {
            if (!await _departmentService.UpdateDepartmentAsync(id, dto))
                return NotFound(ApiResponse<object>.Fail("Không tìm thấy phòng ban!", 404));

            return Ok(ApiResponse<object>.Success(null, "Cập nhật phòng ban thành công!", 200));
        }

        // Xóa một phòng ban khỏi hệ thống.
        [HttpDelete("departments/{id}")]
        public async Task<IActionResult> DeleteDepartment(int id)
        {
            if (!await _departmentService.DeleteDepartmentAsync(id))
                return NotFound(ApiResponse<object>.Fail("Không tìm thấy phòng ban!", 404));

            return Ok(ApiResponse<object>.Success(null, "Xóa phòng ban thành công!", 200));
        }
    }
}
