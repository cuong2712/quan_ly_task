using Microsoft.EntityFrameworkCore;
using project_CRUD.Data;
using project_CRUD.DTOs;
using project_CRUD.Models;

namespace project_CRUD.Services
{
    public class DepartmentService : IDepartmentService
    {
        private readonly AppDbContext _context;

        public DepartmentService(AppDbContext context)
        {
            _context = context;
        }

        public async Task<IEnumerable<DepartmentResponseDto>> GetDepartmentsAsync()
        {
            return await _context.Departments
                .AsNoTracking()
                .Select(d => new DepartmentResponseDto
                {
                    Id = d.Id,
                    Name = d.Name,
                    Description = d.Description,
                    CreatedAt = d.CreatedAt,
                    MemberCount = d.Users.Count,
                    ManagerId = d.Users.Where(u => u.Role == "Manager").Select(u => (int?)u.Id).FirstOrDefault(),
                    ManagerName = d.Users.Where(u => u.Role == "Manager").Select(u => u.Username).FirstOrDefault()
                })
                .ToListAsync();
        }

        public async Task<DepartmentResponseDto?> GetDepartmentByIdAsync(int id)
        {
            var dept = await _context.Departments
                .AsNoTracking()
                .Include(d => d.Users)
                .FirstOrDefaultAsync(d => d.Id == id);

            if (dept == null) return null;

            var manager = dept.Users.FirstOrDefault(u => u.Role == "Manager");

            return new DepartmentResponseDto
            {
                Id = dept.Id,
                Name = dept.Name,
                Description = dept.Description,
                CreatedAt = dept.CreatedAt,
                MemberCount = dept.Users.Count,
                ManagerId = manager?.Id,
                ManagerName = manager?.Username
            };
        }

        public async Task<DepartmentResponseDto> CreateDepartmentAsync(DepartmentDto dto)
        {
            var dept = Department.Create(dto.Name, dto.Description);
            _context.Departments.Add(dept);
            await _context.SaveChangesAsync();
            return new DepartmentResponseDto
            {
                Id = dept.Id,
                Name = dept.Name,
                Description = dept.Description,
                CreatedAt = dept.CreatedAt,
                MemberCount = 0
            };
        }

        public async Task<bool> UpdateDepartmentAsync(int id, DepartmentDto dto)
        {
            var dept = await _context.Departments.FindAsync(id);
            if (dept == null) return false;

            dept.SetName(dto.Name);
            dept.SetDescription(dto.Description);
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<bool> DeleteDepartmentAsync(int id)
        {
            var dept = await _context.Departments.FindAsync(id);
            if (dept == null) return false;

            _context.Departments.Remove(dept);
            await _context.SaveChangesAsync();
            return true;
        }
    }
}
