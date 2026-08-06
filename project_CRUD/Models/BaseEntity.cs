using System;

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
    }
}