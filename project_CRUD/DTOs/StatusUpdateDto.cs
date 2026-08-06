using System.ComponentModel.DataAnnotations;

namespace project_CRUD.DTOs
{
    public class StatusUpdateDto 
    {
        [Required(ErrorMessage = "Trạng thái không được để trống.")]
        [RegularExpression("^(To Do|In Progress|Submitted|RevisionRequested|Done|Completed)$", ErrorMessage = "Trạng thái chỉ được phép là: 'To Do', 'In Progress', 'Submitted', 'RevisionRequested', 'Done', hoặc 'Completed'.")]
        public string Status { get; set; } = string.Empty;
    }
}