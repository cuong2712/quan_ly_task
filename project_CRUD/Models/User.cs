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

        public static User Create(string username, string password, string role = "Employee")
        {
            var user = new User();
            user.SetUsername(username);
            user.SetRole(role);
            user.SetPassword(password);
            return user;
        }

        public void SetUsername(string username)
        {
            if (string.IsNullOrWhiteSpace(username)) throw new ArgumentException("Username cannot be empty");
            Username = username.Trim();
            TouchUpdated();
        }

        public void SetRole(string role)
        {
            Role = NormalizeRole(role);
            if (IsManager() || IsAdministrator())
            {
                ManagerId = null;
            }
            TouchUpdated();
        }

        public static string NormalizeRole(string? role)
        {
            var normalized = string.IsNullOrWhiteSpace(role) ? "Employee" : role.Trim();
            var validValue = AllowedRoles.FirstOrDefault(r => string.Equals(r, normalized, StringComparison.OrdinalIgnoreCase));
            if (validValue is null)
                throw new ArgumentException("Vai trò không hợp lệ. Chỉ chấp nhận Admin, Manager hoặc Employee.");
            return validValue;
        }

        public bool IsAdministrator() => string.Equals(Role, "Admin", StringComparison.OrdinalIgnoreCase);
        public bool IsManager() => string.Equals(Role, "Manager", StringComparison.OrdinalIgnoreCase);
        public bool IsEmployee() => string.Equals(Role, "Employee", StringComparison.OrdinalIgnoreCase);

        // PBKDF2 hashing format: PBKDF2$iter$saltBase64$hashBase64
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

        public bool VerifyPassword(string plainPassword)
        {
            if (string.IsNullOrWhiteSpace(PasswordHash)) return false;
            if (!PasswordHash.StartsWith("PBKDF2$"))
            {
                // legacy plain text stored - fallback compare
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

        // Other domain behaviors for User (Giữ nguyên cho Admin chỉnh sửa nhân sự)
        public void SetActive(bool active)
        {
            IsActive = active;
            TouchUpdated();
        }

        public void AssignDepartment(int? departmentId)
        {
            DepartmentId = departmentId;
            if (!DepartmentId.HasValue)
            {
                ManagerId = null;
            }
            TouchUpdated();
        }

        public void SetManager(int? managerId)
        {
            if (managerId.HasValue && managerId.Value == Id)
                throw new InvalidOperationException("Người dùng không thể là quản lý của chính mình.");

            if (managerId.HasValue && !IsEmployee())
                throw new InvalidOperationException("Chỉ Employee mới có thể được gán Manager.");

            ManagerId = managerId;
            TouchUpdated();
        }

        // =========================================================================
        // 🟢 BỔ SUNG CÁC HÀM OOP KIỂM TRA PHẠM VI TRUY CẬP CHO MANAGER / EMPLOYEE
        // =========================================================================

        /// <summary>
        /// Kiểm tra xem User hiện tại có quyền xem/thao tác trên nhân sự targetUser hay không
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
        /// Kiểm tra xem User hiện tại có quyền xem/thao tác trên Task hay không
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
        /// Kiểm tra xem User hiện tại có quyền nhắn tin với targetUser hay không
        /// </summary>
        public bool CanChatWith(User targetUser)
        {
            if (targetUser == null) return false;

            // Luôn nhắn tin được cho Admin
            if (IsAdministrator() || targetUser.IsAdministrator()) return true;

            // Manager & Employee chỉ nhắn tin cho người thuộc CÙNG PHÒNG BAN
            return DepartmentId.HasValue 
                && targetUser.DepartmentId.HasValue 
                && DepartmentId == targetUser.DepartmentId;
        }
    }
}