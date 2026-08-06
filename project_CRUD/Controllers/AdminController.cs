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
    [Authorize(Roles = "Admin")]
    public class AdminController : ControllerBase
    {
        private readonly IUserService _userService;
        private readonly IDepartmentService _departmentService;

        public AdminController(IUserService userService, IDepartmentService departmentService)
        {
            _userService = userService;
            _departmentService = departmentService;
        }

        private bool TryGetCurrentUserId(out int currentAdminId)
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                ?? User.FindFirst("id")?.Value
                ?? User.FindFirst("sub")?.Value;

            return int.TryParse(userIdClaim, out currentAdminId);
        }

        [HttpGet("users")]
        public async Task<IActionResult> GetAllUsers()
        {
            if (!TryGetCurrentUserId(out int currentAdminId))
                return Unauthorized(ApiResponse<object>.Fail("Token không hợp lệ.", 401));

            var users = await _userService.GetAllUsersAsync(currentAdminId, "Admin");
            return Ok(ApiResponse<IEnumerable<UserAdminResponseDto>>.Success(users, "Lấy danh sách người dùng thành công!", 200));
        }

        [HttpGet("dashboard-summary")]
        public async Task<IActionResult> GetDashboardSummary()
        {
            var summary = await _userService.GetDashboardSummaryAsync();
            return Ok(ApiResponse<AdminDashboardDto>.Success(summary, "Lấy tóm tắt dashboard thành công!", 200));
        }

        [HttpGet("users/{id}")]
        public async Task<IActionResult> GetUserById(int id)
        {
            var user = await _userService.GetUserByIdAsync(id);
            if (user == null)
                return NotFound(ApiResponse<object>.Fail("Không tìm thấy người dùng!", 404));

            return Ok(ApiResponse<UserAdminResponseDto>.Success(user, "Lấy thông tin người dùng thành công!", 200));
        }

        [HttpPost("users")]
        public async Task<IActionResult> CreateUser([FromBody] CreateUserByAdminDto dto)
        {
            try
            {
                var user = await _userService.CreateUserAsync(dto);
                return Ok(ApiResponse<object>.Success(new { user.Id, user.Username, user.Role }, "Tạo tài khoản thành công!", 200));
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

        [HttpPatch("users/{id}/toggle-status")]
        public async Task<IActionResult> ToggleUserStatus(int id)
        {
            if (!await _userService.ToggleUserStatusAsync(id))
                return NotFound(ApiResponse<object>.Fail("Không tìm thấy người dùng hoặc không thể thay đổi trạng thái.", 404));

            return Ok(ApiResponse<object>.Success(null, "Đã thay đổi trạng thái tài khoản!", 200));
        }

        [HttpPost("users/{id}/reset-password")]
        public async Task<IActionResult> ResetPassword(int id, [FromBody] ResetPasswordDto dto)
        {
            if (!await _userService.ResetUserPasswordAsync(id, dto.NewPassword))
                return NotFound(ApiResponse<object>.Fail("Không tìm thấy người dùng!", 404));

            return Ok(ApiResponse<object>.Success(null, "Đã đặt lại mật khẩu thành công!", 200));
        }

        [HttpDelete("users/{id}")]
        public async Task<IActionResult> DeleteUser(int id)
        {
            if (!TryGetCurrentUserId(out int currentAdminId))
                return Unauthorized(ApiResponse<object>.Fail("Token không hợp lệ.", 401));

            if (!await _userService.DeleteUserAsync(id, currentAdminId))
                return BadRequest(ApiResponse<object>.Fail("Không thể xóa người dùng. Có thể bạn đang cố gắng xóa Admin hoặc chính mình.", 400));

            return Ok(ApiResponse<object>.Success(null, "Xóa người dùng thành công!", 200));
        }

        [HttpGet("departments")]
        public async Task<IActionResult> GetDepartments()
        {
            var departments = await _departmentService.GetDepartmentsAsync();
            return Ok(ApiResponse<IEnumerable<DepartmentResponseDto>>.Success(departments, "Lấy danh sách phòng ban thành công!", 200));
        }

        [HttpGet("departments/{id}")]
        public async Task<IActionResult> GetDepartmentById(int id)
        {
            var department = await _departmentService.GetDepartmentByIdAsync(id);
            if (department == null)
                return NotFound(ApiResponse<object>.Fail("Không tìm thấy phòng ban!", 404));

            return Ok(ApiResponse<DepartmentResponseDto>.Success(department, "Lấy thông tin phòng ban thành công!", 200));
        }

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

        [HttpPut("departments/{id}")]
        public async Task<IActionResult> UpdateDepartment(int id, [FromBody] DepartmentDto dto)
        {
            if (!await _departmentService.UpdateDepartmentAsync(id, dto))
                return NotFound(ApiResponse<object>.Fail("Không tìm thấy phòng ban!", 404));

            return Ok(ApiResponse<object>.Success(null, "Cập nhật phòng ban thành công!", 200));
        }

        [HttpDelete("departments/{id}")]
        public async Task<IActionResult> DeleteDepartment(int id)
        {
            if (!await _departmentService.DeleteDepartmentAsync(id))
                return NotFound(ApiResponse<object>.Fail("Không tìm thấy phòng ban!", 404));

            return Ok(ApiResponse<object>.Success(null, "Xóa phòng ban thành công!", 200));
        }
    }
}
