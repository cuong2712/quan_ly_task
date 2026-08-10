namespace project_CRUD.Models.Policies
{
    // Abstract base class — định nghĩa giao kèo quyền hạn mà mọi role phải tuân theo.
    // Đây là nền tảng của Polymorphism: cùng tên method, hành vi khác nhau theo từng role.
    public abstract class RolePermissionPolicy
    {
        // Kiểm tra quyền xem/thao tác trên một User khác.
        public abstract bool CanAccessUser(User self, User target);

        // Kiểm tra quyền xem/thao tác trên một Task.
        public abstract bool CanAccessTask(User self, TaskItem task);

        // Kiểm tra quyền nhắn tin với một User khác.
        public abstract bool CanChatWith(User self, User target);

        // Kiểm tra quyền tạo Task mới.
        public abstract bool CanCreateTask(User self);

        // Kiểm tra quyền quản lý (giao task, chỉnh sửa) một User khác.
        public abstract bool CanManageUser(User self, User target);

        // Factory method — trả về đúng Policy theo role.
        public static RolePermissionPolicy For(string role) => role switch
        {
            "Admin"   => new AdminPermissionPolicy(),
            "Manager" => new ManagerPermissionPolicy(),
            _         => new EmployeePermissionPolicy()
        };
    }

    // Admin — toàn quyền truy cập mọi thứ.
    public sealed class AdminPermissionPolicy : RolePermissionPolicy
    {
        public override bool CanAccessUser(User self, User target)
            => target != null;

        public override bool CanAccessTask(User self, TaskItem task)
            => task != null;

        public override bool CanChatWith(User self, User target)
            => target != null && self.Id != target.Id;

        public override bool CanCreateTask(User self)
            => true;

        public override bool CanManageUser(User self, User target)
            => target != null;
    }

    // Manager — quản lý nhân sự và Task trong cùng phòng ban.
    public sealed class ManagerPermissionPolicy : RolePermissionPolicy
    {
        public override bool CanAccessUser(User self, User target)
        {
            if (target == null) return false;
            return self.Id == target.Id
                || (self.DepartmentId.HasValue && self.DepartmentId == target.DepartmentId);
        }

        public override bool CanAccessTask(User self, TaskItem task)
        {
            if (task == null) return false;
            return task.UserId == self.Id
                || (task.User != null && self.DepartmentId.HasValue
                    && self.DepartmentId == task.User.DepartmentId);
        }

        public override bool CanChatWith(User self, User target)
        {
            if (target == null || self.Id == target.Id) return false;
            if (target.IsManager()) return true;
            return self.DepartmentId.HasValue
                && target.DepartmentId.HasValue
                && self.DepartmentId == target.DepartmentId;
        }

        public override bool CanCreateTask(User self)
            => true;

        public override bool CanManageUser(User self, User target)
        {
            if (target == null) return false;
            return self.Id == target.Id
                || (self.DepartmentId.HasValue && self.DepartmentId == target.DepartmentId);
        }
    }

    // Employee — chỉ xem và thao tác trên dữ liệu của chính mình.
    public sealed class EmployeePermissionPolicy : RolePermissionPolicy
    {
        public override bool CanAccessUser(User self, User target)
            => target != null && self.Id == target.Id;

        public override bool CanAccessTask(User self, TaskItem task)
            => task != null && task.UserId == self.Id;

        public override bool CanChatWith(User self, User target)
        {
            if (target == null || self.Id == target.Id) return false;
            if (target.IsAdministrator()) return true;
            return self.DepartmentId.HasValue
                && target.DepartmentId.HasValue
                && self.DepartmentId == target.DepartmentId;
        }

        public override bool CanCreateTask(User self)
            => false;

        public override bool CanManageUser(User self, User target)
            => target != null && self.Id == target.Id;
    }
}
