import axiosClient from './axiosClient';

// Helper lấy JWT Token từ localStorage để đính kèm vào Header an toàn
const getAuthHeader = () => {
    let token = localStorage.getItem('token') || localStorage.getItem('accessToken');
    
    if (!token) {
        try {
            const userObj = JSON.parse(localStorage.getItem('currentUser') || localStorage.getItem('user') || '{}');
            token = userObj?.token || userObj?.accessToken;
        } catch (e) {
            token = null;
        }
    }

    if (token && token.startsWith('Bearer ')) {
        token = token.replace(/^Bearer\s+/i, '');
    }

    return token ? { Authorization: `Bearer ${token}` } : {};
};

// Helper chuẩn hóa ngày giờ sang định dạng ISO phù hợp với C# DateTime
const sanitizeDate = (dateVal) => {
    if (!dateVal) return null;
    if (typeof dateVal === 'string') {
        let cleaned = dateVal.replace('Z', '').split('+')[0];
        if (cleaned.length === 10) {
            cleaned += 'T00:00:00';
        } else if (cleaned.includes('T')) {
            cleaned = cleaned.substring(0, 19);
        }
        return cleaned;
    }
    return dateVal;
};

// ==========================================
// 🟢 CÁC API QUẢN LÝ TASK (TaskController.cs)
// ==========================================

// 1. Lấy danh sách Task (GET /api/tasks)
export const getTasks = async (status, priority, targetUserId, pageNumber = 1, pageSize = 10) => {
    const params = {};
    if (status) params.status = status;
    if (priority) params.priority = priority;
    if (targetUserId) params.targetUserId = targetUserId;
    params.pageNumber = pageNumber;
    params.pageSize = pageSize;

    const response = await axiosClient.get('/tasks', { 
        params, 
        headers: getAuthHeader() 
    });
    return response.data;
};

// 2. Lấy danh sách Task theo User ID cụ thể (GET /api/tasks/user/{userId})
export const getTasksByUser = async (userId) => {
    const response = await axiosClient.get(`/tasks/user/${userId}`, {
        headers: getAuthHeader()
    });
    return response.data;
};

// 3. Tạo Task mới (POST /api/tasks)
export const createTask = async (taskData) => {
    const payload = {
        ...taskData,
        startDate: sanitizeDate(taskData.startDate),
        dueDate: sanitizeDate(taskData.dueDate)
    };
    const response = await axiosClient.post('/tasks', payload, {
        headers: getAuthHeader()
    });
    return response.data;
};

// 4. Cập nhật toàn bộ Task (PUT /api/tasks/{id})
export const updateTask = async (id, taskData) => {
    const payload = {
        ...taskData,
        startDate: sanitizeDate(taskData.startDate),
        dueDate: sanitizeDate(taskData.dueDate)
    };
    const response = await axiosClient.put(`/tasks/${id}`, payload, {
        headers: getAuthHeader()
    });
    return response.data;
};

// 🟢 5. Cập nhật nhanh trạng thái Task (PATCH /api/tasks/{id}/status) - ĐÃ BẮT BÀI BÓC TÁCH DỮ LIỆU
export const updateTaskStatus = async (id, statusData) => {
    // Trích xuất chính xác chuỗi status cho dù đầu vào là "In Progress" hay { status: "In Progress" }
    const cleanStatus = typeof statusData === 'object' && statusData !== null 
        ? (statusData.status || statusData.Status || '') 
        : String(statusData || '');

    const response = await axiosClient.patch(`/tasks/${id}/status`, 
        { status: cleanStatus }, 
        { headers: getAuthHeader() }
    );
    return response.data;
};

// 6. Cập nhật nhanh thời gian Task (PATCH /api/tasks/{id}/dates)
export const updateTaskDates = async (id, startDate, dueDate) => {
    const payload = {
        startDate: sanitizeDate(startDate),
        dueDate: sanitizeDate(dueDate)
    };
    const response = await axiosClient.patch(`/tasks/${id}/dates`, payload, {
        headers: getAuthHeader()
    });
    return response.data;
};

// 🟢 7. Nộp Task - Báo cáo kết quả (POST /api/tasks/{id}/submit) - ĐÃ BẢO VỆ CHUẨN DTO C#
export const submitTask = async (id, submissionData) => {
    const payload = {
        submissionNote: submissionData?.submissionNote || submissionData?.note || submissionData?.submissionContent || '',
        submissionUrl: submissionData?.submissionUrl || submissionData?.fileUrl || ''
    };

    const response = await axiosClient.post(`/tasks/${id}/submit`, payload, {
        headers: getAuthHeader()
    });
    return response.data;
};

// 🟢 7b. Manager Yêu cầu sửa lại Task (POST /api/tasks/{id}/request-revision)
export const requestTaskRevision = async (id, feedback) => {
    const cleanFeedback = typeof feedback === 'object' ? (feedback.feedback || '') : String(feedback || '');
    const response = await axiosClient.post(`/tasks/${id}/request-revision`, 
        { feedback: cleanFeedback }, 
        { headers: getAuthHeader() }
    );
    return response.data;
};

// 🟢 7c. Manager Phê duyệt hoàn thành Task (POST /api/tasks/{id}/approve)
export const approveTask = async (id) => {
    const response = await axiosClient.post(`/tasks/${id}/approve`, {}, {
        headers: getAuthHeader()
    });
    return response.data;
};

// 8. Xóa Task (DELETE /api/tasks/{id})
export const deleteTask = async (id) => {
    const response = await axiosClient.delete(`/tasks/${id}`, {
        headers: getAuthHeader()
    });
    return response.data;
};

// ==========================================
// 🟢 CÁC API CHAT 1-1 (ChatController.cs)
// ==========================================

// 9. Lấy danh sách danh bạ người dùng để chat (GET /api/chat/users)
export const getChatUsers = async () => {
    const response = await axiosClient.get('/chat/users', {
        headers: getAuthHeader()
    });
    return response.data;
};

// 10. Lấy lịch sử trò chuyện 1-1 với một người khác (GET /api/chat/conversation/{otherUserId})
export const getConversation = async (otherUserId, pageNumber = 1, pageSize = 20) => {
    const response = await axiosClient.get(`/chat/conversation/${otherUserId}`, {
        params: { pageNumber, pageSize },
        headers: getAuthHeader()
    });
    return response.data;
};

// 11. Gửi tin nhắn cho người dùng khác (POST /api/chat)
export const sendChatMessage = async (receiverId, message) => {
    const response = await axiosClient.post('/chat', { receiverId, message }, {
        headers: getAuthHeader()
    });
    return response.data;
};

export const taskService = {
    getTasks,
    getTasksByUser,
    createTask,
    updateTask,
    updateTaskStatus,
    updateTaskDates,
    submitTask,
    requestTaskRevision,
    approveTask,
    deleteTask,
    getChatUsers,
    getConversation,
    sendChatMessage,
};

export default taskService;