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

// 🟢 TỰ ĐỘNG TẠO BẢNG CSDL NẾU CHƯA CÓ VÀ TẠO DỮ LIỆU BAN ĐẦU
using (var scope = app.Services.CreateScope())
{
    var dbContext = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    dbContext.Database.Migrate();

    try
    {
        // 🟢 1. Tạo phòng ban mẫu nếu chưa có
        var dept = dbContext.Departments.FirstOrDefault(d => d.Name == "Phòng CNTT");
        if (dept == null)
        {
            dept = project_CRUD.Models.Department.Create("Phòng CNTT", "Phòng Công nghệ thông tin");
            dbContext.Departments.Add(dept);
            dbContext.SaveChanges();
        }

        // Tạo Admin mẫu nếu chưa có
        if (!dbContext.Users.Any(u => u.Username.ToLower() == "admin"))
        {
            var adminUser = project_CRUD.Models.User.Create("admin", "Admin123", "Admin");
            adminUser.SetActive(true);
            dbContext.Users.Add(adminUser);
            dbContext.SaveChanges();
            Console.WriteLine("🟢 [Data Seed] Đã tạo tài khoản Admin (admin/Admin123)");
        }

        // Tạo Manager mẫu nếu chưa có
        if (!dbContext.Users.Any(u => u.Username.ToLower() == "manager"))
        {
            var managerUser = project_CRUD.Models.User.Create("manager", "Manager123", "Manager");
            managerUser.AssignDepartment(dept.Id);
            managerUser.SetActive(true);
            dbContext.Users.Add(managerUser);
            dbContext.SaveChanges();
            Console.WriteLine("🟢 [Data Seed] Đã tạo tài khoản Manager (manager/Manager123)");
        }

        // Tạo Employee mẫu nếu chưa có
        if (!dbContext.Users.Any(u => u.Username.ToLower() == "employee"))
        {
            var managerUser = dbContext.Users.FirstOrDefault(u => u.Role == "Manager");
            var empUser = project_CRUD.Models.User.Create("employee", "Employee123", "Employee");
            empUser.AssignDepartment(dept.Id);
            if (managerUser != null) empUser.SetManager(managerUser.Id);
            empUser.SetActive(true);
            dbContext.Users.Add(empUser);
            dbContext.SaveChanges();

            // Tạo Task mẫu cho Employee
            var sampleTask = project_CRUD.Models.TaskItem.Create(
                title: "Hoàn thành báo cáo công việc tuần",
                description: "Cập nhật và nộp báo cáo kết quả công việc hàng tuần cho Quản lý.",
                priority: "High",
                status: "To Do",
                startDate: DateTime.UtcNow,
                dueDate: DateTime.UtcNow.AddDays(3),
                userId: empUser.Id
            );
            dbContext.Tasks.Add(sampleTask);
            dbContext.SaveChanges();
            Console.WriteLine("🟢 [Data Seed] Đã tạo tài khoản Employee (employee/Employee123) kèm 1 Task mẫu!");
        }

        // 🟢 2. Mã hóa mật khẩu cũ nếu có
        var users = dbContext.Users.ToList();
        bool updated = false;
        foreach (var u in users)
        {
            var pwdField = typeof(project_CRUD.Models.User).GetProperty("PasswordHash");
            var current = pwdField?.GetValue(u) as string ?? string.Empty;
            if (!current.StartsWith("PBKDF2$"))
            {
                u.SetPassword(current);
                updated = true;
            }
        }
        if (updated) dbContext.SaveChanges();
    }
    catch (Exception ex)
    {
        Console.WriteLine($"[Startup Warning]: {ex.Message}");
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