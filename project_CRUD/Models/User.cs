using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations.Schema;
using System.Linq;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json.Serialization;

namespace project_CRUD.Models
{
    public class User : BaseEntity
    {
        private static readonly string[] AllowedRoles = { "Admin", "Manager", "Employee" };

        public string Username { get; private set; } = string.Empty;

        // Mapped to existing DB column "Password"
        [Column("Password")]
        [JsonIgnore]
        public string PasswordHash { get; private set; } = string.Empty;

        public string Role { get; private set; } = "Employee";
        public bool IsActive { get; private set; } = true;

        public int? DepartmentId { get; private set; }
        [JsonIgnore]
        public Department? Department { get; private set; }

        public int? ManagerId { get; private set; }
        [JsonIgnore]
        public User? Manager { get; private set; }

        [JsonIgnore]
        public ICollection<User> Subordinates { get; private set; } = new List<User>();

        [InverseProperty("User")]
        [JsonIgnore]
        public ICollection<TaskItem> Tasks { get; private set; } = new List<TaskItem>();

        protected User() { }

        /// <summary>
        /// Tạo một đối tượng User mới với username, mật khẩu và vai trò ban đầu.
        /// </summary>
        public static User Create(string username, string password, string role = "Employee")
        {
            var user = new User();
            user.SetUsername(username);
            user.SetRole(role);
            user.SetPassword(password);
            return user;
        }

        /// <summary>
        /// Cập nhật tên đăng nhập (Username) của người dùng.
        /// </summary>
        public void SetUsername(string username)
        {
            if (string.IsNullOrWhiteSpace(username)) throw new ArgumentException("Username cannot be empty");
            Username = username.Trim();
            TouchUpdated();
        }

        /// <summary>
        /// Cập nhật vai trò (Role) cho người dùng. Nếu chuyển thành Admin hoặc Manager thì xóa gán ManagerId.
        /// </summary>
        public void SetRole(string role)
        {
            Role = NormalizeRole(role);
            if (IsManager() || IsAdministrator())
            {
                ManagerId = null;
            }
            TouchUpdated();
        }

        /// <summary>
        /// Chuẩn hóa chuỗi vai trò nhập vào và kiểm tra tính hợp lệ (chỉ chấp nhận Admin, Manager, Employee).
        /// </summary>
        public static string NormalizeRole(string? role)
        {
            var normalized = string.IsNullOrWhiteSpace(role) ? "Employee" : role.Trim();
            var validValue = AllowedRoles.FirstOrDefault(r => string.Equals(r, normalized, StringComparison.OrdinalIgnoreCase));
            if (validValue is null)
                throw new ArgumentException("Vai trò không hợp lệ. Chỉ chấp nhận Admin, Manager hoặc Employee.");
            return validValue;
        }

        /// <summary>
        /// Kiểm tra xem người dùng hiện tại có vai trò Admin hay không.
        /// </summary>
        public bool IsAdministrator() => string.Equals(Role, "Admin", StringComparison.OrdinalIgnoreCase);

        /// <summary>
        /// Kiểm tra xem người dùng hiện tại có vai trò Manager hay không.
        /// </summary>
        public bool IsManager() => string.Equals(Role, "Manager", StringComparison.OrdinalIgnoreCase);

        /// <summary>
        /// Kiểm tra xem người dùng hiện tại có vai trò Employee hay không.
        /// </summary>
        public bool IsEmployee() => string.Equals(Role, "Employee", StringComparison.OrdinalIgnoreCase);

        /// <summary>
        /// Mã hóa và cập nhật mật khẩu người dùng theo chuẩn PBKDF2 (SHA256).
        /// Format lưu trữ: PBKDF2$iter$saltBase64$hashBase64
        /// </summary>
        public void SetPassword(string plainPassword)
        {
            if (string.IsNullOrWhiteSpace(plainPassword)) throw new ArgumentException("Password cannot be empty");
            using var rng = RandomNumberGenerator.Create();
            byte[] salt = new byte[16];
            rng.GetBytes(salt);
            const int iterations = 100_000;
            using var pbkdf2 = new Rfc2898DeriveBytes(plainPassword, salt, iterations, HashAlgorithmName.SHA256);
            byte[] hash = pbkdf2.GetBytes(32);
            PasswordHash = $"PBKDF2${iterations}${Convert.ToBase64String(salt)}${Convert.ToBase64String(hash)}";
            TouchUpdated();
        }

