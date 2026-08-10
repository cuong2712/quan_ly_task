using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using project_CRUD.Data;
using project_CRUD.DTOs;
using project_CRUD.Hubs;
using project_CRUD.Models;

namespace project_CRUD.Services
{
    public class ChatService : IChatService
    {
        private readonly AppDbContext _context;
        private readonly IHubContext<TaskHub> _hubContext;
        private const string AdminRole = "Admin";

        public ChatService(AppDbContext context, IHubContext<TaskHub> hubContext)
        {
            _context = context;
            _hubContext = hubContext;
        }

        public async Task<bool> CanChatAsync(int currentUserId, int otherUserId)
        {
            if (currentUserId == otherUserId) return false; // Không thể chat với chính mình.

            var sender = await _context.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == currentUserId);
            var receiver = await _context.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == otherUserId);
            if (sender == null || receiver == null) return false;

            // Admin có thể chat với bất kỳ người dùng nào (gửi và nhận)
            if (string.Equals(sender.Role, AdminRole, StringComparison.OrdinalIgnoreCase) ||
                string.Equals(receiver.Role, AdminRole, StringComparison.OrdinalIgnoreCase)) return true;

            // Các Manager có thể nhắn tin với nhau (dù khác phòng ban)
            if (string.Equals(sender.Role, "Manager", StringComparison.OrdinalIgnoreCase) &&
                string.Equals(receiver.Role, "Manager", StringComparison.OrdinalIgnoreCase)) return true;

            // Manager & Employee / Thành viên thuộc cùng phòng ban có thể nhắn tin cho nhau
            if (sender.DepartmentId.HasValue && receiver.DepartmentId.HasValue && sender.DepartmentId == receiver.DepartmentId)
                return true;

            return false;
        }

        public async Task<ChatMessageDto?> SendMessageAsync(int senderId, SendChatMessageDto dto)
        {
            if (!await CanChatAsync(senderId, dto.ReceiverId)) return null;

            var receiver = await _context.Users.FindAsync(dto.ReceiverId);
            if (receiver == null) return null;

            var chatMessage = ChatMessage.Create(senderId, dto.ReceiverId, dto.Message);
            _context.ChatMessages.Add(chatMessage);
            await _context.SaveChangesAsync();

            var sender = await _context.Users.FindAsync(senderId);

            var result = new ChatMessageDto
            {
                Id = chatMessage.Id,
                SenderId = senderId,
                SenderName = sender?.Username ?? string.Empty,
                ReceiverId = dto.ReceiverId,
                ReceiverName = receiver.Username,
                Message = chatMessage.Message,
                CreatedAt = chatMessage.CreatedAt
            };

            // Gửi thông báo qua SignalR cho cả người nhận và người gửi
            await _hubContext.Clients.Group($"User_{dto.ReceiverId}").SendAsync("ReceiveChatMessage", result);
            await _hubContext.Clients.Group($"User_{senderId}").SendAsync("ReceiveChatMessage", result);

            return result;
        }

        public async Task<IEnumerable<ChatMessageDto>> GetConversationAsync(int currentUserId, int otherUserId) // Lấy danh sách tin nhắn giữa 2 người dùng.
        {
            if (!await CanChatAsync(currentUserId, otherUserId)) return Enumerable.Empty<ChatMessageDto>();

            var messages = await _context.ChatMessages
                .AsNoTracking()
                .Include(m => m.Sender)
                .Include(m => m.Receiver)
                .Where(m => (m.SenderId == currentUserId && m.ReceiverId == otherUserId) ||
                            (m.SenderId == otherUserId && m.ReceiverId == currentUserId))
                .OrderBy(m => m.CreatedAt) // Sắp xếp theo thời gian gửi tin nhắn.
                .Select(m => new ChatMessageDto
                {
                    Id = m.Id,
                    SenderId = m.SenderId,
                    SenderName = m.Sender != null ? m.Sender.Username : string.Empty,
                    ReceiverId = m.ReceiverId,
                    ReceiverName = m.Receiver != null ? m.Receiver.Username : string.Empty,
                    Message = m.Message,
                    CreatedAt = m.CreatedAt
                })
                .ToListAsync();

            return messages;
        }

        // Lấy danh sách người dùng có thể trò chuyện với người dùng hiện tại.
        public async Task<IEnumerable<object>> GetChatUsersAsync(int currentUserId)
        {
            var current = await _context.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == currentUserId);
            if (current == null) return Enumerable.Empty<object>();

            // Admin: chat được với tất cả mọi người
            if (string.Equals(current.Role, AdminRole, StringComparison.OrdinalIgnoreCase))
            {
                return await _context.Users.AsNoTracking()
                    .Include(u => u.Department)
                    .Where(u => u.Id != currentUserId)
                    .Select(u => new { 
                        u.Id, 
                        u.Username, 
                        u.Role,
                        DepartmentId = u.DepartmentId,
                        DepartmentName = u.Department != null ? u.Department.Name : null 
                    })
                    .ToListAsync();
            }

            // Manager: chat được với tất cả Admin, tất cả Manager khác (dù khác phòng ban), và Employee thuộc phòng ban mình
            if (string.Equals(current.Role, "Manager", StringComparison.OrdinalIgnoreCase))
            {
                return await _context.Users.AsNoTracking()
                    .Include(u => u.Department)
                    .Where(u => u.Id != currentUserId && (
                        u.Role == AdminRole ||
                        u.Role == "Manager" ||
                        (current.DepartmentId.HasValue && u.DepartmentId == current.DepartmentId)
                    ))
                    .Select(u => new { 
                        u.Id, 
                        u.Username, 
                        u.Role,
                        DepartmentId = u.DepartmentId,
                        DepartmentName = u.Department != null ? u.Department.Name : null 
                    })
                    .ToListAsync();
            }

            // Employee: chat được với tất cả Admin và các thành viên cùng phòng ban (bao gồm Manager phòng ban đó)
            return await _context.Users.AsNoTracking()
                .Include(u => u.Department)
                .Where(u => u.Id != currentUserId && (
                    u.Role == AdminRole ||
                    (current.DepartmentId.HasValue && u.DepartmentId == current.DepartmentId)
                ))
                .Select(u => new { 
                    u.Id, 
                    u.Username, 
                    u.Role,
                    DepartmentId = u.DepartmentId,
                    DepartmentName = u.Department != null ? u.Department.Name : null 
                })
                .ToListAsync();
        }
    }
}