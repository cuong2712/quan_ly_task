import React, { useState, useEffect } from 'react';
import { getChatUsers } from '../api/taskService';

export default function TaskFormModal({ isOpen, onClose, onSubmit, initialData }) {
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [priority, setPriority] = useState('Medium');
    const [userId, setUserId] = useState('');
    const [startDate, setStartDate] = useState('');
    const [dueDate, setDueDate] = useState('');

    // Danh sách thành viên lấy từ Backend DB
    const [users, setUsers] = useState([]);
    const [loadingUsers, setLoadingUsers] = useState(false);

    // Tải toàn bộ người dùng trong hệ thống
    useEffect(() => {
        if (isOpen) {
            const fetchUsers = async () => {
                setLoadingUsers(true);
                try {
                    const res = await getChatUsers();
                    const list = Array.isArray(res) ? res : (res?.data || res?.data?.data || []);
                    setUsers(list);
                    if (list.length > 0 && !userId && !initialData) {
                        setUserId(list[0].id);
                    }
                } catch (error) {
                    console.error('Lỗi tải danh sách người dùng:', error);
                } finally {
                    setLoadingUsers(false);
                }
            };
            fetchUsers();
        }
    }, [isOpen]);

    // Format ngày giờ hiển thị trên ô input date
    const formatDateForInput = (dateStr) => {
        if (!dateStr) return '';
        const d = new Date(dateStr);
        return d.toISOString().split('T')[0];
    };

    useEffect(() => {
        if (initialData) {
            setTitle(initialData.title || '');
            setDescription(initialData.description || '');
            setPriority(initialData.priority || 'Medium');
            setUserId(initialData.userId || '');
            setStartDate(formatDateForInput(initialData.startDate));
            setDueDate(formatDateForInput(initialData.dueDate));
        } else {
            setTitle('');
            setDescription('');
            setPriority('Medium');
            setStartDate('');
            setDueDate('');
        }
    }, [initialData, isOpen]);

    if (!isOpen) return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!title.trim()) return alert('Vui lòng nhập tiêu đề task!');
        if (!userId) return alert('Vui lòng chọn người thực hiện!');

        onSubmit({
            title: title.trim(),
            description: description.trim(),
            priority,
            userId: Number(userId),
            startDate: startDate || null,
            dueDate: dueDate || null
        });
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl p-6 w-full max-w-lg shadow-2xl space-y-4">
                <div className="flex justify-between items-center border-b pb-3">
                    <h3 className="font-bold text-lg text-gray-800">
                        {initialData ? `✏️ Chỉnh sửa Task #${initialData.id}` : '➕ Giao Task Mới'}
                    </h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 font-bold text-lg cursor-pointer">
                        ✕
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">
                            Tiêu đề Task <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            required
                            placeholder="Nhập tiêu đề công việc..."
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            className="w-full p-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">Mô tả công việc</label>
                        <textarea
                            rows="3"
                            placeholder="Mô tả chi tiết nội dung công việc..."
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            className="w-full p-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-semibold text-gray-700 mb-1">
                                Người thực hiện <span className="text-red-500">*</span>
                            </label>
                            <select
                                value={userId}
                                onChange={(e) => setUserId(e.target.value)}
                                className="w-full p-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50"
                            >
                                {loadingUsers ? (
                                    <option>Đang tải danh sách...</option>
                                ) : users.length > 0 ? (
                                    users.map((u) => (
                                        <option key={u.id} value={u.id}>
                                            {u.username} ({u.role || 'User'})
                                        </option>
                                    ))
                                ) : (
                                    <option value="">Không có thành viên nào</option>
                                )}
                            </select>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-gray-700 mb-1">Mức ưu tiên</label>
                            <select
                                value={priority}
                                onChange={(e) => setPriority(e.target.value)}
                                className="w-full p-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50"
                            >
                                <option value="Low">Thấp (Low)</option>
                                <option value="Medium">Trung bình (Medium)</option>
                                <option value="High">Cao (High)</option>
                            </select>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-semibold text-gray-700 mb-1">Ngày bắt đầu</label>
                            <input
                                type="date"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                className="w-full p-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-gray-700 mb-1">Hạn chót (DueDate)</label>
                            <input
                                type="date"
                                value={dueDate}
                                onChange={(e) => setDueDate(e.target.value)}
                                className="w-full p-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                    </div>

                    <div className="flex justify-end gap-2 border-t pt-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-lg text-sm font-medium cursor-pointer"
                        >
                            Hủy
                        </button>
                        <button
                            type="submit"
                            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold cursor-pointer shadow"
                        >
                            {initialData ? 'Lưu cập nhật' : 'Xác nhận giao Task'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}