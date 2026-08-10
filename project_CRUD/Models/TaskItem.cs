using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Text.Json.Serialization;

namespace project_CRUD.Models
{
    public class TaskItem : BaseEntity, IValidatableObject
    {
        // Người sở hữu công việc này.
        public int UserId { get; private set; }

        [ForeignKey("UserId")]
        [JsonIgnore]
        public User? User { get; private set; }

        [Required(ErrorMessage = "Tiêu đề không được để trống.")]
        [StringLength(100)]
        public string Title { get; private set; } = string.Empty;

        public string? Description { get; private set; }

        [Required]
        [RegularExpression("^(Low|Medium|High)$")]
        public string Priority { get; private set; } = "Medium";

        [Required]
        [RegularExpression("^(To Do|In Progress|Submitted|RevisionRequested|Done|Completed)$")]
        public string Status { get; private set; } = "To Do";

        public DateTime StartDate { get; private set; } = DateTime.Now;
        public DateTime DueDate { get; private set; }

        // Các trường liên quan đến nộp bài và xem xét.
        public string? SubmissionNote { get; private set; }
        public string? SubmissionUrl { get; private set; }
        public DateTime? SubmittedAt { get; private set; }
        public string? Feedback { get; private set; }
        public DateTime? ReviewedAt { get; private set; }

        // Constructor dùng cho EF.
        protected TaskItem() { }

        // Tạo đối tượng công việc mới một cách rõ ràng.
        public static TaskItem Create(string title, string description, string priority, string status, DateTime startDate, DateTime dueDate, int userId)
        {
            var t = new TaskItem();
            t.SetTitle(title);
            t.SetDescription(description);
            t.SetPriority(priority);
            t.SetStatus(status);
            t.SetDates(startDate, dueDate);
            if (userId <= 0) throw new ArgumentException("UserId không hợp lệ.");
            t.UserId = userId;
            return t;
        }

        // Cập nhật các thông tin cơ bản của công việc.
        public void SetTitle(string title)
        {
            if (string.IsNullOrWhiteSpace(title)) throw new ArgumentException("Tiêu đề công việc không được để trống.");
            Title = title.Trim();
            TouchUpdated();
        }

        public void SetDescription(string? desc)
        {
            if (desc == null) { Description = null; TouchUpdated(); return; }
            if (string.IsNullOrWhiteSpace(desc)) throw new ArgumentException("Mô tả công việc không được để trống.");
            Description = desc.Trim();
            TouchUpdated();
        }

        public void SetPriority(string? priority)
        {
            if (string.IsNullOrWhiteSpace(priority)) { Priority = "Medium"; TouchUpdated(); return; }
            Priority = priority.Trim();
            TouchUpdated();
        }

        public void SetStatus(string? status)
        {
            if (string.IsNullOrWhiteSpace(status)) { Status = "To Do"; TouchUpdated(); return; }
            Status = status.Trim();
            TouchUpdated();
        }

        public void SetDates(DateTime start, DateTime due)
        {
            if (due <= start) throw new ArgumentException("Hạn chót không được nhỏ hơn Ngày bắt đầu.");
            StartDate = DateTime.SpecifyKind(start, DateTimeKind.Unspecified);
            DueDate = DateTime.SpecifyKind(due, DateTimeKind.Unspecified);
            TouchUpdated();
        }

        public void UpdateAssignment(int userId)
        {
            if (userId <= 0) throw new ArgumentException("UserId không hợp lệ.");
            UserId = userId;
            TouchUpdated();
        }

        // Các hành vi nghiệp vụ của domain.
        public void Submit(string submissionNote, string? submissionUrl, DateTime submittedAt)
        {
            if (string.IsNullOrWhiteSpace(submissionNote)) throw new ArgumentException("Vui lòng nhập nội dung báo cáo / ghi chú nộp bài.");
            SubmissionNote = submissionNote.Trim();
            SubmissionUrl = submissionUrl?.Trim();
            SubmittedAt = DateTime.SpecifyKind(submittedAt, DateTimeKind.Unspecified);
            Status = "Submitted";
            TouchUpdated();
        }

        // Đánh dấu đã nộp mà không cần ghi chú nộp bài (dùng khi chỉ cập nhật trạng thái).
        public void MarkSubmitted(DateTime submittedAt)
        {
            SubmittedAt = DateTime.SpecifyKind(submittedAt, DateTimeKind.Unspecified);
            Status = "Submitted";
            TouchUpdated();
        }

        public void RequestRevision(string feedback, DateTime reviewedAt)
        {
            if (string.IsNullOrWhiteSpace(feedback)) throw new ArgumentException("Vui lòng nhập nội dung ghi chú yêu cầu chỉnh sửa.");
            Feedback = feedback.Trim();
            ReviewedAt = DateTime.SpecifyKind(reviewedAt, DateTimeKind.Unspecified);
            Status = "RevisionRequested";
            TouchUpdated();
        }

        public void Approve(DateTime reviewedAt)
        {
            ReviewedAt = DateTime.SpecifyKind(reviewedAt, DateTimeKind.Unspecified);
            Status = "Done";
            TouchUpdated();
        }

        public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
        {
            // Tái sử dụng GetValidationErrors() — tránh duplicate logic.
            foreach (var error in GetValidationErrors())
                yield return new ValidationResult(error);
        }

        // Override GetDisplayName để hiển thị thông tin Task có ý nghĩa.
        public override string GetDisplayName()
            => $"Task [{Title}] ({Status})";

        // Override GetValidationErrors để validate các rule nghiệp vụ của TaskItem.
        public override IEnumerable<string> GetValidationErrors()
        {
            if (string.IsNullOrWhiteSpace(Title))
                yield return "Tiêu đề công việc không được để trống.";
            if (DueDate != default && StartDate != default && DueDate <= StartDate)
                yield return "Thời gian kết thúc (DueDate) phải lớn hơn thời gian bắt đầu (StartDate).";
        }
    }
}