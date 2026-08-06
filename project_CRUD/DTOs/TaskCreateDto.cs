using System.ComponentModel.DataAnnotations;

namespace project_CRUD.DTOs
{
    public class TaskCreateDto
    {
        [Required(ErrorMessage = "Tiêu đề không được để trống.")]
        [StringLength(100, ErrorMessage = "Tiêu đề không được vượt quá 100 kí tự.")]
        public string Title { get; set; } = string.Empty;

        [Required(ErrorMessage = "Mô tả công việc không được để trống.")]
        public string Description { get; set; } = string.Empty;
        

        [Required(ErrorMessage = "Mức độ ưu tiên là bắt buộc.")]
        [RegularExpression("^(Low|Medium|High)$", ErrorMessage = "Mức độ ưu tiên chỉ được phép là: 'Low', 'Medium', hoặc 'High'.")]
        public string Priority { get; set; } = "Medium";

        [Required(ErrorMessage = "Trạng thái công việc là bắt buộc.")]
        [RegularExpression("^(To Do|In Progress|Done)$", ErrorMessage = "Trạng thái chỉ được phép là: 'To Do', 'In Progress', 'Done'.")]
        public string Status { get; set; } = "To Do";

        [Required(ErrorMessage = "Thời gian bắt đầu là bắt buộc.")]
        public DateTime StartDate { get; set; }

        [Required(ErrorMessage = "Thời hạn hoàn thành là bắt buộc.")]
        public DateTime DueDate { get; set; }

        [Required(ErrorMessage = "Phải chỉ định User thực hiện công việc.")]

        public int UserId { get; set; }
       // public int? AssignedUserId { get; set; }
    }
}