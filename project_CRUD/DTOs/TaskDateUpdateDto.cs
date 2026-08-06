using System.ComponentModel.DataAnnotations;

namespace project_CRUD.DTOs
{
    public class TaskDateUpdateDto
    {
        [Required(ErrorMessage = "Thời gian bắt đầu là bắt buộc.")]
        public DateTime StartDate { get; set; }

        [Required(ErrorMessage = "Thời hạn hoàn thành là bắt buộc.")]
        public DateTime DueDate { get; set; }
    }
}