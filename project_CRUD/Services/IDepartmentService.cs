using project_CRUD.DTOs;
using project_CRUD.Models;

namespace project_CRUD.Services
{
    public interface IDepartmentService
    {
        Task<IEnumerable<DepartmentResponseDto>> GetDepartmentsAsync();
        Task<DepartmentResponseDto?> GetDepartmentByIdAsync(int id);
        Task<DepartmentResponseDto> CreateDepartmentAsync(DepartmentDto dto);
        Task<bool> UpdateDepartmentAsync(int id, DepartmentDto dto);
        Task<bool> DeleteDepartmentAsync(int id);
    }
}
