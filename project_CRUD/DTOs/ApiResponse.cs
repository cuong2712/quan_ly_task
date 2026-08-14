using System.Text.Json.Serialization;

namespace project_CRUD.DTOs
{
    public class ApiResponse<T>
    {
        public int Code { get; set; } = 200;

        
        // nhưngopertyNa JsonPrme vẫn giữ là "success" khi xuất ra JSON trên Postman.
        [JsonPropertyName("success")]
        public bool IsSuccess { get; set; }

        public string Message { get; set; } = string.Empty;

        public T? Data { get; set; }

        // 1. Hàm tạo phản hồi thành công
        public static ApiResponse<T> Success(T data, string message = "Thành công", int code = 200)
        {
            return new ApiResponse<T>
            {
                Code = code,
                IsSuccess = true,
                Message = message,
                Data = data
            };
        }

        public static ApiResponse<T> SuccessResult(T data, string message = "Thành công", int code = 200)
        {
            return Success(data, message, code);
        }

        // 2. Các hàm tạo phản hồi thất bại (Overload linh hoạt tham số)
        public static ApiResponse<T> Fail(string message, int code = 400, T? data = default)
        {
            return new ApiResponse<T>
            {
                Code = code,
                IsSuccess = false,
                Message = message,
                Data = data
            };
        }

        public static ApiResponse<T> Fail(int code, string message, T? data = default)
        {
            return Fail(message, code, data);
        }

        public static ApiResponse<T> FailResult(int code, string message, T? data = default)
        {
            return Fail(message, code, data);
        }
    }
}