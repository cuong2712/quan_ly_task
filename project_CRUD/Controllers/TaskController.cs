using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using project_CRUD.DTOs;
using project_CRUD.Hubs;
using project_CRUD.Services;

namespace project_CRUD.Controllers
{
    [Route("api/tasks")]
    [Authorize]
    [ApiController]
    public class TaskController : ControllerBase
    {
        private readonly ITaskService _taskService;
        private readonly IHubContext<TaskHub> _hubContext;

        public TaskController(ITaskService taskService, IHubContext<TaskHub> hubContext)
        {
            _taskService = taskService;
            _hubContext = hubContext;
        }

        // ?? Helper lấy User ID an toàn  Claim JWT
        private bool TryGetCurrentUserId(out int currentUserId)
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                           ?? User.FindFirst("id")?.Value
                           ?? User.FindFirst("sub")?.Value;

            if (int.TryParse(userIdClaim, out currentUserId) && currentUserId > 0)
                return true;

            currentUserId = 0;
            return false;
        }

        // ?? Helper lấy Role  Claim JWT
        private string GetCurrentUserRole()
        {
            return User.FindFirst(ClaimTypes.Role)?.Value
                ?? User.FindFirst("role")?.Value
                ?? User.FindFirst("Role")?.Value
                ?? "Employee";
        }

        // 1. GET /api/tasks (Lấy danh sách task)
        [HttpGet]
        public async Task<ActionResult<ApiResponse<PagedResultDto<TaskResponseDto>>>> GetTasks(
            [FromQuery] string? status,
            [FromQuery] string? priority,
            [FromQuery] int? targetUserId,
            [FromQuery] int pageNumber = 1,
            [FromQuery] int pageSize = 10)
        {
            if (!TryGetCurrentUserId(out int currentUserId)) return Unauthorized(ApiResponse<object?>.Fail("Token không hợp lệ.", 401, null));
            string role = GetCurrentUserRole();

            var result = await _taskService.GetAllTasksAsync(status, priority, targetUserId, pageNumber, pageSize, currentUserId, role);
            return Ok(ApiResponse<PagedResultDto<TaskResponseDto>>.Success(result, "Lấy danh sách công việc thành công", 200));
        }

        // GET /api/tasks/{id} (Lấy chi tiết Task theo ID)
        [HttpGet("{id}")]
        public async Task<ActionResult<ApiResponse<TaskResponseDto>>> GetTaskById(int id)
        {
            if (!TryGetCurrentUserId(out int currentUserId)) return Unauthorized(ApiResponse<object?>.Fail("Token không hợp lệ.", 401, null));
            string role = GetCurrentUserRole();

            var task = await _taskService.GetTaskByIdAsync(id, currentUserId, role);
            if (task == null)
            {
                return NotFound(ApiResponse<TaskResponseDto>.Fail("Không tìm thấy công việc hoặc bạn không có quyền xem.", 404, null));
            }

            return Ok(ApiResponse<TaskResponseDto>.Success(task, "Lấy thông tin công việc thành công", 200));
        }

