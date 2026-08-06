import axios from 'axios';

const axiosClient = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
    headers: {
        'Content-Type': 'application/json',
    },
});

// Tự động gán JWT Token xác thực vào Header Authorization
axiosClient.interceptors.request.use((config) => {
    // 🟢 1. Lấy Token trực tiếp từ localStorage (Lưu lúc đăng nhập)
    let token = localStorage.getItem('token');

    // 🟢 2. Dự phòng: Nếu token lưu bên trong Object 'currentUser'
    if (!token) {
        const savedUser = localStorage.getItem('currentUser');
        if (savedUser) {
            try {
                const user = JSON.parse(savedUser);
                token = user?.token;
            } catch (e) {
                console.error("Lỗi đọc thông tin user từ LocalStorage:", e);
            }
        }
    }

    // 🟢 3. Đính kèm Token theo đúng định dạng chuẩn JWT Bearer
    if (token) {
        config.headers['Authorization'] = `Bearer ${token}`;
    }

    return config;
}, (error) => {
    return Promise.reject(error);
});

export default axiosClient;