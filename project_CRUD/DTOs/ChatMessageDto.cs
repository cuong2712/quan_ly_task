namespace project_CRUD.DTOs
{
    // DTO để gửi tin nhắn
    public class SendChatMessageDto
    {
        public int ReceiverId { get; set; }
        public string Message { get; set; } = string.Empty;
    }

    // DTO trả về thông tin tin nhắn
    public class ChatMessageDto
    {
        public int Id { get; set; }
        public int SenderId { get; set; }
        public string SenderName { get; set; } = string.Empty;
        public int ReceiverId { get; set; }
        public string ReceiverName { get; set; } = string.Empty;
        public string Message { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; }
    }
}