        // 2. POST /api/tasks (Tạo & Giao task mới)
        [HttpPost]
        public async Task<ActionResult<ApiResponse<TaskResponseDto>>> CreateTask([FromBody] TaskCreateDto taskCreateDto)
        {
            try
            {
                if (!TryGetCurrentUserId(out int currentUserId)) return Unauthorized(ApiResponse<object?>.Fail("Token không hợp lệ.", 401, null));
                string role = GetCurrentUserRole();

                var createdTask = await _taskService.CreateTaskAsync(taskCreateDto, currentUserId, role);
                if (createdTask == null)
                {
                    return BadRequest(ApiResponse<object?>.Fail("Không thể tạo công việc, vui lòng kiểm tra lại thông tin.", 400, null));
                }

                await _hubContext.Clients.All.SendAsync("TaskAssigned", createdTask);

                return StatusCode(201, ApiResponse<TaskResponseDto>.Success(createdTask, "Tạo công việc thành công", 201));
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ApiResponse<object?>.Fail(ex.Message, 400, null));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponse<object?>.Fail($"Lỗi hệ thống: {ex.Message}", 500, null));
            }
        }

        // 3. PUT /api/tasks/{id} (Cập nhật task)
        [HttpPut("{id}")]
        public async Task<ActionResult<ApiResponse<object?>>> UpdateTask(int id, [FromBody] TaskUpdateDto taskUpdateDto)
        {
            try
            {
                if (!TryGetCurrentUserId(out int currentUserId)) return Unauthorized(ApiResponse<object?>.Fail("TOken không hợp lệ.", 401, null));
                string role = GetCurrentUserRole();

                var result = await _taskService.UpdateTaskAsync(id, taskUpdateDto, currentUserId, role);
                if (!result)
                {
                    return NotFound(ApiResponse<object?>.Fail("KHông tìm thấy công việc cập nhật hoặc bạn không có quyền.", 404, null));
                }

                var updateData = new
                {
                    id = id,
                    title = taskUpdateDto.Title,
                    description = taskUpdateDto.Description,
                    status = taskUpdateDto.Status,
                    priority = taskUpdateDto.Priority,
                    userId = taskUpdateDto.UserId,
                    dueDate = taskUpdateDto.DueDate
                };

                await _hubContext.Clients.All.SendAsync("TaskStatusUpdated", updateData);

                return Ok(ApiResponse<object?>.Success(null, "Cập nhật thành công", 200));
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ApiResponse<object?>.Fail(ex.Message, 400, null));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponse<object?>.Fail($"Lỗi hệ thống: {ex.Message}", 500, null));
            }
        }

        // 4. POST /api/tasks/{id}/submit (Nộp task)
        [HttpPost("{id}/submit")]
        public async Task<ActionResult<ApiResponse<object?>>> SubmitTask(int id, [FromBody] SubmitTaskDto dto)
        {
            try
            {
                if (!TryGetCurrentUserId(out int currentUserId)) return Unauthorized(ApiResponse<object?>.Fail("Token không hợp lệ.", 401, null));
                if (currentUserId == 0)
                {
                    return Unauthorized(ApiResponse<object?>.Fail("Token không hợp lệ.", 401, null));
                }

                if (dto == null || string.IsNullOrWhiteSpace(dto.SubmissionNote))
                {
                    return BadRequest(ApiResponse<object?>.Fail("Vui Lòng nhập nội dung báo cáo.", 400, null));
                }

                var result = await _taskService.SubmitTaskAsync(id, dto, currentUserId);
                if (!result)
                {
                    return BadRequest(ApiResponse<object?>.Fail("KHông tìm thấy task hoặc bạn không có quyền nộp task này.", 400, null));
                }

                var submitData = new
                {
                    id = id,
                    status = "Submitted",
                    submittedBy = currentUserId,
                    submissionNote = dto.SubmissionNote,
                    submissionUrl = dto.SubmissionUrl
                };

                await _hubContext.Clients.All.SendAsync("TaskSubmitted", submitData);
                await _hubContext.Clients.All.SendAsync("TaskStatusUpdated", submitData);

                return Ok(ApiResponse<object?>.Success(null, "Nộp Task thành công đang chờ quản lý phê duyệt.", 200));
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ApiResponse<object?>.Fail(ex.Message, 400, null));
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[ERROR SubmitTask]: {ex.Message}");
                string detailMessage = ex.InnerException != null ? ex.InnerException.Message : ex.Message;
                return StatusCode(500, ApiResponse<object?>.Fail($"L?i h? th?ng: {detailMessage}", 500, null));
            }
        }

        // 4b. POST /api/tasks/{id}/request-revision (Yêu cầu sửa bài)
        [HttpPost("{id}/request-revision")]
        public async Task<ActionResult<ApiResponse<object?>>> RequestRevision(int id, [FromBody] TaskRequestRevisionDto dto)
        {
            try
            {
                if (!TryGetCurrentUserId(out int currentUserId)) return Unauthorized(ApiResponse<object?>.Fail("Token không hợp lệ.", 401, null));
                string role = GetCurrentUserRole();

                if (dto == null || string.IsNullOrWhiteSpace(dto.Feedback))
                {
                    return BadRequest(ApiResponse<object?>.Fail("Vui lòng nhập nội dung yêu cầu sửa.", 400, null));
                }

                var result = await _taskService.RequestRevisionAsync(id, dto.Feedback, currentUserId, role);
                if (!result)
                {
                    return BadRequest(ApiResponse<object?>.Fail("Không tìm thấy Task hoặc bạn không có quyền yêu cầu sửa.", 400, null));
                }

                var revisionData = new
                {
                    id = id,
                    status = "RevisionRequested",
                    feedback = dto?.Feedback,
                    reviewedBy = currentUserId
                };

                await _hubContext.Clients.All.SendAsync("TaskStatusUpdated", revisionData);

                return Ok(ApiResponse<object?>.Success(null, "Gửi yêu cầu chỉnh sửa cho nhân viên!", 200));
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ApiResponse<object?>.Fail(ex.Message, 400, null));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponse<object?>.Fail($"Lỗi hệ thống: {ex.Message}", 500, null));
            }
        }

        // 4c. POST /api/tasks/{id}/approve (Phê duyệt công việc)
        [HttpPost("{id}/approve")]
        public async Task<ActionResult<ApiResponse<object?>>> ApproveTask(int id)
        {
            try
            {
                if (!TryGetCurrentUserId(out int currentUserId)) return Unauthorized(ApiResponse<object?>.Fail("X�c th?c th?t b?i. Token kh�ng h?p l?.", 401, null));
                string role = GetCurrentUserRole();

                var result = await _taskService.ApproveTaskAsync(id, currentUserId, role);
                if (!result)
                {
                    return BadRequest(ApiResponse<object?>.Fail("Không tìm thấy task hoặc bạn không có quyền phê duyệt.", 400, null));
                }

                var approveData = new
                {
                    id = id,
                    status = "Done",
                    approvedBy = currentUserId
                };

                await _hubContext.Clients.All.SendAsync("TaskApproved", approveData);
                await _hubContext.Clients.All.SendAsync("TaskStatusUpdated", approveData);

                return Ok(ApiResponse<object?>.Success(null, "Phê duyệt hoàn thành công việc!", 200));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponse<object?>.Fail($"Lỗi hệ thống: {ex.Message}", 500, null));
            }
        }

        // ?? 5. PATCH /api/tasks/{id}/status (Cập nhật trạng thái)
        [HttpPatch("{id}/status")]
        public async Task<ActionResult<ApiResponse<object?>>> UpdateTaskStatus(int id, [FromBody] StatusUpdateDto dto)
        {
            try
            {
                if (dto == null || string.IsNullOrWhiteSpace(dto.Status))
                {
                    return BadRequest(ApiResponse<object?>.Fail("Trạng thái công việc không được để trống.", 400, null));
                }

                if (!TryGetCurrentUserId(out int currentUserId)) return Unauthorized(ApiResponse<object?>.Fail("Xác thực. Token không hợp lệ.", 401, null));
                string role = GetCurrentUserRole();

                var result = await _taskService.UpdateStatusAsync(id, dto.Status, currentUserId, role);
                if (!result)
                {
                    return NotFound(ApiResponse<object?>.Fail("Không tìm thấy công việc hoặc bạn không có quyền.", 404, null));
                }

                var statusData = new { id = id, status = dto.Status };

                await _hubContext.Clients.All.SendAsync("TaskStatusUpdated", statusData);

                return Ok(ApiResponse<object?>.Success(null, "Cập nhật trạng thái thành công", 200));
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[ERROR UpdateTaskStatus]: {ex.Message}");
                string detailMessage = ex.InnerException != null ? ex.InnerException.Message : ex.Message;
                return StatusCode(500, ApiResponse<object?>.Fail($"Lỗi hệ thống: {detailMessage}", 500, null));
            }
        }

        // 6. DELETE /api/tasks/{id} (Xóa task)
        [HttpDelete("{id}")]
        public async Task<ActionResult<ApiResponse<object?>>> DeleteTask(int id)
        {
            try
            {
                if (!TryGetCurrentUserId(out int currentUserId)) return Unauthorized(ApiResponse<object?>.Fail(". Token không hợp lệ.", 401, null));
                string role = GetCurrentUserRole();

                var result = await _taskService.DeleteTaskAsync(id, currentUserId, role);
                if (!result)
                {
                    return NotFound(ApiResponse<object?>.Fail("KHông tìm thấy công việc hoặc bạn không có quyền truy cập.", 404, null));
                }

                await _hubContext.Clients.All.SendAsync("TaskDeleted", id);

                return Ok(ApiResponse<object?>.Success(null, "Xóa công việc thành công", 200));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponse<object?>.Fail($"Lỗi hệ thống: {ex.Message}", 500, null));
            }
        }

        // 7. PATCH /api/tasks/{id}/dates 
        [HttpPatch("{id}/dates")]
        public async Task<ActionResult<ApiResponse<object?>>> UpdateTaskDates(int id, [FromBody] TaskDateUpdateDto dto)
        {
            try
            {
                if (dto == null)
                {
                    return BadRequest(ApiResponse<object?>.Fail("Yêu cầu cập nhật thời gian không hợp lệ.", 400, null));
                }

                if (!TryGetCurrentUserId(out int currentUserId)) return Unauthorized(ApiResponse<object?>.Fail("Xác thực thất bại. Token không hợp lệ.", 401, null));
                string role = GetCurrentUserRole();

                var result = await _taskService.UpdateTaskDatesAsync(id, dto.StartDate, dto.DueDate, currentUserId, role);
                if (!result)
                {
                    return NotFound(ApiResponse<object?>.Fail("KHông tìm thấy công việc hoặc bạn không có quyền truy cập", 404, null));
                }

                await _hubContext.Clients.All.SendAsync("TaskStatusUpdated", new { id = id, startDate = dto.StartDate, dueDate = dto.DueDate });

                return Ok(ApiResponse<object?>.Success(null, "Cập nhật thời gian thành công", 200));
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ApiResponse<object?>.Fail(ex.Message, 400, null));
            }
            catch (Exception ex)
            {
                return StatusCode(500, ApiResponse<object?>.Fail($"Lỗi hệ thống: {ex.Message}", 500, null));
            }
        }

        // 8. GET /api/tasks/user/{userId} (Lấy task theo User ID)
        [HttpGet("user/{userId}")]
        public async Task<ActionResult<ApiResponse<IEnumerable<TaskResponseDto>>>> GetTasksByUser(int userId)
        {
            if (!TryGetCurrentUserId(out int currentUserId)) return Unauthorized(ApiResponse<object?>.Fail("Token không hợp lệ.", 401, null));
            string role = GetCurrentUserRole();

            var tasks = await _taskService.GetTasksByUserIdAsync(userId, currentUserId, role);

            if (tasks == null)
            {
                return StatusCode(403, ApiResponse<object?>.Fail("Bạn không có quyền xem công việc của người khác.", 403, null));
            }

            string message = $"Lấy danh sách công việc của {userId} Thành công. Tổng số: {tasks.Count()} task.";
            return Ok(ApiResponse<IEnumerable<TaskResponseDto>>.Success(tasks, message, 200));
        }
    }
}
