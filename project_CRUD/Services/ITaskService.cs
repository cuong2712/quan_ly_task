using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using project_CRUD.DTOs;

namespace project_CRUD.Services
{
    public interface ITaskService
    {
        Task<PagedResultDto<TaskResponseDto>> GetAllTasksAsync(
            string? status, string? priority, int? targetUserId, int pageNumber, int pageSize, int currentUserId, string role);

        Task<TaskResponseDto?> GetTaskByIdAsync(int id, int currentUserId, string role);

        Task<TaskResponseDto> CreateTaskAsync(TaskCreateDto taskCreateDto, int currentUserId, string role = "Manager");

        Task<bool> UpdateTaskAsync(int id, TaskUpdateDto taskUpdateDto, int currentUserId, string role);

        Task<bool> UpdateStatusAsync(int id, string status, int currentUserId, string role);

        Task<bool> DeleteTaskAsync(int id, int currentUserId, string role);

        Task<bool> UpdateTaskDatesAsync(int id, DateTime startDate, DateTime dueDate, int currentUserId, string role);

        Task<IEnumerable<TaskResponseDto>?> GetTasksByUserIdAsync(int targetUserId, int currentUserId, string role);

        Task<bool> SubmitTaskAsync(int id, SubmitTaskDto dto, int currentUserId);

        Task<bool> ApproveTaskAsync(int id, int currentUserId, string role);

        Task<bool> RequestRevisionAsync(int id, string? feedback, int currentUserId, string role);
    }
}