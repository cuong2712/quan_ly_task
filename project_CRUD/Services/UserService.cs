using Microsoft.EntityFrameworkCore;
using project_CRUD.Data;
using project_CRUD.DTOs;
using project_CRUD.Models;

namespace project_CRUD.Services
{
    public class UserService : IUserService
    {
        private readonly AppDbContext _context;
        private const string AdminRole = "Admin";
        private const string ManagerRole = "Manager";
        private const string EmployeeRole = "Employee";

        // Khởi tạo service với ngữ cảnh truy cập cơ sở dữ liệu.
        public UserService(AppDbContext context)
        {
            _context = context;
        }

        // Lấy danh sách người dùng theo phạm vi quyền của người dùng hiện tại.
        public async Task<IEnumerable<UserAdminResponseDto>> GetAllUsersAsync(int currentUserId, string currentUserRole)
        {
            string dbRole = await GetUserRoleAsync(currentUserId);
            bool isAdmin = IsAdmin(currentUserRole) || IsAdmin(dbRole);
            bool isManager = !isAdmin && IsManager(currentUserRole) || IsManager(dbRole);

            IQueryable<User> query = _context.Users
                .AsNoTracking()
                .Include(u => u.Department)
                .Include(u => u.Manager);

            if (isAdmin)
            {
                // Admin sees the entire user tree
            }
            else if (isManager)
            {
                var current = await _context.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == currentUserId);
                if (current?.DepartmentId.HasValue == true)
                {
                    query = query.Where(u => u.DepartmentId == current.DepartmentId);
                }
                else
                {
                    query = query.Where(u => u.Id == currentUserId);
                }
            }
            else
            {
                query = query.Where(u => u.Id == currentUserId);
            }

            var list = await query
                .Select(u => new UserAdminResponseDto
                {
                    Id = u.Id,
                    Username = u.Username,
                    Role = u.Role,
                    IsActive = u.IsActive,
                    DepartmentId = u.DepartmentId,
                    DepartmentName = u.Department != null ? u.Department.Name : null,
                    ManagerId = u.ManagerId,
                    ManagerName = u.Manager != null ? u.Manager.Username : null
                })
                .ToListAsync();

            return list;
        }

        public async Task<PagedResultDto<UserAdminResponseDto>> GetUsersPagedAsync(
            string? search,
            int? departmentId,
            string? role,
            string? status,
            int pageNumber,
            int pageSize,
            int currentUserId,
            string currentUserRole)
        {
            string dbRole = await GetUserRoleAsync(currentUserId);
            bool isAdmin = IsAdmin(currentUserRole) || IsAdmin(dbRole);
            bool isManager = !isAdmin && IsManager(currentUserRole) || IsManager(dbRole);

            IQueryable<User> query = _context.Users
                .AsNoTracking()
                .Include(u => u.Department)
                .Include(u => u.Manager);

            if (isAdmin)
            {
                // Admin sees all users
            }
            else if (isManager)
            {
                var current = await _context.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == currentUserId);
                if (current?.DepartmentId.HasValue == true)
                {
                    query = query.Where(u => u.DepartmentId == current.DepartmentId);
                }
                else
                {
                    query = query.Where(u => u.Id == currentUserId);
                }
            }
            else
            {
                query = query.Where(u => u.Id == currentUserId);
            }

            if (!string.IsNullOrWhiteSpace(search))
            {
                string term = search.Trim().ToLower();
                query = query.Where(u => u.Username.ToLower().Contains(term) ||
                                         u.Id.ToString().Contains(term) ||
                                         (u.Department != null && u.Department.Name.ToLower().Contains(term)));
            }

            if (departmentId.HasValue)
            {
                query = query.Where(u => u.DepartmentId == departmentId.Value);
            }

            if (!string.IsNullOrWhiteSpace(role))
            {
                query = query.Where(u => u.Role.ToLower() == role.Trim().ToLower());
            }

            if (!string.IsNullOrWhiteSpace(status))
            {
                if (status.Equals("active", StringComparison.OrdinalIgnoreCase))
                {
                    query = query.Where(u => u.IsActive == true);
                }
                else if (status.Equals("inactive", StringComparison.OrdinalIgnoreCase))
                {
                    query = query.Where(u => u.IsActive == false);
                }
            }

            int totalCount = await query.CountAsync();

            int validPageNumber = pageNumber < 1 ? 1 : pageNumber;
            int validPageSize = pageSize < 1 ? 7 : pageSize;

