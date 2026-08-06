import React, { useState } from 'react';
import { Search, X, Send, User, MessageSquare, Loader2 } from 'lucide-react';

export default function ChatModal({
    isOpen,
    onClose,
    chatUsers = [],
    selectedChatUser,
    onSelectContact,
    messages = [],
    inputMessage,
    setInputMessage,
    onSendMessage,
    chatContainerRef,
    messagesEndRef,
    onScrollChat,
    isLoadingMore,
    currentUser
}) {
    const [searchContactTerm, setSearchContactTerm] = useState('');

    if (!isOpen) return null;

    // 🟢 Lọc danh bạ theo ID hoặc Tên (Username) hoặc Role/Phòng ban an toàn
    const contactsList = Array.isArray(chatUsers) ? chatUsers : [];

    const filteredContacts = contactsList.filter(c => {
        if (!c) return false;
        if (!searchContactTerm.trim()) return true;
        const term = searchContactTerm.toLowerCase().trim();
        const idStr = String(c.id ?? c.Id ?? '');
        const nameStr = (c.username || c.Username || '').toLowerCase();
        const roleStr = (c.role || c.Role || '').toLowerCase();
        const deptStr = (c.departmentName || c.DepartmentName || '').toLowerCase();

        return idStr.includes(term) || nameStr.includes(term) || roleStr.includes(term) || deptStr.includes(term);
    });

    const formatTime = (dateStr) => {
        if (!dateStr) return '';
        try {
            const date = new Date(dateStr);
            if (isNaN(date.getTime())) return '';
            return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
        } catch {
            return '';
        }
    };

    return (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl w-full max-w-4xl h-[600px] shadow-2xl flex overflow-hidden border border-slate-200">
                
                {/* 🟢 CỘT TRÁI: DANH BẠ VÀ TÌM KIẾM */}
                <div className="w-1/3 border-r border-slate-200 bg-slate-50 flex flex-col">
                    
                    {/* Header danh bạ */}
                    <div className="p-4 bg-indigo-600 text-white font-bold text-base flex justify-between items-center shadow-sm">
                        <div className="flex items-center gap-2">
                            <MessageSquare className="w-5 h-5" />
                            <span>Danh Bạ Chat</span>
                        </div>
                        <span className="text-xs bg-indigo-800 text-indigo-100 px-2 py-0.5 rounded-full font-medium">
                            {contactsList.length} người
                        </span>
                    </div>

                    {/* 🔍 Ô Tìm kiếm người nhắn theo ID hoặc Tên */}
                    <div className="p-3 border-b border-slate-200 bg-white">
                        <div className="relative">
                            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Tìm theo ID hoặc Tên..."
                                value={searchContactTerm}
                                onChange={(e) => setSearchContactTerm(e.target.value)}
                                className="w-full pl-9 pr-8 py-1.5 bg-slate-100 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                            />
                            {searchContactTerm && (
                                <button
                                    onClick={() => setSearchContactTerm('')}
                                    className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600"
                                >
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Danh sách người dùng */}
                    <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
                        {filteredContacts.length > 0 ? (
                            filteredContacts.map((c) => {
                                const contactId = c.id ?? c.Id;
                                const username = c.username || c.Username || 'User';
                                const role = c.role || c.Role || '';
                                const isSelected = (selectedChatUser?.id ?? selectedChatUser?.Id) === contactId;
                                const hasUnread = c.unreadCount > 0;
                                const timeStr = formatTime(c.lastMessageTime);

                                return (
                                    <div
                                        key={contactId}
                                        onClick={() => onSelectContact(c)}
                                        className={`p-3 cursor-pointer transition relative hover:bg-indigo-50/70 flex gap-3 items-center ${
                                            isSelected ? 'bg-indigo-100/80 font-medium border-l-4 border-indigo-600' :
                                            hasUnread ? 'bg-amber-50 font-bold' : ''
                                        }`}
                                    >
                                        {/* Avatar / Icon */}
                                        <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold shadow-sm shrink-0 ${
                                            isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-700'
                                        }`}>
                                            {username ? username.charAt(0).toUpperCase() : <User className="w-5 h-5" />}
                                        </div>

                                        {/* Thông tin người dùng */}
                                        <div className="flex-1 min-w-0">
                                            <div className="flex justify-between items-baseline">
                                                <p className={`text-sm truncate ${hasUnread ? 'font-extrabold text-indigo-950' : 'text-slate-800 font-semibold'}`}>
                                                    {username}
                                                </p>
                                                <span className="text-[10px] text-slate-400 ml-1 shrink-0">#{contactId}</span>
                                            </div>

                                            <div className="flex justify-between items-center mt-0.5">
                                                <p className={`text-xs truncate max-w-[130px] ${hasUnread ? 'font-bold text-indigo-700' : 'text-slate-500'}`}>
                                                    {c.lastMessage || <span className="italic text-slate-400">Chưa có tin nhắn</span>}
                                                </p>
                                                {timeStr && <span className="text-[10px] text-slate-400 shrink-0">{timeStr}</span>}
                                            </div>

                                            {/* Role badge */}
                                            {role && (
                                                <span className={`inline-block mt-1 text-[10px] px-1.5 py-0.2 rounded font-medium ${
                                                    role === 'Admin' ? 'bg-purple-100 text-purple-700' :
                                                    role === 'Manager' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-600'
                                                }`}>
                                                    {role}
                                                </span>
                                            )}
                                        </div>

                                        {/* Badge chưa đọc */}
                                        {hasUnread && (
                                            <span className="bg-rose-500 text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded-full animate-pulse shadow">
                                                {c.unreadCount}
                                            </span>
                                        )}
                                    </div>
                                );
                            })
                        ) : (
                            <div className="p-6 text-center text-xs text-slate-400">
                                Không tìm thấy người dùng phù hợp.
                            </div>
                        )}
                    </div>
                </div>

                {/* 🟢 CỘT PHẢI: KHUNG TRÒ CHUYỆN */}
                <div className="flex-1 flex flex-col bg-white">
                    
                    {/* Header Khung Chat */}
                    <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
                        {selectedChatUser ? (() => {
                            const selUsername = selectedChatUser.username || selectedChatUser.Username || 'User';
                            const selId = selectedChatUser.id ?? selectedChatUser.Id;
                            const selRole = selectedChatUser.role || selectedChatUser.Role;
                            const selDept = selectedChatUser.departmentName || selectedChatUser.DepartmentName;

                            return (
                                <div className="flex items-center gap-3">
                                    <div className="w-9 h-9 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-sm shadow-sm">
                                        {selUsername.charAt(0).toUpperCase()}
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <h3 className="font-bold text-slate-800 text-sm">{selUsername}</h3>
                                            <span className="text-xs text-slate-400">#{selId}</span>
                                        </div>
                                        <p className="text-xs text-slate-500">
                                            {selRole ? `${selRole}` : ''} 
                                            {selDept ? ` • ${selDept}` : ''}
                                        </p>
                                    </div>
                                </div>
                            );
                        })() : (
                            <span className="text-slate-500 text-sm font-medium">Chọn một liên hệ để trò chuyện</span>
                        )}

                        <button
                            onClick={onClose}
                            className="p-1.5 hover:bg-slate-200 rounded-full text-slate-500 hover:text-slate-700 transition"
                            title="Đóng chat"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Danh sách Tin nhắn */}
                    <div
                        ref={chatContainerRef}
                        onScroll={onScrollChat}
                        className="flex-1 overflow-y-auto p-4 bg-slate-50 space-y-3"
                    >
                        {isLoadingMore && (
                            <div className="flex justify-center items-center py-2 text-xs text-slate-400 gap-1.5">
                                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Đang tải tin nhắn cũ...
                            </div>
                        )}

                        {!selectedChatUser ? (
                            <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-2">
                                <MessageSquare className="w-12 h-12 stroke-[1.5]" />
                                <p className="text-sm">Vui lòng chọn người dùng từ danh bạ bên trái để bắt đầu chat.</p>
                            </div>
                        ) : messages.length === 0 ? (
                            <div className="h-full flex items-center justify-center text-slate-400 text-sm italic">
                                Chưa có tin nhắn nào. Hãy gửi lời chào đầu tiên!
                            </div>
                        ) : (
                            messages.map((m, index) => {
                                const msgSenderId = m.senderId || m.SenderId;
                                const msgText = m.message || m.Message || m.content || m.Content || '';
                                const isMe = selectedChatUser && String(msgSenderId) !== String(selectedChatUser.id);
                                const timeFormatted = formatTime(m.createdAt || m.CreatedAt);

                                return (
                                    <div
                                        key={m.id || index}
                                        className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                                    >
                                        <div className={`max-w-[75%] rounded-2xl px-4 py-2 text-sm shadow-sm ${
                                            isMe
                                                ? 'bg-indigo-600 text-white rounded-br-none'
                                                : 'bg-white text-slate-800 border border-slate-200 rounded-bl-none'
                                        }`}>
                                            <p className="whitespace-pre-wrap break-words">{msgText}</p>
                                        </div>
                                        <span className="text-[10px] text-slate-400 mt-1 px-1">
                                            {timeFormatted}
                                        </span>
                                    </div>
                                );
                            })
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Ô nhập và nút Gửi */}
                    {selectedChatUser && (
                        <form onSubmit={onSendMessage} className="p-3 bg-white border-t border-slate-200 flex gap-2 items-center">
                            <input
                                type="text"
                                placeholder={`Nhắn cho ${selectedChatUser.username}...`}
                                value={inputMessage}
                                onChange={(e) => setInputMessage(e.target.value)}
                                className="flex-1 px-4 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500 transition"
                            />
                            <button
                                type="submit"
                                disabled={!inputMessage?.trim()}
                                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:hover:bg-indigo-600 text-white rounded-xl font-semibold text-sm transition flex items-center gap-1.5 shadow-sm"
                            >
                                <span>Gửi</span>
                                <Send className="w-4 h-4" />
                            </button>
                        </form>
                    )}

                </div>
            </div>
        </div>
    );
}
