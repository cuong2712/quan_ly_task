using System.ComponentModel.DataAnnotations;

namespace project_CRUD.DTOs
{
    // DTO Manager Yêu cầu sửa lại
    public class TaskRequestRevisionDto
    {
        [Required(ErrorMessage = "Nội dung yêu cầu sửa không được để trống.")]
        public string Feedback { get; set; } = string.Empty; // Lý do / Yêu cầu sửa lại
    }
}