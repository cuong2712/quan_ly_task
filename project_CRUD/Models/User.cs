using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations.Schema;
using System.Linq;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json.Serialization;
using project_CRUD.Models.Policies;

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

        // Tạo một đối tượng User mới với username, mật khẩu và vai trò ban đầu.
        public static User Create(string username, string password, string role = "Employee")
        {
            var user = new User();
            user.SetUsername(username);
            user.SetRole(role);
            user.SetPassword(password);
            return user;
        }

        // Cập nhật tên đăng nhập (Username) của người dùng.
        public void SetUsername(string username)
        {
            if (string.IsNullOrWhiteSpace(username)) throw new ArgumentException("Username cannot be empty");
            Username = username.Trim();
            TouchUpdated();
        }

        // Cập nhật vai trò (Role) cho người dùng. Nếu chuyển thành Admin hoặc Manager thì xóa gán ManagerId.
        public void SetRole(string role)
        {
            Role = NormalizeRole(role);
            if (IsManager() || IsAdministrator())
            {
                ManagerId = null;
            }
            TouchUpdated();
        }

        // Chuẩn hóa chuỗi vai trò nhập vào và kiểm tra tính hợp lệ (chỉ chấp nhận Admin, Manager, Employee).
        public static string NormalizeRole(string? role)
        {
            var normalized = string.IsNullOrWhiteSpace(role) ? "Employee" : role.Trim();
            var validValue = AllowedRoles.FirstOrDefault(r => string.Equals(r, normalized, StringComparison.OrdinalIgnoreCase));
            if (validValue is null)
                throw new ArgumentException("Vai trò không hợp lệ. Chỉ chấp nhận Admin, Manager hoặc Employee.");
            return validValue;
        }

        // Kiểm tra xem người dùng hiện tại có vai trò Admin hay không.
        public bool IsAdministrator() => string.Equals(Role, "Admin", StringComparison.OrdinalIgnoreCase);

        // Kiểm tra xem người dùng hiện tại có vai trò Manager hay không.
        public bool IsManager() => string.Equals(Role, "Manager", StringComparison.OrdinalIgnoreCase);

        // Kiểm tra xem người dùng hiện tại có vai trò Employee hay không.
        public bool IsEmployee() => string.Equals(Role, "Employee", StringComparison.OrdinalIgnoreCase);

        // Mã hóa và cập nhật mật khẩu người dùng theo chuẩn PBKDF2 (SHA256).
        // Format lưu trữ: PBKDF2$iter$saltBase64$hashBase64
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

        // Xác thực mật khẩu nhập vào có khớp với mật khẩu đã mã hóa của tài khoản hay không.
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

        // Thay đổi trạng thái kích hoạt / khóa của tài khoản.
        public void SetActive(bool active)
        {
            IsActive = active;
            TouchUpdated();
        }

        // Gán hoặc hủy gán phòng ban cho người dùng. Nếu gỡ phòng ban thì tự động xóa ManagerId.
        public void AssignDepartment(int? departmentId)
        {
            DepartmentId = departmentId;
            if (!DepartmentId.HasValue)
            {
                ManagerId = null;
            }
            TouchUpdated();
        }

        // Gán Quản lý trực tiếp (Manager) cho nhân viên.
        public void SetManager(int? managerId)
        {
            if (managerId.HasValue && managerId.Value == Id)
                throw new InvalidOperationException("Người dùng không thể là quản lý của chính mình.");

            if (managerId.HasValue && !IsEmployee())
                throw new InvalidOperationException("Chỉ Employee mới có thể được gán Manager.");

            ManagerId = managerId;
            TouchUpdated();
        }

        // Kiểm tra xem User hiện tại có quyền xem/thao tác trên nhân sự targetUser hay không.
        // Hành vi khác nhau tùy role — delegate sang RolePermissionPolicy (polymorphism).
        public bool CanAccessUser(User targetUser)
            => RolePermissionPolicy.For(Role).CanAccessUser(this, targetUser);

        // Kiểm tra xem User hiện tại có quyền xem/thao tác trên Task hay không.
        // Hành vi khác nhau tùy role — delegate sang RolePermissionPolicy (polymorphism).
        public bool CanAccessTask(TaskItem task)
            => RolePermissionPolicy.For(Role).CanAccessTask(this, task);

        // Kiểm tra xem User hiện tại có quyền nhắn tin với targetUser hay không.
        // Hành vi khác nhau tùy role — delegate sang RolePermissionPolicy (polymorphism).
        public bool CanChatWith(User targetUser)
            => RolePermissionPolicy.For(Role).CanChatWith(this, targetUser);

        // Kiểm tra quyền tạo Task (chỉ Admin và Manager).
        public bool CanCreateTask()
            => RolePermissionPolicy.For(Role).CanCreateTask(this);

        // Kiểm tra quyền quản lý một User khác.
        public bool CanManageUser(User target)
            => RolePermissionPolicy.For(Role).CanManageUser(this, target);

        // Override GetDisplayName để hiển thị thông tin User có ý nghĩa.
        public override string GetDisplayName()
            => $"User [{Username}] ({Role})";

        // Override GetValidationErrors để validate các rule nghiệp vụ của User.
        public override IEnumerable<string> GetValidationErrors()
        {
            if (string.IsNullOrWhiteSpace(Username))
                yield return "Username không được để trống.";
            if (string.IsNullOrWhiteSpace(PasswordHash))
                yield return "Mật khẩu chưa được thiết lập.";
            if (!new[] { "Admin", "Manager", "Employee" }.Contains(Role))
                yield return $"Role '{Role}' không hợp lệ.";
        }
    }
}