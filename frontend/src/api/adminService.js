import axiosClient from './axiosClient';

// ==========================================
// I. QUẢN LÝ NGƯỜI DÙNG (USERS)
// ==========================================

// 1. Lấy danh sách User có phân trang & lọc
export const getAllUsers = async (params = {}) => {
    const response = await axiosClient.get('/admin/users', { params });
    return response.data;
};

// 1b. Lấy toàn bộ danh sách User (dùng cho dropdown/modal)
export const getAllUsersList = async () => {
    const response = await axiosClient.get('/admin/all-users');
    return response.data;
};

// 2. Tạo tài khoản mới từ Admin
export const createUserByAdmin = async (userData) => {
    const response = await axiosClient.post('/admin/users', userData);
    return response.data;
};

// 3. Cập nhật Role, Manager, Department của User
export const updateUserByAdmin = async (id, userData) => {
    const response = await axiosClient.put(`/admin/users/${id}`, userData);
    return response.data;
};

// 4. Khóa / Mở khóa tài khoản
export const toggleUserStatus = async (id) => {
    const response = await axiosClient.patch(`/admin/users/${id}/toggle-status`);
    return response.data;
};

// 5. Reset mật khẩu User
export const resetUserPassword = async (id, newPassword) => {
    const response = await axiosClient.post(`/admin/users/${id}/reset-password`, { newPassword });
    return response.data;
};

// 5b. Xóa tài khoản User
export const deleteUserByAdmin = async (id) => {
    const response = await axiosClient.delete(`/admin/users/${id}`);
    return response.data;
};

// 10. Lấy tóm tắt dashboard (counts)
export const getDashboardSummary = async () => {
    const response = await axiosClient.get('/admin/dashboard-summary');
    return response.data;
};

// ==========================================
// II. QUẢN LÝ PHÒNG BAN (DEPARTMENTS)
// ==========================================

// 6. Lấy danh sách Phòng ban
export const getDepartments = async () => {
    const response = await axiosClient.get('/admin/departments');
    return response.data;
};

// 7. Tạo Phòng ban mới
export const createDepartment = async (deptData) => {
    const response = await axiosClient.post('/admin/departments', deptData);
    return response.data;
};

// 8. Cập nhật Phòng ban
export const updateDepartment = async (id, deptData) => {
    const response = await axiosClient.put(`/admin/departments/${id}`, deptData);
    return response.data;
};

// 9. Xóa Phòng ban
export const deleteDepartment = async (id) => {
    const response = await axiosClient.delete(`/admin/departments/${id}`);
    return response.data;
};