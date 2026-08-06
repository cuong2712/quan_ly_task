using System;

namespace project_CRUD.Models
{
    // Base class for domain entities providing common fields and behaviors
    public abstract class BaseEntity
    {
        public int Id { get; protected set; }

        public DateTime CreatedAt { get; protected set; } = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified);
        public DateTime? UpdatedAt { get; protected set; }

        protected void TouchUpdated() => UpdatedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified);
    }
}