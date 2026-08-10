# 🚀 Task Management & Chat Real-Time System

Hệ thống Quản lý Công việc (Task), Phòng ban & Trò chuyện Thời gian thực (Real-time Chat) dành cho Doanh nghiệp, được xây dựng trên nền tảng **ASP.NET Core 10 Web API** và **React (Vite)**.

---

## 📌 Mục Lục
1. [Giới Thiệu](#-giới-thiệu)
2. [Công Nghệ Sử Dụng](#-công-nghệ-sử-dụng)
3. [Kiến Trúc & Thiết Kế OOP](#-kiến-trúc--thiết-kế-oop)
4. [Phân Quyền Hệ Thống (RBAC)](#-phân-quyền-hệ-thống-rbac)
5. [Tính Năng Chính](#-tính-năng-chính)
6. [Cấu Trúc Thư Mục](#-cấu-trúc-thư-mục)
7. [Hướng Dẫn Cài Đặt & Chạy Ứng Dụng](#-hướng-dẫn-cài-đặt--chạy-ứng-dụng)
8. [Các API Endpoints Chính](#-các-api-endpoints-chính)

---

## 📖 Giới Thiệu

Dự án cung cấp giải pháp toàn diện cho doanh nghiệp trong việc:
- **Quản lý công việc phân cấp**: Giao việc, theo dõi tiến độ, nộp báo cáo và phê duyệt công việc.
- **Quản lý cơ cấu tổ chức**: Quản lý phòng ban, gán quản lý trực tiếp và thành viên.
- **Trò chuyện thời gian thực (Real-time Chat)**: Trao đổi trực tiếp giữa nhân viên, quản lý và quản trị viên qua SignalR WebSockets.
- **Báo cáo & Dashboard**: Thống kê số liệu công việc và tài khoản trực quan.

---

## 🛠 Công Nghệ Sử Dụng

### Backend (`project_CRUD`)
- **Framework**: ASP.NET Core 10 Web API
- **Database**: PostgreSQL (Entity Framework Core 10 Npgsql provider)
- **Authentication & Authorization**: JWT (JSON Web Token) & Custom Policy-based Authorization
- **Real-Time Engine**: ASP.NET Core SignalR (WebSockets)
- **Security**: Mã hóa mật khẩu PBKDF2 với SHA256 & Salt
- **Metrics & Logging**: Prometheus Net

### Frontend (`frontend`)
- **Framework**: React 18 (Vite)
- **Routing**: React Router v6
- **Styling**: TailwindCSS & Vanilla CSS
- **Real-Time Client**: `@microsoft/signalr`
- **HTTP Client**: Axios (với Request/Response Interceptors tự động đính kèm Token)
- **Icons**: Lucide React

---

## 🏗 Kiến Trúc & Thiết Kế OOP

Dự án áp dụng các nguyên lý lập trình hướng đối tượng (OOP) nâng cao:

1. **Rich Domain Model (Mô hình Miền Phong phú)**:
   - Các Entity (`User`, `TaskItem`, `Department`, `ChatMessage`) kế thừa từ `BaseEntity`.
   - Encapsulation chặt chẽ với `{ get; private set; }` và Factory Methods (`Create()`).
   - Các hành vi nghiệp vụ nằm trực tiếp tại Entity (ví dụ: `task.Submit()`, `task.Approve()`, `user.VerifyPassword()`).

2. **Polymorphism qua Policy Pattern (Đa hình)**:
   - Sử dụng `RolePermissionPolicy` (Abstract Base Class) cùng các lớp con chuyên biệt: `AdminPermissionPolicy`, `ManagerPermissionPolicy`, `EmployeePermissionPolicy`.
   - Giúp kiểm tra phân quyền động mà không cần dùng chuỗi `if/else` phức tạp, tuân thủ nguyên lý **Open/Closed Principle (SOLID)**.

3. **Domain Validation & Standard API Response**:
   - Tích hợp `GetValidationErrors()` và `GetDisplayName()` đa hình ở lớp `BaseEntity`.
   - Chuẩn hóa đầu ra API bằng `ApiResponse<T>` generic với các static helper (`Success`, `Fail`).

---

## 🔐 Phân Quyền Hệ Thống (RBAC)

Hệ thống hỗ trợ 3 vai trò (Role) chính:

| Vai trò | Phạm vi Quyền hạn |
|---|---|
| **Admin** | - Toàn quyền quản lý tài khoản, phòng ban, công việc trên toàn hệ thống.<br>- Đặt lại mật khẩu, mở/khóa tài khoản, xem Dashboard quản trị.<br>- Có thể nhắn tin với tất cả người dùng trong hệ thống. |
| **Manager** | - Quản lý nhân sự và giao việc cho các Employee thuộc cùng phòng ban.<br>- Duyệt bài nộp (Approve) hoặc yêu cầu chỉnh sửa (Request Revision).<br>- Nhắn tin với các Manager khác (dù khác phòng ban) và Employee cùng phòng ban. |
| **Employee** | - Xem danh sách công việc được giao, cập nhật trạng thái làm việc.<br>- Nộp báo cáo hoàn thành công việc (kèm Ghi chú và Link sản phẩm).<br>- Nhắn tin với Admin và các thành viên thuộc cùng phòng ban. |

---

## ✨ Tính Năng Chính

### 📊 1. Dashboard & Thống kê
- Thống kê tổng số tài khoản, phân loại theo Admin, Manager, Employee, trạng thái Đang hoạt động / Bị khóa.
- Thống kê trạng thái công việc (To Do, In Progress, Submitted, RevisionRequested, Done).

### 📋 2. Quản Lý Task (Công Việc)
- **Tạo & Giao việc**: Manager/Admin tạo task, đặt thời hạn (StartDate, DueDate), độ ưu tiên (Low, Medium, High).
- **Phân trang & Lọc**: Tìm kiếm theo tiêu đề, lọc theo trạng thái, độ ưu tiên hoặc nhân viên được giao.
- **Quy trình xử lý Task**:
  $$\text{To Do} \longrightarrow \text{In Progress} \longrightarrow \text{Submitted} \begin{cases} \xrightarrow{\text{Duyệt}} \text{Done} \\ \xrightarrow{\text{Sửa}} \text{RevisionRequested} \rightarrow \text{Submitted} \end{cases}$$

### 🏢 3. Quản Lý Phòng Ban & Nhân Sự
- Thêm mới, chỉnh sửa thông tin phòng ban.
- Tự động gán Quản lý phòng ban và liên kết các nhân viên thuộc phòng ban đó.

### 💬 4. Trò Chuyện Real-Time (SignalR Chat)
- Danh sách người dùng được lọc động theo quyền hạn của tài khoản đang đăng nhập.
- Gửi và nhận tin nhắn thời gian thực mà không cần tải lại trang.
- Đếm số tin nhắn và lưu trữ lịch sử trò chuyện.

---

## 📁 Cấu Trúc Thư Mục

```text
test_1/
├── project_CRUD/                  # Backend - ASP.NET Core 10 Web API
│   ├── Controllers/               # API Controllers (AuthController, AdminController, TaskController, ChatController)
│   ├── Data/                      # AppDbContext (EF Core Database Context)
│   ├── DTOs/                      # Data Transfer Objects (AuthDtos, TaskDtos, AdminDtos, ChatDtos...)
│   ├── Hubs/                      # SignalR Real-time Hubs (TaskHub)
│   ├── Migrations/                # EF Core Database Migrations
│   ├── Models/                    # Domain Entities & OOP Policies
│   │   ├── BaseEntity.cs          # Base abstract class có virtual validation & display methods
│   │   ├── User.cs                # Entity User với rich domain behaviors
│   │   ├── TaskItem.cs            # Entity Task với quy trình duyệt bài
│   │   ├── Department.cs          # Entity Phòng ban
│   │   ├── ChatMessage.cs         # Entity Tin nhắn
│   │   └── Policies/              # Polymorphic Role Permission Policies
│   │       └── RolePermissionPolicy.cs
│   ├── Services/                  # Business Logic Services (IUserService, ITaskService, IChatService...)
│   ├── Program.cs                 # App Startup Configuration (CORS, JWT, SignalR, DI)
│   └── appsettings.json           # Connection Strings & JWT Settings
│
└── frontend/                      # Frontend - React (Vite) SPA
    ├── src/
    │   ├── api/                   # Axios Client & SignalR Service Integration
    │   ├── components/            # Reusable UI Components (Navbar, Sidebar, TaskCard, Modal...)
    │   ├── context/               # React Context (AuthContext, SignalRContext...)
    │   ├── hooks/                 # Custom React Hooks (useTasks, useChat, useManagerDashboard...)
    │   ├── pages/                 # Application Pages (Login, Dashboard, Tasks, Admin, Chat...)
    │   ├── App.jsx                # Main Application Component & Routes
    │   └── main.jsx               # React Entry Point
    ├── tailwind.config.js         # TailwindCSS Configuration
    └── package.json               # Frontend Dependencies & Scripts
```

---

## 🚀 Hướng Dẫn Cài Đặt & Chạy Ứng Dụng

### Yêu Cầu Tiền Đề
- **.NET 10 SDK** trở lên
- **Node.js** (v18.x hoặc mới hơn) & **npm**
- **PostgreSQL** Database đang hoạt động

---

### 1. Cấu Hình & Chạy Backend (ASP.NET Core)

1. **Di chuyển vào thư mục backend**:
   ```bash
   cd project_CRUD
   ```

2. **Cấu hình chuỗi kết nối Database & JWT** trong `appsettings.json`:
   ```json
   {
     "ConnectionStrings": {
       "DefaultConnection": "Host=localhost;Port=5432;Database=project_crud_db;Username=postgres;Password=your_password"
     },
     "Jwt": {
       "Secret": "YourSuperSecretKeyHereWithMinimum32CharactersLength!",
       "Issuer": "project_CRUD",
       "Audience": "project_CRUD_Users"
     }
   }
   ```

3. **Cập nhật Database (Migration)**:
   ```bash
   dotnet ef database update
   ```

4. **Khởi chạy Backend API Server**:
   ```bash
   dotnet run
   ```
   *Backend sẽ mặc định chạy trên HTTP / HTTPS (ví dụ: `http://localhost:5000` hoặc `https://localhost:7000`).*

---

### 2. Cài Đặt & Chạy Frontend (React)

1. **Di chuyển vào thư mục frontend**:
   ```bash
   cd frontend
   ```

2. **Cài đặt thư viện phụ thuộc (Dependencies)**:
   ```bash
   npm install
   ```

3. **Khởi chạy ứng dụng Frontend ở chế độ Dev**:
   ```bash
   npm run dev
   ```
   *Frontend sẽ chạy trên cổng Vite (thường là `http://localhost:5173` hoặc `http://localhost:5175`).*

---

## 📡 Các API Endpoints Chính

### Auth API (`/api/auth`)
- `POST /api/auth/login` - Đăng nhập tài khoản & nhận JWT Token
- `POST /api/auth/register` - Đăng ký tài khoản mới (Employee)

### Task API (`/api/tasks`)
- `GET /api/tasks` - Lấy danh sách task (có phân trang, lọc theo trạng thái/độ ưu tiên)
- `GET /api/tasks/{id}` - Lấy chi tiết task
- `POST /api/tasks` - Tạo task mới (Manager / Admin)
- `PUT /api/tasks/{id}` - Cập nhật thông tin task
- `PATCH /api/tasks/{id}/status` - Cập nhật trạng thái task
- `POST /api/tasks/{id}/submit` - Nhân viên nộp báo cáo hoàn thành
- `POST /api/tasks/{id}/approve` - Manager phê duyệt task
- `POST /api/tasks/{id}/request-revision` - Manager yêu cầu chỉnh sửa task

### Admin API (`/api/admin`)
- `GET /api/admin/dashboard-summary` - Thống kê dữ liệu Dashboard
- `GET /api/admin/users` - Danh sách người dùng
- `POST /api/admin/users` - Tạo tài khoản mới (Gán Role, Phòng ban, Manager)
- `PUT /api/admin/users/{id}` - Cập nhật thông tin tài khoản
- `PATCH /api/admin/users/{id}/toggle-status` - Khóa / Mở khóa tài khoản
- `POST /api/admin/users/{id}/reset-password` - Đặt lại mật khẩu
- `GET /api/admin/departments` - Danh sách phòng ban
- `POST /api/admin/departments` - Tạo phòng ban mới

### Chat API & WebSockets (`/api/chat` & `/hubs/task`)
- `GET /api/chat/users` - Lấy danh sách người dùng được phép chat
- `GET /api/chat/conversation/{otherUserId}` - Lấy lịch sử tin nhắn 1-1
- `POST /api/chat/send` - Gửi tin nhắn
- `WebSocket /hubs/task` - Kết nối Real-time SignalR Hub (nhận tin nhắn & sự kiện tức thì)

---

## 📝 Giấy Phép & Đóng Góp

Dự án phục vụ mục đích học tập và phát triển ứng dụng quản lý doanh nghiệp theo chuẩn kiến trúc sạch (Clean Architecture & Rich Domain Model).