            var items = await query
                .OrderBy(u => u.Id)
                .Skip((validPageNumber - 1) * validPageSize)
                .Take(validPageSize)
                .Select(u => new UserAdminResponseDto
                {
                    Id = u.Id,
                    Username = u.Username,
                    Role = u.Role,
                    IsActive = u.IsActive,
                    DepartmentId = u.DepartmentId,
                    DepartmentName = u.Department != null ? u.Department.Name : null,
                    ManagerId = u.ManagerId,
                    ManagerName = u.Manager != null ? u.Manager.Username : null
                })
                .ToListAsync();

            return new PagedResultDto<UserAdminResponseDto>
            {
                Items = items,
                TotalCount = totalCount,
                PageNumber = validPageNumber,
                PageSize = validPageSize
            };
        }

        // Tổng hợp số liệu tài khoản phục vụ màn hình dashboard quản trị.
        public async Task<AdminDashboardDto> GetDashboardSummaryAsync()
        {
            // Tính toán các số liệu cần thiết bằng một truy vấn hiệu quả
            var totalUsers = await _context.Users.CountAsync();
            var totalAdmins = await _context.Users.CountAsync(u => u.Role == AdminRole);
            var totalManagers = await _context.Users.CountAsync(u => u.Role == ManagerRole);
            var totalEmployees = await _context.Users.CountAsync(u => u.Role == EmployeeRole);
            var activeAccounts = await _context.Users.CountAsync(u => u.IsActive);
            var lockedAccounts = totalUsers - activeAccounts;

            return new AdminDashboardDto
            {
                TotalUsers = totalUsers,
                TotalAdmins = totalAdmins,
                TotalManagers = totalManagers,
                TotalEmployees = totalEmployees,
                ActiveAccounts = activeAccounts,
                LockedAccounts = lockedAccounts
            };
        }

        // Lấy thông tin chi tiết một người dùng theo ID.
        public async Task<UserAdminResponseDto?> GetUserByIdAsync(int id)
        {
            var user = await _context.Users
                .AsNoTracking()
                .Include(u => u.Department)
                .Include(u => u.Manager)
                .FirstOrDefaultAsync(u => u.Id == id);

            if (user == null) return null;

            return new UserAdminResponseDto
            {
                Id = user.Id,
                Username = user.Username,
                Role = user.Role,
                IsActive = user.IsActive,
                DepartmentId = user.DepartmentId,
                DepartmentName = user.Department?.Name,
                ManagerId = user.ManagerId,
                ManagerName = user.Manager?.Username
            };
        }

        // Tạo tài khoản mới, kiểm tra role, phòng ban và quản lý phù hợp.
        public async Task<User> CreateUserAsync(CreateUserByAdminDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Username))
                throw new ArgumentException("Tên đăng nhập không được để trống.");

            var trimmedUsername = dto.Username.Trim();
            if (trimmedUsername.Length > 50)
                throw new ArgumentException("Tên đăng nhập không được vượt quá 50 ký tự.");

            if (await _context.Users.AnyAsync(u => u.Username.ToLower() == trimmedUsername.ToLower()))
                throw new InvalidOperationException("Tên đăng nhập này đã được sử dụng.");

            if (string.IsNullOrWhiteSpace(dto.Password) || dto.Password.Length < 6)
                throw new ArgumentException("Mật khẩu phải chứa ít nhất 6 ký tự.");

            bool hasUpper = dto.Password.Any(char.IsUpper);
            bool hasDigit = dto.Password.Any(char.IsDigit);
            bool hasForbiddenChar = dto.Password.Contains('.') || dto.Password.Contains(',');

            if (!hasUpper || !hasDigit || hasForbiddenChar)
                throw new ArgumentException("Mật khẩu phải chứa ít nhất 1 chữ in hoa, 1 chữ số và KHÔNG chứa dấu chấm (.) hoặc dấu phẩy (,).");

            var role = User.NormalizeRole(dto.Role);

            if (!dto.DepartmentId.HasValue)
                throw new ArgumentException("Vui lòng chọn phòng ban cho tài khoản.");

            if (!await _context.Departments.AnyAsync(d => d.Id == dto.DepartmentId.Value))
                throw new ArgumentException("Phòng ban được chọn không tồn tại.");

            User? manager = null;
            if (dto.ManagerId.HasValue)
            {
                manager = await _context.Users.FirstOrDefaultAsync(u => u.Id == dto.ManagerId.Value && u.Role == ManagerRole);
                if (manager == null)
                    throw new ArgumentException("Quản lý được chọn không tồn tại hoặc không phải Manager.");
            }

            var user = User.Create(dto.Username, dto.Password, role);
            user.AssignDepartment(dto.DepartmentId);

            if (role == AdminRole)
            {
                user.SetManager(null);
            }
            else if (role == ManagerRole)
            {
                if (!dto.DepartmentId.HasValue)
                    throw new ArgumentException("Manager phải thuộc một Phòng ban.");

                var existingManager = await _context.Users.FirstOrDefaultAsync(u => u.Role == ManagerRole && u.DepartmentId == dto.DepartmentId.Value);
                if (existingManager != null)
                {
                    throw new InvalidOperationException($"Phòng ban này đã có Quản lý ({existingManager.Username}). Mỗi phòng ban chỉ được có tối đa 1 Quản lý.");
                }

                user.SetManager(null);
            }
            else
            {
                if (!dto.DepartmentId.HasValue)
                    throw new ArgumentException("Employee phải thuộc một Phòng ban.");

                if (manager != null)
                {
                    if (manager.Id == user.Id)
                        throw new InvalidOperationException("Người dùng không thể là quản lý của chính mình.");
                    if (manager.DepartmentId != dto.DepartmentId)
                        throw new ArgumentException("Quản lý phải cùng phòng ban với nhân viên.");
                    user.SetManager(manager.Id);
                }
                else
                {
                    var defaultManager = await FindDepartmentManagerAsync(dto.DepartmentId.Value, null);
                    user.SetManager(defaultManager?.Id);
                }
            }

            user.SetActive(true);
            _context.Users.Add(user);
            await _context.SaveChangesAsync();

            // Nếu tạo mới một Manager, gán ManagerId này cho toàn bộ Employee thuộc phòng ban
            if (role == ManagerRole && dto.DepartmentId.HasValue)
            {
                var employees = await _context.Users
                    .Where(u => u.DepartmentId == dto.DepartmentId.Value && u.Role == EmployeeRole)
                    .ToListAsync();
                foreach (var emp in employees)
                {
                    emp.SetManager(user.Id);
                }
                if (employees.Any())
                {
                    await _context.SaveChangesAsync();
                }
            }

            return user;
        }

        // Cập nhật role, phòng ban, quản lý và trạng thái của tài khoản không phải Admin.
        public async Task<bool> UpdateUserAsync(int id, UpdateUserByAdminDto dto)
        {
            var user = await _context.Users.FindAsync(id);
            if (user == null || string.Equals(user.Role, AdminRole, StringComparison.OrdinalIgnoreCase))
                return false;

            string role = user.Role;
            if (!string.IsNullOrWhiteSpace(dto.Role))
            {
                role = User.NormalizeRole(dto.Role);
                user.SetRole(role);
            }

            if (dto.DepartmentId.HasValue && !await _context.Departments.AnyAsync(d => d.Id == dto.DepartmentId.Value))
                throw new ArgumentException("Phòng ban được chọn không tồn tại.");

            User? manager = null;
            if (dto.ManagerId.HasValue)
            {
                manager = await _context.Users.FirstOrDefaultAsync(u => u.Id == dto.ManagerId.Value && u.Role == ManagerRole);
                if (manager == null)
                    throw new ArgumentException("Quản lý được chọn không tồn tại hoặc không phải Manager.");
            }

            if (role == AdminRole)
            {
                user.AssignDepartment(null);
                user.SetManager(null);
            }
            else if (role == ManagerRole)
            {
                var targetDeptId = dto.DepartmentId.HasValue ? dto.DepartmentId.Value : user.DepartmentId;
                if (!targetDeptId.HasValue)
                    throw new ArgumentException("Manager phải thuộc một Phòng ban.");

                var existingManager = await _context.Users.FirstOrDefaultAsync(u => u.Role == ManagerRole && u.DepartmentId == targetDeptId.Value && u.Id != id);
                if (existingManager != null)
                {
                    throw new InvalidOperationException($"Phòng ban này đã có Quản lý ({existingManager.Username}). Mỗi phòng ban chỉ được có tối đa 1 Quản lý.");
                }

                user.AssignDepartment(targetDeptId.Value);
                user.SetManager(null);
            }
            else
            {
                var departmentId = dto.DepartmentId.HasValue ? dto.DepartmentId : user.DepartmentId;
                if (!departmentId.HasValue)
                    throw new ArgumentException("Employee phải thuộc một Phòng ban.");

                user.AssignDepartment(departmentId);
                if (manager != null)
                {
                    if (manager.Id == user.Id)
                        throw new InvalidOperationException("Người dùng không thể là quản lý của chính mình.");
                    if (manager.DepartmentId != departmentId)
                        throw new ArgumentException("Quản lý phải cùng phòng ban với nhân viên.");
                    user.SetManager(manager.Id);
                }
                else
                {
                    var defaultManager = await FindDepartmentManagerAsync(departmentId.Value, user.Id);
                    user.SetManager(defaultManager?.Id);
                }
            }

            user.SetActive(dto.IsActive);
            await _context.SaveChangesAsync();

            // Nếu user là Manager, gán ManagerId này cho toàn bộ Employee thuộc cùng phòng ban
            if (role == ManagerRole && user.DepartmentId.HasValue)
            {
                var employees = await _context.Users
                    .Where(u => u.DepartmentId == user.DepartmentId.Value && u.Role == EmployeeRole)
                    .ToListAsync();
                foreach (var emp in employees)
                {
                    emp.SetManager(user.Id);
                }
                if (employees.Any())
                {
                    await _context.SaveChangesAsync();
                }
            }

            return true;
        }

        // Chuyển đổi trạng thái kích hoạt/khóa của tài khoản không phải Admin.
        public async Task<bool> ToggleUserStatusAsync(int id)
        {
            var user = await _context.Users.FindAsync(id);
            if (user == null || string.Equals(user.Role, AdminRole, StringComparison.OrdinalIgnoreCase))
                return false;

            user.SetActive(!user.IsActive);
            await _context.SaveChangesAsync();
            return true;
        }

        // Đặt lại mật khẩu cho người dùng theo ID.
        public async Task<bool> ResetUserPasswordAsync(int id, string newPassword)
        {
            var user = await _context.Users.FindAsync(id);
            if (user == null) return false;

            user.SetPassword(newPassword);
            await _context.SaveChangesAsync();
            return true;
        }

        // Xóa người dùng cùng các task, tin nhắn liên quan và gỡ liên kết quản lý của cấp dưới.
        public async Task<bool> DeleteUserAsync(int id, int currentAdminId)
        {
            var user = await _context.Users.FindAsync(id);
            if (user == null || user.Id == currentAdminId || string.Equals(user.Role, AdminRole, StringComparison.OrdinalIgnoreCase))
                return false;

            var relatedTasks = await _context.Tasks
                .Where(t => t.UserId == id)
                .ToListAsync();
            _context.Tasks.RemoveRange(relatedTasks);

            var relatedMessages = await _context.ChatMessages
                .Where(m => m.SenderId == id || m.ReceiverId == id)
                .ToListAsync();
            _context.ChatMessages.RemoveRange(relatedMessages);

            var subordinates = await _context.Users
                .Where(u => u.ManagerId == id)
                .ToListAsync();
            foreach (var subordinate in subordinates)
            {
                subordinate.SetManager(null);
            }

            _context.Users.Remove(user);
            await _context.SaveChangesAsync();
            return true;
        }

        // Lấy role của người dùng; mặc định là Employee nếu không tìm thấy.
        private async Task<string> GetUserRoleAsync(int userId)
        {
            var user = await _context.Users.FindAsync(userId);
            return user?.Role ?? EmployeeRole;
        }

        // Kiểm tra role có phải Admin hay không.
        private static bool IsAdmin(string role)
        {
            return string.Equals(role, AdminRole, StringComparison.OrdinalIgnoreCase);
        }

        // Kiểm tra role có phải Manager hay không.
        private static bool IsManager(string role)
        {
            return string.Equals(role, ManagerRole, StringComparison.OrdinalIgnoreCase);
        }

        // Tìm Manager đầu tiên thuộc phòng ban, có thể loại trừ một người dùng cụ thể.
        private async Task<User?> FindDepartmentManagerAsync(int departmentId, int? excludeUserId)
        {
            var query = _context.Users
                .Where(u => u.Role == ManagerRole && u.DepartmentId == departmentId);

            if (excludeUserId.HasValue)
            {
                query = query.Where(u => u.Id != excludeUserId.Value);
            }

            return await query.OrderBy(u => u.Id).FirstOrDefaultAsync();
        }
    }
}
