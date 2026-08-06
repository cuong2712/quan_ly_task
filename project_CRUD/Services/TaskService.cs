using Microsoft.EntityFrameworkCore;
using project_CRUD.Data;
using project_CRUD.DTOs;
using project_CRUD.Models;

namespace project_CRUD.Services
{
    public class TaskService : ITaskService
    {
        private readonly AppDbContext _context;

        private const string AdminRole = "Admin";
        private const string ManagerRole = "Manager";
        private const string EmployeeRole = "Employee";

        /// <summary>Khởi tạo service với ngữ cảnh truy cập cơ sở dữ liệu.</summary>
        public TaskService(AppDbContext context)
        {
            _context = context;
        }

        /// <summary>Kiểm tra role có phải Admin hay không.</summary>
        private static bool IsAdmin(string role) => string.Equals(role, AdminRole, StringComparison.OrdinalIgnoreCase);
        /// <summary>Kiểm tra role có phải Manager hay không.</summary>
        private static bool IsManager(string role) => string.Equals(role, ManagerRole, StringComparison.OrdinalIgnoreCase);
        /// <summary>Kiểm tra role có phải Employee hay không.</summary>
        private static bool IsEmployee(string role) => string.Equals(role, EmployeeRole, StringComparison.OrdinalIgnoreCase);

        /// <summary>Lấy người dùng theo ID để kiểm tra thông tin phòng ban.</summary>
        private async Task<User?> GetUserWithDepartmentAsync(int userId)
        {
            return await _context.Users
                .AsNoTracking()
                .FirstOrDefaultAsync(u => u.Id == userId);
        }

        /// <summary>Lấy role hiện tại của người dùng; mặc định là Employee nếu không tìm thấy.</summary>
        private async Task<string> GetUserRoleAsync(int userId)
        {
            var user = await _context.Users.FindAsync(userId);
            return user?.Role ?? EmployeeRole;
        }

        /// <summary>Trả về thời gian Việt Nam (UTC+7) với DateTimeKind.Unspecified cho cơ sở dữ liệu.</summary>
        private static DateTime GetVietnamTime()
        {
            DateTime utcNow = DateTime.UtcNow;
            DateTime vnNow = utcNow.AddHours(7);
            return DateTime.SpecifyKind(vnNow, DateTimeKind.Unspecified);
        }

        /// <summary>Chuẩn hóa DateTime về DateTimeKind.Unspecified, giữ nguyên giá trị mặc định.</summary>
        private static DateTime EnsureUnspecifiedKind(DateTime dt)
        {
            if (dt == default) return dt;
            return DateTime.SpecifyKind(dt, DateTimeKind.Unspecified);
        }

        /// <summary>Kiểm tra người dùng có tồn tại trong cơ sở dữ liệu không.</summary>
        private async Task<bool> UserExistsAsync(int userId)
            => await _context.Users.AnyAsync(u => u.Id == userId);

        /// <summary>Kiểm tra quyền xem/chỉnh sửa task dựa trên role, người được giao và phòng ban.</summary>
        private async Task<bool> CanAccessTaskAsync(TaskItem task, int currentUserId, string role)
        {
            var dbRole = await GetUserRoleAsync(currentUserId);
            if (IsAdmin(role) || IsAdmin(dbRole))
                return true;

            if (IsManager(role) || IsManager(dbRole))
            {
                var manager = await GetUserWithDepartmentAsync(currentUserId);
                if (manager?.DepartmentId == null)
                    return task.UserId == currentUserId;

                return task.UserId == currentUserId || task.User?.DepartmentId == manager.DepartmentId;
            }

            return task.UserId == currentUserId;
        }

        /// <summary>Kiểm tra người dùng hiện tại có quyền quản lý người dùng đích không.</summary>
        private async Task<bool> CanManageUserAsync(int currentUserId, string role, int targetUserId)
        {
            if (currentUserId == targetUserId) return true;
            if (IsAdmin(role) || IsAdmin(await GetUserRoleAsync(currentUserId))) return true;

            if (IsManager(role) || IsManager(await GetUserRoleAsync(currentUserId)))
            {
                var manager = await GetUserWithDepartmentAsync(currentUserId);
                var target = await GetUserWithDepartmentAsync(targetUserId);
                return manager?.DepartmentId != null
                    && target?.DepartmentId == manager.DepartmentId;
            }

            return false;
        }

