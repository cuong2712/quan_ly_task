import React, { useState } from 'react';
import { useAuthHeader } from '../context/AuthHeaderContext';
import { useNavigate } from 'react-router-dom';
import axiosClient from '../api/axiosClient';

export default function LoginPage() {
    // Chế độ: true = Đăng nhập, false = Đăng ký
    const [isLoginMode, setIsLoginMode] = useState(true);

    // States Form
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [role, setRole] = useState('Employee');

    // States Trạng thái & Thông báo
    const [errorMessage, setErrorMessage] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [loading, setLoading] = useState(false);

    const { login } = useAuthHeader();
    const navigate = useNavigate();

    // Reset Form khi chuyển Tab
    const handleSwitchTab = (isLogin) => {
        setIsLoginMode(isLogin);
        setUsername('');
        setPassword('');
        setConfirmPassword('');
        setRole('Employee');
        setErrorMessage('');
        setSuccessMessage('');
    };

    // Xử lý gửi Form Đăng nhập / Đăng ký
    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMessage('');
        setSuccessMessage('');

        // 🟢 1. XỬ LÝ ĐĂNG NHẬP
        if (isLoginMode) {
            if (!username.trim() || !password) {
                setErrorMessage('Vui lòng nhập tên đăng nhập và mật khẩu.');
                return;
            }

            try {
                setLoading(true);
                const res = await axiosClient.post('/auth/login', {
                    username: username.trim(),
                    password: password
                });

                // Kiểm tra phản hồi từ Backend
                if (res.data?.code === 200 || res.data?.success) {
                    const authData = res.data.data;
                    
                    // Lưu JWT Token & Thông tin User vào LocalStorage
                    localStorage.setItem('token', authData.token);
                    localStorage.setItem('currentUser', JSON.stringify(authData));

                    if (login) login(authData);
                    navigate('/');
                } else {
                    setErrorMessage(res.data?.message || 'Tên đăng nhập hoặc mật khẩu không chính xác.');
                }
            } catch (err) {
                console.error('Lỗi đăng nhập:', err);
                setErrorMessage(err.response?.data?.message || 'Không thể kết nối đến máy chủ Backend.');
            } finally {
                setLoading(false);
            }
        } 
        // 🟢 2. XỬ LÝ ĐĂNG KÝ TÀI KHOẢN
        else {
            if (!username.trim() || !password || !confirmPassword) {
                setErrorMessage('Vui lòng nhập đầy đủ các thông tin bắt buộc.');
                return;
            }

            if (password !== confirmPassword) {
                setErrorMessage('Mật khẩu nhập lại không khớp.');
                return;
            }

            // Validate mật khẩu theo quy định Backend
            const hasUpper = /[A-Z]/.test(password);
            const hasDigit = /[0-9]/.test(password);
            const hasForbiddenChar = /[.,]/.test(password);

            if (!hasUpper || !hasDigit || hasForbiddenChar) {
                setErrorMessage('Mật khẩu phải chứa ít nhất 1 chữ in hoa, 1 chữ số và KHÔNG chứa dấu chấm (.) hoặc dấu phẩy (,).');
                return;
            }

            try {
                setLoading(true);
                const res = await axiosClient.post('/auth/register', {
                    username: username.trim(),
                    password: password,
                    role: role
                });

                if (res.data?.code === 200 || res.data?.success) {
                    const authData = res.data.data;
                    
                    localStorage.setItem('token', authData.token);
                    localStorage.setItem('currentUser', JSON.stringify(authData));

                    if (login) login(authData);
                    setSuccessMessage('Đăng ký tài khoản thành công! Đang đăng nhập...');
                    
                    setTimeout(() => {
                        navigate('/');
                    }, 1200);
                } else {
                    setErrorMessage(res.data?.message || 'Đăng ký tài khoản thất bại.');
                }
            } catch (err) {
                console.error('Lỗi đăng ký:', err);
                setErrorMessage(err.response?.data?.message || 'Đăng ký thất bại. Tên đăng nhập có thể đã bị trùng.');
            } finally {
                setLoading(false);
            }
        }
    };

    return (
        <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden border">
                
                {/* Tab chuyển đổi Đăng nhập / Đăng ký */}
                <div className="flex border-b">
                    <button
                        type="button"
                        onClick={() => handleSwitchTab(true)}
                        className={`flex-1 py-4 text-center font-bold text-sm transition cursor-pointer ${
                            isLoginMode 
                                ? 'bg-white text-blue-600 border-b-2 border-blue-600' 
                                : 'bg-gray-50 text-gray-500 hover:text-gray-700'
                        }`}
                    >
                        🔑 Đăng Nhập
                    </button>
                    <button
                        type="button"
                        onClick={() => handleSwitchTab(false)}
                        className={`flex-1 py-4 text-center font-bold text-sm transition cursor-pointer ${
                            !isLoginMode 
                                ? 'bg-white text-blue-600 border-b-2 border-blue-600' 
                                : 'bg-gray-50 text-gray-500 hover:text-gray-700'
                        }`}
                    >
                        📝 Đăng Ký
                    </button>
                </div>

                <div className="p-8">
                    <div className="text-center mb-6">
                        <h1 className="text-2xl font-bold text-gray-800">
                            {isLoginMode ? 'Chào Mừng Trở Lại' : 'Tạo Tài Khoản Mới'}
                        </h1>
                        <p className="text-xs text-gray-500 mt-1">
                            {isLoginMode 
                                ? 'Vui lòng nhập tài khoản để tiếp tục làm việc' 
                                : 'Điền thông tin bên dưới để khởi tạo tài khoản hệ thống'
                                
                            }
                        </p>
                    </div>

                    {/* Alert Thông báo Lỗi */}
                    {errorMessage && (
                        <div className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-xs rounded leading-relaxed">
                            ⚠️ {errorMessage}
                        </div>
                    )}

                    {/* Alert Thông báo Thành công */}
                    {successMessage && (
                        <div className="mb-4 p-3 bg-green-50 border-l-4 border-green-500 text-green-700 text-xs rounded leading-relaxed">
                            ✅ {successMessage}
                        </div>
                    )}

                    {/* Form Điền Dữ Liệu */}
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-xs font-semibold text-gray-700 mb-1 uppercase">
                                Tên đăng nhập <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                required
                                placeholder="Nhập username..."
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                className="w-full p-3 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 transition bg-gray-50 focus:bg-white"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-gray-700 mb-1 uppercase">
                                Mật khẩu <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="password"
                                required
                                placeholder="Nhập mật khẩu..."
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full p-3 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 transition bg-gray-50 focus:bg-white"
                            />
                        </div>

                        {/* Các trường bổ sung khi ĐĂNG KÝ */}
                        {!isLoginMode && (
                            <>
                                <div>
                                    <label className="block text-xs font-semibold text-gray-700 mb-1 uppercase">
                                        Xác nhận mật khẩu <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="password"
                                        required
                                        placeholder="Nhập lại mật khẩu..."
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        className="w-full p-3 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 transition bg-gray-50 focus:bg-white"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-gray-700 mb-1 uppercase">
                                        Vai trò (Role)
                                    </label>
                                    <select
                                        value={role}
                                        onChange={(e) => setRole(e.target.value)}
                                        className="w-full p-3 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 transition bg-gray-50"
                                    >
                                        <option value="Employee">Employee (Nhân viên)</option>
                                        <option value="Manager">Manager (Quản lý)</option>
                                    </select>
                                </div>

                                {/* Ghi chú quy định đặt mật khẩu */}
                                <div className="p-3 bg-blue-50 rounded-lg text-[11px] text-blue-800 space-y-1">
                                    <p className="font-bold">📌 Quy tắc đặt mật khẩu:</p>
                                    <ul className="list-disc list-inside space-y-0.5 text-blue-700">
                                        <li>Chứa ít nhất 1 chữ cái in hoa (A-Z)</li>
                                        <li>Chứa ít nhất 1 chữ số (0-9)</li>
                                        <li>Không được chứa dấu chấm (.) hoặc phẩy (,)</li>
                                    </ul>
                                </div>
                            </>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm rounded-lg transition shadow-md disabled:opacity-50 cursor-pointer mt-2"
                        >
                            {loading ? 'Đang xử lý...' : (isLoginMode ? 'Đăng Nhập' : 'Tạo Tài Khoản')}
                        </button>
                    </form>

                    {/* Nút hỗ trợ chuyển đổi ở chân trang */}
                    <div className="mt-6 text-center text-xs text-gray-500 border-t pt-4">
                        {isLoginMode ? (
                            <p>
                                Chưa có tài khoản?{' '}
                                <button
                                    type="button"
                                    onClick={() => handleSwitchTab(false)}
                                    className="text-blue-600 font-bold hover:underline cursor-pointer"
                                >
                                    Đăng ký ngay
                                </button>
                            </p>
                        ) : (
                            <p>
                                Đã có tài khoản?{' '}
                                <button
                                    type="button"
                                    onClick={() => handleSwitchTab(true)}
                                    className="text-blue-600 font-bold hover:underline cursor-pointer"
                                >
                                    Đăng nhập
                                </button>
                            </p>
                        )}
                    </div>
                </div>

            </div>
        </div>
    );
}