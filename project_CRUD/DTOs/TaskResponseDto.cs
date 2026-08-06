using System;

namespace project_CRUD.DTOs
{
    // DTO trả về thông tin chi tiết Task cho Frontend
    public class TaskResponseDto
    {
        public int Id { get; set; }
        public string Title { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string Priority { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public DateTime StartDate { get; set; }
        public DateTime DueDate { get; set; }
        public int UserId { get; set; }
        public string? Username { get; set; }

        // Báo cáo nộp bài của Nhân viên
        public string? SubmissionNote { get; set; }
        public string? SubmissionUrl { get; set; }
        public DateTime? SubmittedAt { get; set; }

        // 🟢 Bổ sung 2 thuộc tính bị thiếu để hết lỗi TaskService
        public string? Feedback { get; set; }
        public DateTime? ReviewedAt { get; set; }
    }

    // DTO phục vụ việc Nhân viên nộp bài
    public class SubmitTaskDto
    {
        public string SubmissionNote { get; set; } = string.Empty;
        public string? SubmissionUrl { get; set; }
    }
}