        /// <summary>Lấy danh sách task có phân trang, lọc theo trạng thái/độ ưu tiên và áp dụng quyền truy cập.</summary>
        public async Task<PagedResultDto<TaskResponseDto>> GetAllTasksAsync(
            string? status, string? priority, int? targetUserId, int pageNumber, int pageSize, int currentUserId, string role)
        {
            var dbRole = await GetUserRoleAsync(currentUserId);
            bool isAdmin = IsAdmin(role) || IsAdmin(dbRole);
            bool isManager = !isAdmin && (IsManager(role) || IsManager(dbRole));

            IQueryable<TaskItem> query = _context.Tasks.Include(t => t.User);

            if (isAdmin)
            {
                // Admin sees all tasks.
            }
            else if (isManager)
            {
                var manager = await GetUserWithDepartmentAsync(currentUserId);
                if (manager?.DepartmentId.HasValue == true)
                {
                    query = query.Where(t => t.UserId == currentUserId || t.User.DepartmentId == manager.DepartmentId);
                }
                else
                {
                    query = query.Where(t => t.UserId == currentUserId);
                }

                if (targetUserId.HasValue && targetUserId.Value > 0)
                {
                    if (await CanManageUserAsync(currentUserId, role, targetUserId.Value))
                    {
                        query = query.Where(t => t.UserId == targetUserId.Value);
                    }
                    else
                    {
                        query = query.Where(t => false);
                    }
                }
            }
            else
            {
                query = query.Where(t => t.UserId == currentUserId);
            }

            if (!string.IsNullOrEmpty(status))
            {
                string cleanStatus = status.Trim().ToLower();
                query = query.Where(t => t.Status.ToLower() == cleanStatus);
            }

            if (!string.IsNullOrEmpty(priority))
            {
                string cleanPriority = priority.Trim().ToLower();
                query = query.Where(t => t.Priority.ToLower() == cleanPriority);
            }

            int totalCount = await query.CountAsync();
            if (pageNumber < 1) pageNumber = 1;
            if (pageSize < 1) pageSize = 10;

            var items = await query
                .OrderByDescending(t => t.Id)
                .Skip((pageNumber - 1) * pageSize)
                .Take(pageSize)
                .Select(t => new TaskResponseDto
                {
                    Id = t.Id,
                    Title = t.Title,
                    Description = t.Description,
                    Priority = t.Priority,
                    Status = t.Status,
                    StartDate = t.StartDate,
                    DueDate = t.DueDate,
                    UserId = t.UserId,
                    Username = t.User != null ? t.User.Username : null,
                    SubmissionNote = t.SubmissionNote,
                    SubmissionUrl = t.SubmissionUrl,
                    SubmittedAt = t.SubmittedAt,
                    Feedback = t.Feedback,
                    ReviewedAt = t.ReviewedAt
                })
                .ToListAsync();

            return new PagedResultDto<TaskResponseDto>
            {
                Items = items,
                TotalCount = totalCount,
                PageNumber = pageNumber,
                PageSize = pageSize
            };
        }

        /// <summary>Lấy chi tiết một task nếu người dùng hiện tại có quyền truy cập.</summary>
        public async Task<TaskResponseDto?> GetTaskByIdAsync(int id, int currentUserId, string role)
        {
            var task = await _context.Tasks.Include(t => t.User).FirstOrDefaultAsync(t => t.Id == id);
            if (task == null) return null;

            if (!await CanAccessTaskAsync(task, currentUserId, role))
                return null;

            return new TaskResponseDto
            {
                Id = task.Id,
                Title = task.Title,
                Description = task.Description,
                Priority = task.Priority,
                Status = task.Status,
                StartDate = task.StartDate,
                DueDate = task.DueDate,
                UserId = task.UserId,
                Username = task.User?.Username,
                SubmissionNote = task.SubmissionNote,
                SubmissionUrl = task.SubmissionUrl,
                SubmittedAt = task.SubmittedAt,
                Feedback = task.Feedback,
                ReviewedAt = task.ReviewedAt
            };
        }

