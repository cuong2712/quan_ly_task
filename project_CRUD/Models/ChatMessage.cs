using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace project_CRUD.Models
{
    public class ChatMessage : BaseEntity
    {
        // Người gửi
        [Required]
        public int SenderId { get; private set; }
        public User? Sender { get; private set; }


        public int ReceiverId { get; private set; }
        public User? Receiver { get; private set; }

        public string Message { get; private set; } = string.Empty;

        protected ChatMessage() { }

        public static ChatMessage Create(int senderId, int receiverId, string message)
        {
            if (string.IsNullOrWhiteSpace(message)) throw new ArgumentException("Message cannot be empty");
            var m = new ChatMessage();
            m.SenderId = senderId;
            m.ReceiverId = receiverId;
            m.Message = message.Trim();
            m.SetCreatedAt(DateTime.Now);
            return m;
        }

        // Override GetDisplayName để hiển thị thông tin tin nhắn.
        public override string GetDisplayName()
            => $"Tin nhắn #{Id} (từ [{SenderId}] → [{ReceiverId}])";

        // Override GetValidationErrors để validate các rule nghiệp vụ của ChatMessage.
        public override IEnumerable<string> GetValidationErrors()
        {
            if (string.IsNullOrWhiteSpace(Message))
                yield return "Nội dung tin nhắn không được để trống.";
            if (SenderId <= 0)
                yield return "SenderId không hợp lệ.";
            if (ReceiverId <= 0)
                yield return "ReceiverId không hợp lệ.";
            if (SenderId == ReceiverId)
                yield return "Không thể tự gử tin nhắn cho chính mình.";
        }
    }
}