        /// <summary>
        /// Xác thực mật khẩu nhập vào có khớp với mật khẩu đã mã hóa của tài khoản hay không.
        /// </summary>
        public bool VerifyPassword(string plainPassword)
        {
            if (string.IsNullOrWhiteSpace(PasswordHash)) return false;
            if (!PasswordHash.StartsWith("PBKDF2$"))
            {
                // So sánh plain text cho tài khoản cũ (legacy)
                return PasswordHash == plainPassword;
            }

            try
            {
                var parts = PasswordHash.Split('$');
                if (parts.Length != 4) return false;
                int iterations = int.Parse(parts[1]);
                byte[] salt = Convert.FromBase64String(parts[2]);
                byte[] expectedHash = Convert.FromBase64String(parts[3]);

                using var pbkdf2 = new Rfc2898DeriveBytes(plainPassword, salt, iterations, HashAlgorithmName.SHA256);
                byte[] actualHash = pbkdf2.GetBytes(expectedHash.Length);
                return CryptographicOperations.FixedTimeEquals(actualHash, expectedHash);
            }
            catch
            {
                return false;
            }
        }

        /// <summary>
        /// Thay đổi trạng thái kích hoạt / khóa của tài khoản.
        /// </summary>
        public void SetActive(bool active)
        {
            IsActive = active;
            TouchUpdated();
        }

        /// <summary>
        /// Gán hoặc hủy gán phòng ban cho người dùng. Nếu gỡ phòng ban thì tự động xóa ManagerId.
        /// </summary>
        public void AssignDepartment(int? departmentId)
        {
            DepartmentId = departmentId;
            if (!DepartmentId.HasValue)
            {
                ManagerId = null;
            }
            TouchUpdated();
        }

        /// <summary>
        /// Gán Quản lý trực tiếp (Manager) cho nhân viên.
        /// </summary>
        public void SetManager(int? managerId)
        {
            if (managerId.HasValue && managerId.Value == Id)
                throw new InvalidOperationException("Người dùng không thể là quản lý của chính mình.");

            if (managerId.HasValue && !IsEmployee())
                throw new InvalidOperationException("Chỉ Employee mới có thể được gán Manager.");

            ManagerId = managerId;
            TouchUpdated();
        }

        /// <summary>
        /// Kiểm tra xem User hiện tại có quyền xem/thao tác trên nhân sự targetUser hay không.
        /// - Admin xem được toàn bộ.
        /// - Manager xem nhân sự cùng phòng ban hoặc chính mình.
        /// - Employee chỉ xem chính mình.
        /// </summary>
        public bool CanAccessUser(User targetUser)
        {
            if (targetUser == null) return false;

            // Admin xem được toàn bộ
            if (IsAdministrator()) return true;

            // Manager chỉ xem được nhân sự thuộc CÙNG PHÒNG BAN (hoặc chính mình)
            if (IsManager())
            {
                return DepartmentId.HasValue && DepartmentId == targetUser.DepartmentId;
            }

            // Employee chỉ xem được chính mình
            return Id == targetUser.Id;
        }

        /// <summary>
        /// Kiểm tra xem User hiện tại có quyền xem/thao tác trên Task hay không.
        /// - Admin xem tất cả Task.
        /// - Manager xem Task của nhân viên cùng phòng ban.
        /// - Employee chỉ xem Task của chính mình.
        /// </summary>
        public bool CanAccessTask(TaskItem task)
        {
            if (task == null) return false;

            // Admin xem được tất cả Task
            if (IsAdministrator()) return true;

            // Manager xem được Task của nhân viên thuộc CÙNG PHÒNG BAN
            if (IsManager())
            {
                return task.User != null 
                    && DepartmentId.HasValue 
                    && DepartmentId == task.User.DepartmentId;
            }

            // Employee chỉ xem Task của mình
            return task.UserId == Id;
        }

        /// <summary>
        /// Kiểm tra xem User hiện tại có quyền nhắn tin với targetUser hay không.
        /// - Admin nhắn được cho tất cả mọi người và ngược lại.
        /// - Các Manager nhắn tin được với nhau (dù khác phòng ban).
        /// - Manager & Employee nhắn tin cho người cùng phòng ban.
        /// </summary>
        public bool CanChatWith(User targetUser)
        {
            if (targetUser == null || Id == targetUser.Id) return false;

            // Admin có thể chat với mọi người và ngược lại
            if (IsAdministrator() || targetUser.IsAdministrator()) return true;

            // Các Manager có thể nhắn tin với nhau (cho dù khác phòng ban)
            if (IsManager() && targetUser.IsManager()) return true;

            // Manager & Employee thuộc CÙNG PHÒNG BAN có thể nhắn tin cho nhau
            return DepartmentId.HasValue 
                && targetUser.DepartmentId.HasValue 
                && DepartmentId == targetUser.DepartmentId;
        }
    }
}