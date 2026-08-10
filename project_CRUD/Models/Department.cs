using System;
using System.Collections.Generic;
using System.Text.Json.Serialization;

namespace project_CRUD.Models
{
    public class Department : BaseEntity
    {
        public string Name { get; private set; } = string.Empty;
        public string? Description { get; private set; }

        // Quan hệ 1-N: Một phòng ban chứa nhiều User
        [JsonIgnore]
        public ICollection<User> Users { get; private set; } = new List<User>();

        protected Department() { }

        public static Department Create(string name, string? description = null)
        {
            if (string.IsNullOrWhiteSpace(name)) throw new ArgumentException("Department name required");
            var d = new Department();
            d.Name = name.Trim();
            d.Description = description?.Trim();
            return d;
        }

        public void SetDescription(string? description)
        {
            Description = description?.Trim();
        }

        public void SetName(string name)
        {
            if (string.IsNullOrWhiteSpace(name)) throw new ArgumentException("Department name required");
            Name = name.Trim();
        }

        // Override GetDisplayName để hiển thị tên phòng ban.
        public override string GetDisplayName()
            => $"Phòng ban [{Name}]";

        // Override GetValidationErrors để validate các rule nghiệp vụ của Department.
        public override IEnumerable<string> GetValidationErrors()
        {
            if (string.IsNullOrWhiteSpace(Name))
                yield return "Tên phòng ban không được để trống.";
        }
    }
}