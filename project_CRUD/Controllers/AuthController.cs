using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using project_CRUD.Data;
using project_CRUD.DTOs;
using project_CRUD.Models;

namespace project_CRUD.Controllers
{
    [Route("api/auth")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        private readonly AppDbContext _context;
        private readonly IConfiguration _configuration;

        public AuthController(AppDbContext context, IConfiguration configuration)
        {
            _context = context;
            _configuration = configuration;
        }

        // 🟢 1. API ĐĂNG KÝ: POST /api/auth/register
        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] RegisterDto registerDto)
        {
            if (string.IsNullOrWhiteSpace(registerDto.Username))
            {
                return Ok(ApiResponse<object?>.FailResult(400, "Tên đăng nhập không được để trống."));
            }
            if (registerDto.Username.Trim().Length > 50)
            {
                return Ok(ApiResponse<object?>.FailResult(400, "Tên đăng nhập không được vượt quá 50 ký tự."));
            }

            if (string.IsNullOrWhiteSpace(registerDto.Password) || registerDto.Password.Length < 6)
            {
                return Ok(ApiResponse<object?>.FailResult(400, "Mật khẩu phải chứa ít nhất 6 ký tự."));
            }

            bool hasUpper = registerDto.Password.Any(char.IsUpper);
            bool hasDigit = registerDto.Password.Any(char.IsDigit);
            bool hasForbiddenChar = registerDto.Password.Contains('.') || registerDto.Password.Contains(',');

            if (!hasUpper || !hasDigit || hasForbiddenChar)
            {
                return Ok(ApiResponse<object?>.FailResult(400, "Mật khẩu phải chứa ít nhất 1 chữ in hoa, 1 chữ số và KHÔNG chứa dấu chấm (.) hoặc dấu phẩy (,)."));
            }

            bool exists = await _context.Users.AnyAsync(u => u.Username.ToLower() == registerDto.Username.Trim().ToLower());
            if (exists)
            {
                // HTTP vẫn là 200 OK, mã lỗi nằm trong JSON "code": 400
                return Ok(ApiResponse<object?>.FailResult(400, "Tên đăng nhập này đã được sử dụng."));
            }

            var newUser = project_CRUD.Models.User.Create(registerDto.Username.Trim(), registerDto.Password, string.IsNullOrWhiteSpace(registerDto.Role) ? "Employee" : registerDto.Role);

            _context.Users.Add(newUser);
            await _context.SaveChangesAsync();

            string token = GenerateJwtToken(newUser.Id, newUser.Username, newUser.Role);

            var authData = new AuthResponseDto
            {
                Id = newUser.Id,
                Username = newUser.Username,
                Role = newUser.Role,
                Token = token
            };

            return Ok(ApiResponse<AuthResponseDto>.SuccessResult(authData, "Đăng ký tài khoản thành công!", 200));
        }

        // 🟢 2. API ĐĂNG NHẬP: POST /api/auth/login
        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginDto loginDto)
        {
            var user = await _context.Users
                .FirstOrDefaultAsync(u => u.Username.ToLower() == loginDto.Username.Trim().ToLower());

            if (user == null || !user.VerifyPassword(loginDto.Password))
            {
                // HTTP vẫn là 200 OK, mã lỗi nằm trong JSON "code": 401
                return Ok(ApiResponse<object?>.FailResult(401, "Tên đăng nhập hoặc mật khẩu không chính xác."));
            }

            // Kiểm tra trạng thái tài khoản (bị khóa hay không)
            if (!user.IsActive)
            {
                // Trả về thông báo rõ ràng để frontend hiển thị: "Tài khoản của bạn bị khóa vui lòng liên hệ admin"
                return Ok(ApiResponse<object?>.FailResult(403, "Tài khoản của bạn bị khóa vui lòng liên hệ admin"));
            }

            string token = GenerateJwtToken(user.Id, user.Username, user.Role);

            var authData = new AuthResponseDto
            {
                Id = user.Id,
                Username = user.Username,
                Role = user.Role,
                Token = token
            };

            return Ok(ApiResponse<AuthResponseDto>.SuccessResult(authData, "Đăng nhập thành công!", 200));
        }

        private string GenerateJwtToken(int userId, string username, string role)
        {
            var jwtSettings = _configuration.GetSection("JwtSettings");
            var secretKey = jwtSettings["SecretKey"]!;
            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey));
            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

            var claims = new[]
            {
                new Claim(ClaimTypes.NameIdentifier, userId.ToString()),
                new Claim(ClaimTypes.Name, username),
                new Claim(ClaimTypes.Role, role)
            };

            var token = new JwtSecurityToken(
                issuer: jwtSettings["Issuer"],
                audience: jwtSettings["Audience"],
                claims: claims,
                expires: DateTime.UtcNow.AddMinutes(double.Parse(jwtSettings["ExpiryMinutes"] ?? "120")),
                signingCredentials: creds
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }
    }
}