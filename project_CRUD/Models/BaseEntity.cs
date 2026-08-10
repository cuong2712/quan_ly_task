using System;
using System.Collections.Generic;
using System.Linq;

namespace project_CRUD.Models
{
    // Base class for domain entities providing common fields and behaviors
    public abstract class BaseEntity
    {
        public int Id { get; protected set; }

        public DateTime CreatedAt { get; protected set; } = DateTime.Now;
        public DateTime? UpdatedAt { get; protected set; }

        public void SetCreatedAt(DateTime dt) => CreatedAt = dt;
        protected void TouchUpdated() => UpdatedAt = DateTime.Now;

        // Trả về danh sách lỗi validation của entity.
        // Subclass override để thêm rule nghiệp vụ riêng.
        public virtual IEnumerable<string> GetValidationErrors()
            => Enumerable.Empty<string>();

        // Trả về chuỗi mô tả thân thiện của entity (dùng cho log, error message).
        // Subclass override để hiển thị thông tin có ý nghĩa hơn.
        public virtual string GetDisplayName()
            => $"{GetType().Name} [Id={Id}]";

        // Kiểm tra entity có hợp lệ không (không có lỗi validation).
        public bool IsValid() => !GetValidationErrors().Any();
    }
}