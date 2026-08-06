using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using project_CRUD.Data;
using project_CRUD.DTOs;
using project_CRUD.Hubs;
using project_CRUD.Models;
using project_CRUD.Services;

namespace project_CRUD.Controllers
{
    [Route("api/chat")]
    [ApiController]
    [Authorize]
    public class ChatController : ControllerBase
    {
        private readonly IChatService _chatService;

        public ChatController(IChatService chatService)
        {
            _chatService = chatService;
        }

        // 🟢 1. POST /api/chat - Gửi tin nhắn + Bắn SignalR Real-time lập tức
        [HttpPost]
        public async Task<IActionResult> SendMessage([FromBody] SendChatMessageDto dto)
        {
            var userIdClaim = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value
                           ?? User.FindFirst("id")?.Value;

            if (string.IsNullOrEmpty(userIdClaim))
                return Ok(ApiResponse<object?>.Fail("Không xác thực được người dùng.", 401));

            int senderId = int.Parse(userIdClaim);

            if (senderId == dto.ReceiverId)
                return Ok(ApiResponse<object?>.Fail("Bạn không thể tự nhắn tin cho chính mình.", 400));

            var result = await _chatService.SendMessageAsync(senderId, dto);
            if (result == null)
                return Ok(ApiResponse<object?>.Fail("Bạn không có quyền nhắn tin với người này hoặc người nhận không tồn tại.", 403));

            return Ok(ApiResponse<ChatMessageDto>.Success(result, "Gửi tin nhắn thành công!"));
        }

        // 🟢 2. GET /api/chat/conversation/{otherUserId} - Lấy lịch sử chat 1-1
        [HttpGet("conversation/{otherUserId}")]
        public async Task<IActionResult> GetConversation(int otherUserId)
        {
            var userIdClaim = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value
                           ?? User.FindFirst("id")?.Value;

            if (string.IsNullOrEmpty(userIdClaim))
                return Ok(ApiResponse<object?>.Fail("Không xác thực được người dùng.", 401));

            int currentUserId = int.Parse(userIdClaim);

            var messages = await _chatService.GetConversationAsync(currentUserId, otherUserId);

            return Ok(ApiResponse<IEnumerable<ChatMessageDto>>.Success(messages, "Lấy danh sách tin nhắn thành công!"));
        }

        // 🟢 3. GET /api/chat/users - Lấy danh sách danh bạ User
        [HttpGet("users")]
        public async Task<IActionResult> GetChatUsers()
        {
            var userIdClaim = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value
                           ?? User.FindFirst("id")?.Value;

            if (string.IsNullOrEmpty(userIdClaim))
                return Ok(ApiResponse<object?>.Fail("Không xác thực được người dùng.", 401));

            int currentUserId = int.Parse(userIdClaim);

            var users = await _chatService.GetChatUsersAsync(currentUserId);

            return Ok(ApiResponse<object>.Success(users, "Lấy danh sách danh bạ thành công!"));
        }
    }
}