        /// <summary>Tạo task mới, đồng thời kiểm tra dữ liệu đầu vào và quyền giao việc.</summary>
        public async Task<TaskResponseDto> CreateTaskAsync(TaskCreateDto taskCreateDto, int currentUserId, string role = "Manager")
        {
            if (string.IsNullOrWhiteSpace(taskCreateDto.Title))
                throw new ArgumentException("Tiêu đề công việc không được để trống.");

            if (string.IsNullOrWhiteSpace(taskCreateDto.Description))
                throw new ArgumentException("Mô tả công việc không được để trống.");

            if (taskCreateDto.DueDate < taskCreateDto.StartDate)
                throw new ArgumentException("Hạn chót không được nhỏ hơn Ngày bắt đầu.");

            var dbRole = await GetUserRoleAsync(currentUserId);
            bool isAdmin = IsAdmin(role) || IsAdmin(dbRole);
            bool isManager = !isAdmin && (IsManager(role) || IsManager(dbRole));

            if (taskCreateDto.UserId < 0)
                throw new ArgumentException("UserId không hợp lệ.");

            int targetUserId = currentUserId;
            if (taskCreateDto.UserId > 0)
            {
                if (!await UserExistsAsync(taskCreateDto.UserId))
                    throw new ArgumentException("Người dùng được chỉ định không tồn tại.");

                if (isAdmin)
                {
                    targetUserId = taskCreateDto.UserId;
                }
                else if (isManager)
                {
                    if (!await CanManageUserAsync(currentUserId, role, taskCreateDto.UserId))
                        throw new ArgumentException("Bạn chỉ được giao Task cho nhân viên cùng phòng ban.");

                    var employee = await GetUserWithDepartmentAsync(taskCreateDto.UserId);
                    if (employee == null || !employee.IsEmployee())
                        throw new ArgumentException("Chỉ có thể giao Task cho Employee.");

                    targetUserId = taskCreateDto.UserId;
                }
            }

            var taskItem = TaskItem.Create(
                taskCreateDto.Title.Trim(),
                taskCreateDto.Description.Trim(),
                string.IsNullOrWhiteSpace(taskCreateDto.Priority) ? "Medium" : taskCreateDto.Priority,
                string.IsNullOrWhiteSpace(taskCreateDto.Status) ? "To Do" : taskCreateDto.Status,
                EnsureUnspecifiedKind(taskCreateDto.StartDate),
                EnsureUnspecifiedKind(taskCreateDto.DueDate),
                targetUserId
            );

            _context.Tasks.Add(taskItem);
            await _context.SaveChangesAsync();
            await _context.Entry(taskItem).Reference(t => t.User).LoadAsync();

            return new TaskResponseDto
            {
                Id = taskItem.Id,
                Title = taskItem.Title,
                Description = taskItem.Description,
                Priority = taskItem.Priority,
                Status = taskItem.Status,
                StartDate = taskItem.StartDate,
                DueDate = taskItem.DueDate,
                UserId = taskItem.UserId,
                Username = taskItem.User?.Username,
                SubmissionNote = taskItem.SubmissionNote,
                SubmissionUrl = taskItem.SubmissionUrl,
                SubmittedAt = taskItem.SubmittedAt,
                Feedback = taskItem.Feedback,
                ReviewedAt = taskItem.ReviewedAt
            };
        }

