using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using project_CRUD.Data;
using project_CRUD.Services;
using project_CRUD.Hubs;

// 1. Cấu hình Npgsql linh hoạt DateTime cho PostgreSQL
AppContext.SetSwitch("Npgsql.EnableLegacyTimestampBehavior", true);

// 🟢 KHAI BÁO BUILDER ĐẦU TIÊN (BẮT BUỘC TRƯỚC KHI DÙNG builder.Services)
var builder = WebApplication.CreateBuilder(args);

// Cấu hình URL chạy Backend
builder.WebHost.UseUrls("http://localhost:5000");

// 2. Cấu hình CSDL PostgreSQL
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));

// 3. Cấu hình JWT Authentication & SignalR Token Reader (ĐÃ GỘP CHUẨN)
var jwtSettings = builder.Configuration.GetSection("JwtSettings");
var secretKey = jwtSettings["SecretKey"]!;

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = jwtSettings["Issuer"],
        ValidAudience = jwtSettings["Audience"],
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey))
    };

    // 🟢 Đọc Token JWT từ URL Query String dành riêng cho WebSocket SignalR
    options.Events = new JwtBearerEvents
    {
        OnMessageReceived = context =>
        {
            var accessToken = context.Request.Query["access_token"];
            var path = context.HttpContext.Request.Path;
            if (!string.IsNullOrEmpty(accessToken) && path.StartsWithSegments("/hubs"))
            {
                context.Token = accessToken;
            }
            return Task.CompletedTask;
        }
    };
});

// 4. Cấu hình CORS (Được sửa chuẩn tương thích với SignalR WebSocket)
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowReact", policy =>
    {
        // Thêm http://localhost:5175 vì front-end đang chạy ở cổng 5175
        policy.WithOrigins("http://localhost:5173", "http://localhost:5175", "http://localhost:3000") // URL của React (Vite/CRA)
              .AllowAnyMethod()
              .AllowAnyHeader()
              .AllowCredentials(); // Bắt buộc dùng AllowCredentials khi kết nối SignalR
    });
});

// 5. Đăng ký SignalR Real-time
builder.Services.AddSignalR();

// 6. Cấu hình Controllers
builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.ReferenceHandler = System.Text.Json.Serialization.ReferenceHandler.IgnoreCycles;
    });

// 7. Đăng ký Services Dependency Injection
builder.Services.AddScoped<ITaskService, TaskService>();
builder.Services.AddScoped<IUserService, UserService>();
builder.Services.AddScoped<IDepartmentService, DepartmentService>();
builder.Services.AddScoped<IChatService, ChatService>();
builder.Services.AddOpenApi();

// =========================================================================
// BUILD ỨNG DỤNG
// =========================================================================
var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

// 🟢 TỰ ĐỘNG TẠO BẢNG CSDL NẾU CHƯA CÓ
using (var scope = app.Services.CreateScope())
{
    var dbContext = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    dbContext.Database.Migrate();

    // Ensure existing plaintext passwords are hashed using domain method
    try
    {
        var users = dbContext.Users.ToList();
        bool updated = false;
        foreach (var u in users)
        {
            // If password is not PBKDF2 format, re-hash it
            var pwdField = typeof(project_CRUD.Models.User).GetProperty("PasswordHash");
            var current = pwdField?.GetValue(u) as string ?? string.Empty;
            if (!current.StartsWith("PBKDF2$"))
            {
                // Use domain method to hash
                u.SetPassword(current);
                updated = true;
            }
        }
        if (updated) dbContext.SaveChanges();
    }
    catch (Exception ex)
    {
        // Schema may not match yet (e.g., older DB missing CreatedAt). Skip automatic re-hash.
        Console.WriteLine($"Skipping password migration at startup: {ex.Message}");
    }
}

// Cấu hình Middleware Pipeline
app.UseRouting();

// Serve static files from wwwroot (admin UI)
app.UseStaticFiles();

// Sử dụng chính xác tên Policy CORS "AllowReact"
app.UseCors("AllowReact");

NewMethod(app);
app.UseAuthorization();

// Map Controller & SignalR Hub Endpoints
app.MapControllers();
app.MapHub<TaskHub>("/hubs/task");

app.Run();

static void NewMethod(WebApplication app)
{
    app.UseAuthentication();
}