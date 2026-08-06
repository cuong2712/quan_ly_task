using System;
using System.ComponentModel.DataAnnotations;

namespace project_CRUD.DTOs
{
    public class TaskUpdateDto
    {
        [StringLength(100, ErrorMessage = "Tiêu đề không được vượt quá 100 ký tự.")]
        public string? Title { get; set; }

        public string? Description { get; set; }

        [RegularExpression("^(Low|Medium|High)$", ErrorMessage = "Mức độ ưu tiên chỉ được phép là: 'Low', 'Medium', hoặc 'High'.")]
        public string? Priority { get; set; }

        [RegularExpression("^(To Do|In Progress|Submitted|RevisionRequested|Done|Completed)$", ErrorMessage = "Trạng thái chỉ được phép là: 'To Do', 'In Progress', 'Submitted', 'RevisionRequested', 'Done', hoặc 'Completed'.")]
        public string? Status { get; set; }

        public DateTime? StartDate { get; set; }

        public DateTime? DueDate { get; set; }

        public int? UserId { get; set; }
    }
}