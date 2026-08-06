using project_CRUD.DTOs;

namespace project_CRUD.Services
{
    public interface IChatService
    {
        Task<ChatMessageDto?> SendMessageAsync(int senderId, SendChatMessageDto dto);
        Task<IEnumerable<ChatMessageDto>> GetConversationAsync(int currentUserId, int otherUserId);
        Task<IEnumerable<object>> GetChatUsersAsync(int currentUserId);
        Task<bool> CanChatAsync(int currentUserId, int otherUserId);
    }
}