        /// <summary>Cập nhật thông tin, thời hạn hoặc người được giao của task khi có quyền.</summary>
        public async Task<bool> UpdateTaskAsync(int id, TaskUpdateDto taskUpdateDto, int currentUserId, string role)
        {
            var task = await _context.Tasks.Include(t => t.User).FirstOrDefaultAsync(t => t.Id == id);
            if (task == null) return false;

            var dbRole = await GetUserRoleAsync(currentUserId);
            var isAdmin = IsAdmin(role) || IsAdmin(dbRole);
            var isManager = !isAdmin && (IsManager(role) || IsManager(dbRole));

            if (!await CanAccessTaskAsync(task, currentUserId, role))
                return false;

            if (taskUpdateDto.Title != null)
            {
                task.SetTitle(taskUpdateDto.Title);
            }

            if (taskUpdateDto.Description != null)
            {
                task.SetDescription(taskUpdateDto.Description);
            }

            if (!string.IsNullOrEmpty(taskUpdateDto.Priority)) task.SetPriority(taskUpdateDto.Priority);
            if (!string.IsNullOrEmpty(taskUpdateDto.Status)) task.SetStatus(taskUpdateDto.Status);

            if (taskUpdateDto.StartDate.HasValue && taskUpdateDto.StartDate.Value != default
                && taskUpdateDto.DueDate.HasValue && taskUpdateDto.DueDate.Value != default)
            {
                task.SetDates(EnsureUnspecifiedKind(taskUpdateDto.StartDate.Value), EnsureUnspecifiedKind(taskUpdateDto.DueDate.Value));
            }
            else if (taskUpdateDto.StartDate.HasValue && taskUpdateDto.StartDate.Value != default)
            {
                task.SetDates(EnsureUnspecifiedKind(taskUpdateDto.StartDate.Value), task.DueDate);
            }
            else if (taskUpdateDto.DueDate.HasValue && taskUpdateDto.DueDate.Value != default)
            {
                task.SetDates(task.StartDate, EnsureUnspecifiedKind(taskUpdateDto.DueDate.Value));
            }

            if (taskUpdateDto.UserId.HasValue && taskUpdateDto.UserId.Value > 0)
            {
                if (!await UserExistsAsync(taskUpdateDto.UserId.Value))
                    throw new ArgumentException("Người dùng được chỉ định không tồn tại.");

                if (isAdmin)
                {
                    task.UpdateAssignment(taskUpdateDto.UserId.Value);
                }
                else if (isManager)
                {
                    if (!await CanManageUserAsync(currentUserId, role, taskUpdateDto.UserId.Value))
                        throw new ArgumentException("Bạn chỉ được giao Task cho nhân viên cùng phòng ban.");

                    var employee = await GetUserWithDepartmentAsync(taskUpdateDto.UserId.Value);
                    if (employee == null || !employee.IsEmployee())
                        throw new ArgumentException("Chỉ có thể giao Task cho Employee.");

                    task.UpdateAssignment(taskUpdateDto.UserId.Value);
                }
                else
                {
                    if (taskUpdateDto.UserId.Value != currentUserId)
                        return false;
                }
            }

            await _context.SaveChangesAsync();
            return true;
        }

        /// <summary>Cập nhật trạng thái task; tự ghi nhận thời điểm nộp khi trạng thái là Submitted.</summary>
        public async Task<bool> UpdateStatusAsync(int id, string status, int currentUserId, string role)
        {
            var task = await _context.Tasks.Include(t => t.User).FirstOrDefaultAsync(t => t.Id == id);
            if (task == null) return false;

            if (!await CanAccessTaskAsync(task, currentUserId, role))
                return false;

            task.SetStatus(status);
            if (status == "Submitted")
            {
                task.MarkSubmitted(GetVietnamTime());
            }

            await _context.SaveChangesAsync();
            return true;
        }

        /// <summary>Xóa task nếu task tồn tại và người dùng có quyền truy cập.</summary>
        public async Task<bool> DeleteTaskAsync(int id, int currentUserId, string role)
        {
            var task = await _context.Tasks.Include(t => t.User).FirstOrDefaultAsync(t => t.Id == id);
            if (task == null) return false;

            if (!await CanAccessTaskAsync(task, currentUserId, role))
                return false;

            _context.Tasks.Remove(task);
            await _context.SaveChangesAsync();
            return true;
        }

