import React from 'react';
import { useEmployeeDashboard } from '../hooks/useEmployeeDashboard';

export default function EmployeeDashboard() {
    const {
        user,
        tasks,
        statusFilter, setStatusFilter,
        priorityFilter, setPriorityFilter,
        dueFilter, setDueFilter,
        currentPage, setCurrentPage,
        totalPages, totalCount,
        selectedTask, isDetailOpen, setIsDetailOpen,
        isSubmitModalOpen, setIsSubmitModalOpen, 
        submittingTask,
        submissionNote, setSubmissionNote, 
        submissionUrl, setSubmissionUrl,
        isChatOpen, setIsChatOpen, 
        chatUsers, selectedChatUser,
        messages, inputMessage, setInputMessage, messagesEndRef,
        notifications, showNotiDropdown, setShowNotiDropdown,
        toasts, removeToast, unreadChatCount,
        fetchMyTasks,
        handleUpdateStatus,
        handleOpenDetail,
        handleOpenSubmitModal,
        handleSubmitTask,
        handleOpenChatModal,
        handleSelectContact,
        handleSendMessage
    } = useEmployeeDashboard();

    const doneCount = tasks.filter(t => t.status === 'Done').length;
    const submittedCount = tasks.filter(t => t.status === 'Submitted').length;
    const inProgressCount = tasks.filter(t => t.status === 'In Progress').length;

    const formatDateTime = (dateStr) => {
        if (!dateStr) return 'N/A';
        return new Date(dateStr).toLocaleString('vi-VN', {
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit'
        });
    };

    return (
        <div className="space-y-6 relative">

            {/* 🟢 TOAST NOTIFICATION POPUP (Góc trên bên phải) */}
            <div className="fixed top-5 right-5 z-50 space-y-3 max-w-sm w-full pointer-events-none">
                {toasts.map((t) => (
                    <div
                        key={t.id}
                        className={`pointer-events-auto p-4 rounded-xl shadow-2xl bg-white border-l-4 transition-all duration-300 flex items-start justify-between ${
                            t.type === 'chat' ? 'border-indigo-600 bg-indigo-50/90' :
                            t.type === 'success' ? 'border-green-500 bg-green-50/90' :
                            'border-blue-500 bg-blue-50/90'
                        }`}
                    >
                        <div>
                            <p className="font-bold text-sm text-gray-800">{t.title}</p>
                            <p className="text-xs text-gray-600 mt-1 leading-relaxed">{t.message}</p>
                        </div>
                        <button onClick={() => removeToast(t.id)} className="text-gray-400 hover:text-gray-600 font-bold ml-3 text-sm cursor-pointer">
                            ✕
                        </button>
                    </div>
                ))}
            </div>

            {/* Header + Chuông Thông Báo + Nút Chat */}
            <div className="bg-white p-6 rounded-xl shadow flex justify-between items-center flex-wrap gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800">Bảng công việc của tôi</h1>
                    <p className="text-sm text-gray-500">Xin chào, <b>{user?.username}</b> ({user?.role})</p>
                </div>

                <div className="flex items-center gap-3 relative">
                    <button
                        onClick={() => handleOpenChatModal()}
                        className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold cursor-pointer shadow-md flex items-center gap-2 relative transition"
                    >
                        💬 Tin nhắn Chat
                        {unreadChatCount > 0 && (
                            <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[11px] font-extrabold w-5 h-5 rounded-full flex items-center justify-center animate-bounce shadow">
                                {unreadChatCount}
                            </span>
                        )}
                    </button>

                    <button
                        onClick={() => setShowNotiDropdown(!showNotiDropdown)}
                        className="p-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-sm font-medium relative cursor-pointer"
                        title="Thông báo"
                    >
                        🔔
                        {notifications.length > 0 && (
                            <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center animate-pulse">
                                {notifications.length}
                            </span>
                        )}
                    </button>

                    {showNotiDropdown && (
                        <div className="absolute right-12 top-14 w-80 bg-white border rounded-xl shadow-xl z-50 p-3 max-h-80 overflow-y-auto">
                            <h3 className="font-bold text-sm text-gray-700 border-b pb-2 mb-2">Thông báo mới nhất</h3>
                            {notifications.length > 0 ? (
                                notifications.map((n, idx) => (
                                    <div key={idx} className={`p-2.5 rounded-lg text-xs mb-1.5 ${
                                        n.type === 'warning' ? 'bg-amber-50 text-amber-800 border-l-2 border-amber-500' : 'bg-blue-50 text-blue-800 border-l-2 border-blue-500'
                                    }`}>
                                        {n.text}
                                    </div>
                                ))
                            ) : (
                                <p className="text-xs text-gray-400 text-center py-3">Không có thông báo mới</p>
                            )}
                        </div>
                    )}

                    <button onClick={fetchMyTasks} className="px-3.5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-sm font-medium cursor-pointer">
                        🔄 Tải lại
                    </button>
                </div>
            </div>

            {/* Thống kê nhanh */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-white p-4 rounded-xl shadow border-l-4 border-blue-500">
                    <p className="text-sm text-gray-500 font-medium">Tổng số công việc</p>
                    <p className="text-2xl font-bold text-gray-800">{totalCount}</p>
                </div>
                <div className="bg-white p-4 rounded-xl shadow border-l-4 border-purple-500">
                    <p className="text-sm text-gray-500 font-medium">Đã nộp / Chờ duyệt</p>
                    <p className="text-2xl font-bold text-purple-600">{submittedCount}</p>
                </div>
                <div className="bg-white p-4 rounded-xl shadow border-l-4 border-green-500">
                    <p className="text-sm text-gray-500 font-medium">Đã hoàn thành</p>
                    <p className="text-2xl font-bold text-green-600">{doneCount}</p>
                </div>
                <div className="bg-white p-4 rounded-xl shadow border-l-4 border-yellow-500">
                    <p className="text-sm text-gray-500 font-medium">Đang thực hiện</p>
                    <p className="text-2xl font-bold text-yellow-600">{inProgressCount}</p>
                </div>
            </div>

            {/* 🟢 THANH BỘ LỌC ĐA DẠNG (Lọc Trạng thái, Ưu tiên, Sắp hết hạn/Quá hạn) */}
            <div className="bg-white p-4 rounded-xl shadow flex flex-wrap gap-3 items-center justify-between">
                <div className="flex flex-wrap gap-3 items-center">
                    <select
                        className="p-2 border rounded-lg text-sm bg-gray-50 outline-none"
                        value={statusFilter}
                        onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
                    >
                        <option value="">Tất cả Trạng thái</option>
                        <option value="To Do">To Do</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Submitted">Submitted (Chờ duyệt)</option>
                        <option value="Done">Done</option>
                    </select>

                    <select
                        className="p-2 border rounded-lg text-sm bg-gray-50 outline-none"
                        value={priorityFilter}
                        onChange={(e) => { setPriorityFilter(e.target.value); setCurrentPage(1); }}
                    >
                        <option value="">Tất cả Mức Ưu tiên</option>
                        <option value="Low">Ưu tiên Thấp (Low)</option>
                        <option value="Medium">Ưu tiên Trung bình (Medium)</option>
                        <option value="High">🔥 Ưu tiên Cao (High)</option>
                    </select>

                    {/* 🟢 Bộ lọc Thời hạn */}
                    <select
                        className="p-2 border rounded-lg text-sm bg-amber-50 text-amber-900 border-amber-300 font-medium outline-none"
                        value={dueFilter}
                        onChange={(e) => { setDueFilter(e.target.value); setCurrentPage(1); }}
                    >
                        <option value="">Tất cả Thời hạn</option>
                        <option value="expiring">⏰ Sắp hết hạn (trong 24h)</option>
                        <option value="overdue">🚨 Đã quá hạn</option>
                    </select>
                </div>
            </div>

            {/* BẢNG DANH SÁCH TASK */}
            <div className="bg-white rounded-xl shadow overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-gray-50 text-gray-600 text-xs uppercase font-semibold border-b">
                                <th className="p-4">ID</th>
                                <th className="p-4">Tiêu đề & Mô tả</th>
                                <th className="p-4">Trạng thái</th>
                                <th className="p-4">Ưu tiên</th>
                                <th className="p-4">Thời hạn</th>
                                <th className="p-4 text-center">Cập nhật nhanh</th>
                                <th className="p-4 text-center">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 text-sm">
                            {tasks.length > 0 ? (
                                tasks.map((task) => (
                                    <tr key={task.id} className="hover:bg-gray-50 transition">
                                        <td className="p-4 font-semibold text-gray-600">#{task.id}</td>
                                        <td className="p-4">
                                            <p className="font-semibold text-gray-800">{task.title}</p>
                                            <p className="text-xs text-gray-500 truncate max-w-xs">{task.description}</p>
                                        </td>
                                        <td className="p-4">
                                            <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                                                task.status === 'Done' ? 'bg-green-100 text-green-700' :
                                                task.status === 'Submitted' ? 'bg-purple-100 text-purple-700' :
                                                task.status === 'In Progress' ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-700'
                                            }`}>
                                                {task.status === 'Submitted' ? 'Chờ duyệt' : task.status}
                                            </span>
                                        </td>
                                        <td className="p-4 font-semibold text-gray-700">{task.priority}</td>
                                        <td className="p-4 text-xs text-gray-500">
                                            {task.dueDate ? new Date(task.dueDate).toLocaleDateString('vi-VN') : 'Không có'}
                                        </td>

                                        <td className="p-4 text-center">
                                            {task.status === 'Submitted' || task.status === 'Done' ? (
                                                <span className="text-xs font-semibold text-gray-400 italic">
                                                    {task.status === 'Submitted' ? 'Đã nộp (Chờ duyệt)' : 'Đã duyệt xong'}
                                                </span>
                                            ) : (
                                                <select
                                                    value={task.status}
                                                    onChange={(e) => handleUpdateStatus(task, e.target.value)}
                                                    className="p-1.5 border rounded text-xs font-semibold bg-blue-50 text-blue-700 outline-none cursor-pointer"
                                                >
                                                    <option value="To Do">To Do</option>
                                                    <option value="In Progress">In Progress</option>
                                                </select>
                                            )}
                                        </td>

                                        {/* 🟢 NÚT CHI TIẾT & NỘP TASK CẢI TIẾN */}
                                        <td className="p-4 text-center space-x-1.5">
                                            {task.status !== 'Done' && (
                                                <button
                                                    onClick={() => handleOpenSubmitModal(task)}
                                                    className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                                                        task.status === 'Submitted'
                                                            ? 'bg-purple-100 hover:bg-purple-200 text-purple-700'
                                                            : 'bg-amber-50 hover:bg-amber-100 text-amber-700'
                                                    }`}
                                                >
                                                    {task.status === 'Submitted' ? '🔄 Nộp lại' : '📤 Nộp Task'}
                                                </button>
                                            )}
                                            <button
                                                onClick={() => handleOpenDetail(task)}
                                                className="px-2.5 py-1 bg-gray-100 hover:bg-gray-200 rounded text-xs font-semibold text-gray-700 cursor-pointer shadow-sm"
                                            >
                                                👁️ Chi tiết
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="7" className="p-6 text-center text-gray-400">Không tìm thấy công việc nào phù hợp.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {/* 🟢 THANH PHÂN TRANG HOÀN CHỈNH (Trước [1] [2] ... Sau) */}
                <div className="flex justify-between items-center p-4 bg-gray-50 border-t flex-wrap gap-2">
                    <span className="text-sm text-gray-600">
                        Hiển thị <b>{tasks.length}</b> / <b>{totalCount}</b> công việc (Trang <b>{currentPage}</b> / <b>{totalPages}</b>)
                    </span>
                    
                    <div className="flex items-center gap-1">
                        <button
                            onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                            disabled={currentPage === 1}
                            className="px-3 py-1.5 bg-white border rounded text-sm disabled:opacity-40 hover:bg-gray-100 font-medium cursor-pointer"
                        >
                            Trước
                        </button>

                        {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                            <button
                                key={pageNum}
                                onClick={() => setCurrentPage(pageNum)}
                                className={`px-3 py-1.5 text-sm font-medium rounded border cursor-pointer ${
                                    currentPage === pageNum
                                        ? 'bg-blue-600 text-white border-blue-600'
                                        : 'bg-white text-gray-700 hover:bg-gray-100 border-gray-300'
                                }`}
                            >
                                {pageNum}
                            </button>
                        ))}

                        <button
                            onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
                            disabled={currentPage === totalPages || totalPages === 0}
                            className="px-3 py-1.5 bg-white border rounded text-sm disabled:opacity-40 hover:bg-gray-100 font-medium cursor-pointer"
                        >
                            Sau
                        </button>
                    </div>
                </div>
            </div>

            {/* 🟢 MODAL 1: XEM CHI TIẾT TASK HOÀN CHỈNH */}
            {isDetailOpen && selectedTask && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-xl p-6 w-full max-w-lg shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
                        <div className="flex justify-between items-start border-b pb-3">
                            <div>
                                <span className="text-xs font-bold uppercase tracking-wider text-blue-600">Task #{selectedTask.id}</span>
                                <h2 className="text-xl font-bold text-gray-800">{selectedTask.title}</h2>
                            </div>
                            <button
                                onClick={() => setIsDetailOpen(false)}
                                className="text-gray-400 hover:text-gray-600 text-xl font-bold cursor-pointer"
                            >
                                ✕
                            </button>
                        </div>

                        <div>
                            <label className="text-xs font-semibold text-gray-500 uppercase">Mô tả công việc</label>
                            <p className="mt-1 text-sm text-gray-700 bg-gray-50 p-3 rounded-lg border whitespace-pre-wrap leading-relaxed">
                                {selectedTask.description || 'Không có mô tả chi tiết.'}
                            </p>
                        </div>

                        <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                                <label className="text-xs font-semibold text-gray-500 uppercase">Mức ưu tiên</label>
                                <p className="font-medium text-gray-800 mt-0.5">{selectedTask.priority}</p>
                            </div>
                            <div>
                                <label className="text-xs font-semibold text-gray-500 uppercase">Trạng thái hiện tại</label>
                                <p className="font-medium text-blue-600 mt-0.5">{selectedTask.status}</p>
                            </div>
                            <div>
                                <label className="text-xs font-semibold text-gray-500 uppercase">Ngày bắt đầu</label>
                                <p className="text-gray-700 mt-0.5">
                                    {selectedTask.startDate ? new Date(selectedTask.startDate).toLocaleDateString('vi-VN') : 'N/A'}
                                </p>
                            </div>
                            <div>
                                <label className="text-xs font-semibold text-gray-500 uppercase">Hạn chót (DueDate)</label>
                                <p className="text-red-600 font-semibold mt-0.5">
                                    {selectedTask.dueDate ? new Date(selectedTask.dueDate).toLocaleDateString('vi-VN') : 'N/A'}
                                </p>
                            </div>
                        </div>

                        {selectedTask.submissionNote && (
                            <div className="bg-purple-50 p-4 rounded-xl border border-purple-200 space-y-2">
                                <h4 className="font-bold text-xs uppercase text-purple-800">📄 Báo cáo kết quả nộp bài</h4>
                                <p className="text-sm text-purple-900 leading-relaxed whitespace-pre-wrap">{selectedTask.submissionNote}</p>
                                {selectedTask.submissionUrl && (
                                    <div className="pt-1">
                                        <a
                                            href={selectedTask.submissionUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="text-xs font-bold text-blue-600 hover:underline inline-flex items-center gap-1"
                                        >
                                            🔗 Xem sản phẩm đính kèm $\rightarrow$
                                        </a>
                                    </div>
                                )}
                            </div>
                        )}

                        <div className="flex justify-end items-center border-t pt-4">
                            <button
                                onClick={() => setIsDetailOpen(false)}
                                className="px-4 py-2 bg-gray-200 text-gray-700 hover:bg-gray-300 rounded-lg text-sm font-medium cursor-pointer"
                            >
                                Đóng
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL 2: NỘP TASK */}
            {isSubmitModalOpen && submittingTask && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
                    <form onSubmit={handleSubmitTask} className="bg-white rounded-xl p-6 w-full max-w-md shadow-2xl space-y-4">
                        <div className="flex justify-between items-center border-b pb-3">
                            <h3 className="font-bold text-lg text-gray-800">
                                📤 Nộp báo cáo Task #{submittingTask.id}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setIsSubmitModalOpen(false)}
                                className="text-gray-400 hover:text-gray-600 text-lg font-bold cursor-pointer"
                            >
                                ✕
                            </button>
                        </div>
                        
                        <div>
                            <label className="block text-xs font-semibold text-gray-700 mb-1">
                                Báo cáo kết quả công việc <span className="text-red-500">*</span>
                            </label>
                            <textarea
                                required
                                rows="4"
                                placeholder="Mô tả công việc đã hoàn thành, kết quả đạt được..."
                                className="w-full p-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-amber-500"
                                value={submissionNote}
                                onChange={(e) => setSubmissionNote(e.target.value)}
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-gray-700 mb-1">
                                Link đính kèm (Drive / GitHub / Figma...)
                            </label>
                            <input
                                type="url"
                                placeholder="https://..."
                                className="w-full p-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-amber-500"
                                value={submissionUrl}
                                onChange={(e) => setSubmissionUrl(e.target.value)}
                            />
                        </div>

                        <div className="flex justify-end gap-2 border-t pt-3">
                            <button
                                type="button"
                                onClick={() => setIsSubmitModalOpen(false)}
                                className="px-4 py-2 bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-lg text-sm font-medium cursor-pointer"
                            >
                                Hủy
                            </button>
                            <button
                                type="submit"
                                className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-sm font-semibold cursor-pointer shadow"
                            >
                                Xác nhận Nộp
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* MODAL 3: KHUNG CHAT 1-1 */}
            {isChatOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-xl w-full max-w-2xl h-[550px] shadow-2xl flex overflow-hidden">
                        
                        <div className="w-1/3 border-r bg-gray-50 flex flex-col">
                            <div className="p-3 border-b bg-indigo-700 text-white font-bold text-sm">
                                💬 Danh bạ Chat
                            </div>
                            
                            <div className="flex-1 overflow-y-auto divide-y divide-gray-200">
                                {chatUsers.length > 0 ? (
                                    chatUsers.map((c) => {
                                        const isSelected = selectedChatUser?.id === c.id;
                                        const hasUnread = c.unreadCount > 0;
                                        const timeStr = c.lastMessageTime 
                                            ? new Date(c.lastMessageTime).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
                                            : '';

                                        return (
                                            <div
                                                key={c.id}
                                                onClick={() => handleSelectContact(c)}
                                                className={`p-3 cursor-pointer transition relative hover:bg-indigo-50/80 ${
                                                    isSelected ? 'bg-indigo-100/90 font-medium border-l-4 border-indigo-600' :
                                                    hasUnread ? 'bg-amber-50/80 font-bold' : ''
                                                }`}
                                            >
                                                <div className="flex justify-between items-start">
                                                    <p className={`text-sm ${hasUnread ? 'font-extrabold text-indigo-900' : 'text-gray-800'}`}>
                                                        {c.username}
                                                    </p>
                                                    {timeStr && <span className="text-[10px] text-gray-400">{timeStr}</span>}
                                                </div>

                                                <div className="flex justify-between items-center mt-1">
                                                    <p className={`text-xs truncate max-w-[140px] ${hasUnread ? 'font-bold text-indigo-700' : 'text-gray-500'}`}>
                                                        {c.lastMessage || <span className="italic text-gray-400">Chưa có tin nhắn</span>}
                                                    </p>
                                                    {hasUnread && (
                                                        <span className="bg-red-500 text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded-full animate-pulse shadow">
                                                            {c.unreadCount}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })
                                ) : (
                                    <p className="p-4 text-xs text-gray-400 text-center">Không tìm thấy người dùng khác.</p>
                                )}
                            </div>
                        </div>

                        <div className="w-2/3 flex flex-col bg-white">
                            <div className="bg-indigo-600 text-white p-3.5 flex justify-between items-center">
                                <div>
                                    <h3 className="font-bold text-sm">
                                        {selectedChatUser ? `Trò chuyện với: ${selectedChatUser.username}` : 'Chọn người để chat'}
                                    </h3>
                                    {selectedChatUser && <p className="text-xs text-indigo-100">{selectedChatUser.role}</p>}
                                </div>
                                <button onClick={() => setIsChatOpen(false)} className="text-white hover:text-gray-200 font-bold text-lg cursor-pointer">
                                    ✕
                                </button>
                            </div>

                            <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-gray-50">
                                {selectedChatUser ? (
                                    messages.length > 0 ? (
                                        messages.map((m) => {
                                            const isMe = String(m.senderId) === String(user?.id);
                                            const msgText = m.message || m.content;
                                            return (
                                                <div key={m.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                                                    <span className="text-[10px] text-gray-400 mb-0.5">
                                                        {m.senderName || (isMe ? 'Tôi' : selectedChatUser.username)} - {new Date(m.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                                                    </span>
                                                    <div className={`p-2.5 rounded-xl text-sm max-w-[80%] ${
                                                        isMe ? 'bg-indigo-600 text-white rounded-br-none' : 'bg-white border text-gray-800 rounded-bl-none shadow-sm'
                                                    }`}>
                                                        {msgText}
                                                    </div>
                                                </div>
                                            );
                                        })
                                    ) : (
                                        <p className="text-xs text-gray-400 text-center py-6">Chưa có tin nhắn nào. Hãy bắt đầu cuộc trò chuyện!</p>
                                    )
                                ) : (
                                    <p className="text-xs text-gray-400 text-center py-6">Vui lòng chọn một người dùng ở cột bên trái.</p>
                                )}
                                <div ref={messagesEndRef} />
                            </div>

                            {selectedChatUser && (
                                <form onSubmit={handleSendMessage} className="p-3 bg-white border-t flex gap-2">
                                    <input
                                        type="text"
                                        placeholder={`Nhắn cho ${selectedChatUser.username}...`}
                                        className="flex-1 p-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                                        value={inputMessage}
                                        onChange={(e) => setInputMessage(e.target.value)}
                                    />
                                    <button type="submit" className="px-4 py-2 bg-indigo-600 text-white font-semibold text-sm rounded-lg hover:bg-indigo-700 cursor-pointer">
                                        Gửi
                                    </button>
                                </form>
                            )}
                        </div>

                    </div>
                </div>
            )}
        </div>
    );
}