using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace project_CRUD.Models
{
    public class ChatMessage : BaseEntity
    {
        // Người gửi
        [Required]
        public int SenderId { get; private set; }
        public User Sender { get; private set; } = null!;


        public int ReceiverId { get; private set; }
        public User Receiver { get; private set; } = null!;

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
    }
}