        /// <summary>Cập nhật ngày bắt đầu và hạn chót, bảo đảm hạn chót không trước ngày bắt đầu.</summary>
        public async Task<bool> UpdateTaskDatesAsync(int id, DateTime startDate, DateTime dueDate, int currentUserId, string role)
        {
            var task = await _context.Tasks.Include(t => t.User).FirstOrDefaultAsync(t => t.Id == id);
            if (task == null) return false;

            if (!await CanAccessTaskAsync(task, currentUserId, role))
                return false;

            if (dueDate < startDate)
                throw new ArgumentException("Hạn chót không được nhỏ hơn Ngày bắt đầu.");

            task.SetDates(EnsureUnspecifiedKind(startDate), EnsureUnspecifiedKind(dueDate));
            await _context.SaveChangesAsync();
            return true;
        }

        /// <summary>Lấy các task của một người dùng khi người gọi có quyền quản lý người đó.</summary>
        public async Task<IEnumerable<TaskResponseDto>?> GetTasksByUserIdAsync(int targetUserId, int currentUserId, string role)
        {
            if (!await CanManageUserAsync(currentUserId, role, targetUserId))
                return null;

            return await _context.Tasks
                .Include(t => t.User)
                .Where(t => t.UserId == targetUserId)
                .Select(t => new TaskResponseDto
                {
                    Id = t.Id,
                    Title = t.Title,
                    Description = t.Description,
                    Priority = t.Priority,
                    Status = t.Status,
                    StartDate = t.StartDate,
                    DueDate = t.DueDate,
                    UserId = t.UserId,
                    Username = t.User != null ? t.User.Username : null,
                    SubmissionNote = t.SubmissionNote,
                    SubmissionUrl = t.SubmissionUrl,
                    SubmittedAt = t.SubmittedAt,
                    Feedback = t.Feedback,
                    ReviewedAt = t.ReviewedAt
                })
                .ToListAsync();
        }

        /// <summary>Nộp báo cáo hoàn thành task và lưu thời điểm nộp theo giờ Việt Nam.</summary>
        public async Task<bool> SubmitTaskAsync(int id, SubmitTaskDto dto, int currentUserId)
        {
            var task = await _context.Tasks.Include(t => t.User).FirstOrDefaultAsync(t => t.Id == id);
            if (task == null) return false;

            var dbRole = await GetUserRoleAsync(currentUserId);
            if (!IsAdmin(dbRole) && !IsManager(dbRole) && task.UserId != currentUserId)
                return false;

            if (IsManager(dbRole) && !await CanAccessTaskAsync(task, currentUserId, dbRole))
                return false;

            if (string.IsNullOrWhiteSpace(dto.SubmissionNote))
                throw new ArgumentException("Vui lòng nhập nội dung báo cáo / ghi chú nộp bài.");

            task.Submit(dto.SubmissionNote.Trim(), dto.SubmissionUrl?.Trim(), GetVietnamTime());
            await _context.SaveChangesAsync();
            return true;
        }

        /// <summary>Yêu cầu chỉnh sửa task kèm nội dung phản hồi.</summary>
        public async Task<bool> RequestRevisionAsync(int id, string? feedback, int currentUserId, string role)
        {
            var task = await _context.Tasks.Include(t => t.User).FirstOrDefaultAsync(t => t.Id == id);
            if (task == null) return false;

            if (!await CanAccessTaskAsync(task, currentUserId, role))
                return false;

            if (string.IsNullOrWhiteSpace(feedback))
                throw new ArgumentException("Vui lòng nhập nội dung ghi chú yêu cầu chỉnh sửa.");

            task.RequestRevision(feedback.Trim(), GetVietnamTime());
            await _context.SaveChangesAsync();
            return true;
        }

        /// <summary>Phê duyệt task và lưu thời điểm duyệt theo giờ Việt Nam.</summary>
        public async Task<bool> ApproveTaskAsync(int id, int currentUserId, string role)
        {
            var task = await _context.Tasks.Include(t => t.User).FirstOrDefaultAsync(t => t.Id == id);
            if (task == null) return false;

            if (!await CanAccessTaskAsync(task, currentUserId, role))
                return false;

            task.Approve(GetVietnamTime());
            await _context.SaveChangesAsync();
            return true;
        }
    }
}
