import React, { useState } from 'react';
import { useAdminDashboard } from '../hooks/useAdminDashboard';

export const AdminDashboard = () => {
    const {
        activeTab, setActiveTab,
        users, departments, managersList,
        loading, searchTerm, setSearchTerm,
        isUserModalOpen, setIsUserModalOpen,
        editingUser, setEditingUser,
        isDeptModalOpen, setIsDeptModalOpen,
        editingDept, setEditingDept,
        handleSaveUser,
        handleToggleStatus,
        openResetPasswordModal,
        handleSaveDepartment,
        handleDeleteDepartment,
        getDashboardData,
        // chat
        isChatOpen,
        setIsChatOpen,
        chatUsers,
        selectedChatUser,
        messages,
        inputMessage,
        setInputMessage,
        messagesEndRef,
        chatContainerRef,
        isLoadingMore,
        hasMoreMessages,
        unreadChatCount,
        handleSelectContact,
        handleOpenChatModal,
        handleSendMessage,
        handleScrollChat
    } = useAdminDashboard();

    const dashboardSummary = getDashboardData();

    // State cho Modal User Form
    const [userForm, setUserForm] = useState({
        username: '', password: '', role: 'Employee', departmentId: '', managerId: ''
    });

    // State cho Modal Dept Form
    const [deptForm, setDeptForm] = useState({ name: '', description: '' });

    const openCreateUserModal = () => {
        setEditingUser(null);
        setUserForm({ username: '', password: '', role: 'Employee', departmentId: '', managerId: '' });
        setIsUserModalOpen(true);
    };

    const openEditUserModal = (u) => {
        setEditingUser(u);
        setUserForm({
            username: u.username,
            password: '',
            role: u.role,
            departmentId: u.departmentId || '',
            managerId: u.ManagerId || u.managerId || ''
        });
        setIsUserModalOpen(true);
    };

    const openCreateDeptModal = () => {
        setEditingDept(null);
        setDeptForm({ name: '', description: '' });
        setIsDeptModalOpen(true);
    };

    const openEditDeptModal = (d) => {
        setEditingDept(d);
        setDeptForm({ name: d.name, description: d.description || '' });
        setIsDeptModalOpen(true);
    };

    return (
        <div className="p-6 bg-slate-50 min-h-screen">
            {/* Header */}
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">👑 Quản Trị Hệ Thống (Admin)</h1>
                    <p className="text-slate-500 text-sm">Quản lý tài khoản, phân quyền Manager và Phòng ban</p>
                </div>
                <div className="flex gap-4 items-center">
                    {/* Summary cards */}
                    <div className="flex gap-2 mr-4">
                        <div className="bg-white border rounded-lg px-4 py-2 text-sm text-slate-700">
                            <div className="text-xs text-slate-500">Tổng số người dùng</div>
                            <div className="font-semibold text-lg">{dashboardSummary?.totalUsers ?? users.length}</div>
                        </div>
                        <div className="bg-white border rounded-lg px-4 py-2 text-sm text-slate-700">
                            <div className="text-xs text-slate-500">Quản trị viên</div>
                            <div className="font-semibold text-lg">{dashboardSummary?.totalAdmins ?? 0}</div>
                        </div>
                        <div className="bg-white border rounded-lg px-4 py-2 text-sm text-slate-700">
                            <div className="text-xs text-slate-500">Quản lý</div>
                            <div className="font-semibold text-lg">{dashboardSummary?.totalManagers ?? 0}</div>
                        </div>
                        <div className="bg-white border rounded-lg px-4 py-2 text-sm text-slate-700">
                            <div className="text-xs text-slate-500">Tài khoản khóa</div>
                            <div className="font-semibold text-lg text-red-600">{dashboardSummary?.lockedAccounts ?? users.filter(u => !u.isActive).length}</div>
                        </div>
                    </div>

                    <div className="flex gap-2">
                        <button 
                            onClick={() => setActiveTab('users')}
                            className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${activeTab === 'users' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600 border'}`}
                        >
                            👥 Người Dùng ({users.length})
                        </button>
                        <button 
                            onClick={() => setActiveTab('departments')}
                            className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${activeTab === 'departments' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600 border'}`}
                        >
                            🏢 Phòng Ban ({departments.length})
                        </button>
                        <button
                            onClick={() => handleOpenChatModal()}
                            className="px-4 py-2 rounded-lg text-sm font-semibold transition bg-white text-slate-600 border"
                        >
                            💬 Tin nhắn{unreadChatCount ? ` (${unreadChatCount})` : ''}
                        </button>
                    </div>
                </div>
            </div>

            {/* TAB 1: QUẢN LÝ NGƯỜI DÙNG */}
            {activeTab === 'users' && (
                <div className="bg-white rounded-xl shadow-sm border p-5">
                    <div className="flex justify-between items-center mb-4 gap-4">
                        <input 
                            type="text"
                            placeholder="🔍 Tìm theo username hoặc phòng ban..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="px-4 py-2 border rounded-lg w-72 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                        <button 
                            onClick={openCreateUserModal}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition"
                        >
                            + Thêm Tài Khoản
                        </button>
                    </div>

                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-100 text-slate-600 text-xs uppercase font-semibold">
                                <th className="p-3">ID</th>
                                <th className="p-3">Tên đăng nhập</th>
                                <th className="p-3">Vai trò</th>
                                <th className="p-3">Phòng ban</th>
                                <th className="p-3">Quản lý trực tiếp</th>
                                <th className="p-3">Trạng thái</th>
                                <th className="p-3 text-right">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y text-sm">
                            {users.map(u => (
                                <tr key={u.id} className="hover:bg-slate-50">
                                    <td className="p-3 font-mono text-slate-500">#{u.id}</td>
                                    <td className="p-3 font-semibold text-slate-800">{u.username}</td>
                                    <td className="p-3">
                                        <span className={`px-2 py-1 rounded text-xs font-bold ${
                                            u.role === 'Admin' ? 'bg-purple-100 text-purple-700' :
                                            u.role === 'Manager' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-700'
                                        }`}>
                                            {u.role}
                                        </span>
                                    </td>
                                    <td className="p-3 text-slate-600">{u.departmentName || '---'}</td>
                                    <td className="p-3 text-slate-600">{u.managerName || '---'}</td>
                                    <td className="p-3">
                                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${u.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                            {u.isActive ? 'Đang hoạt động' : 'Đã khóa'}
                                        </span>
                                    </td>
                                    <td className="p-3 text-right space-x-2">
                                        <button onClick={() => openEditUserModal(u)} className="text-indigo-600 hover:underline font-medium text-xs">Sửa</button>
                                        <button onClick={() => handleToggleStatus(u.id)} className="text-amber-600 hover:underline font-medium text-xs">
                                            {u.isActive ? 'Khóa' : 'Mở'}
                                        </button>
                                        <button onClick={() => openResetPasswordModal(u)} className="text-rose-600 hover:underline font-medium text-xs">Reset Pass</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* TAB 2: QUẢN LÝ PHÒNG BAN */}
            {activeTab === 'departments' && (
                <div className="bg-white rounded-xl shadow-sm border p-5">
                    <div className="flex justify-between items-center mb-4">
                        <h2 className="font-semibold text-slate-700">Danh sách Phòng Ban</h2>
                        <button 
                            onClick={openCreateDeptModal}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition"
                        >
                            + Tạo Phòng Ban
                        </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {departments.map(d => (
                            <div key={d.id} className="border rounded-xl p-4 hover:shadow-md transition bg-slate-50 flex flex-col justify-between">
                                <div>
                                    <h3 className="font-bold text-slate-800 text-lg">{d.name}</h3>
                                    <p className="text-slate-500 text-sm mt-1">{d.description || 'Không có mô tả'}</p>
                                    <div className="mt-3 inline-block bg-indigo-50 text-indigo-700 text-xs px-2.5 py-1 rounded-md font-semibold">
                                        👥 {d.memberCount} Thành viên
                                    </div>
                                </div>
                                <div className="mt-4 pt-3 border-t flex justify-end gap-3">
                                    <button onClick={() => openEditDeptModal(d)} className="text-indigo-600 hover:underline text-xs font-semibold">Chỉnh sửa</button>
                                    <button onClick={() => handleDeleteDepartment(d.id)} className="text-rose-600 hover:underline text-xs font-semibold">Xóa</button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* MODAL USER FORM */}
            {isUserModalOpen && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl">
                        <h3 className="text-lg font-bold text-slate-800 mb-4">
                            {editingUser ? 'Cập Nhật Người Dùng' : 'Tạo Tài Khoản Mới'}
                        </h3>
                        <form onSubmit={(e) => { e.preventDefault(); handleSaveUser(userForm); }} className="space-y-3">
                            <div>
                                <label className="text-xs font-semibold text-slate-600">Tên đăng nhập</label>
                                <input 
                                    type="text" required disabled={!!editingUser}
                                    value={userForm.username}
                                    onChange={(e) => setUserForm({ ...userForm, username: e.target.value })}
                                    className="w-full px-3 py-2 border rounded-lg text-sm mt-1 disabled:bg-slate-100"
                                />
                            </div>

                            {!editingUser && (
                                <div>
                                    <label className="text-xs font-semibold text-slate-600">Mật khẩu</label>
                                    <input 
                                        type="password" required
                                        value={userForm.password}
                                        onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                                        className="w-full px-3 py-2 border rounded-lg text-sm mt-1"
                                    />
                                </div>
                            )}

                            <div>
                                <label className="text-xs font-semibold text-slate-600">Vai trò (Role)</label>
                                <select 
                                    value={userForm.role}
                                    onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                                    className="w-full px-3 py-2 border rounded-lg text-sm mt-1"
                                >
                                    <option value="Employee">Employee (Nhân viên)</option>
                                    <option value="Manager">Manager (Quản lý)</option>
                                    <option value="Admin">Admin (Quản trị viên)</option>
                                </select>
                            </div>

                            <div>
                                <label className="text-xs font-semibold text-slate-600">Thuộc Phòng ban</label>
                                <select 
                                    value={userForm.departmentId}
                                    onChange={(e) => setUserForm({ ...userForm, departmentId: e.target.value ? Number(e.target.value) : null })}
                                    className="w-full px-3 py-2 border rounded-lg text-sm mt-1"
                                >
                                    <option value="">-- Chưa gán phòng ban --</option>
                                    {departments.map(d => (
                                        <option key={d.id} value={d.id}>{d.name}</option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="text-xs font-semibold text-slate-600">Quản lý trực tiếp (Manager)</label>
                                <select 
                                    value={userForm.managerId}
                                    onChange={(e) => setUserForm({ ...userForm, managerId: e.target.value ? Number(e.target.value) : null })}
                                    className="w-full px-3 py-2 border rounded-lg text-sm mt-1"
                                >
                                    <option value="">-- Không có Manager --</option>
                                    {managersList.map(m => (
                                        <option key={m.id} value={m.id}>{m.username} ({m.role})</option>
                                    ))}
                                </select>
                            </div>

                            <div className="flex justify-end gap-2 pt-4">
                                <button type="button" onClick={() => setIsUserModalOpen(false)} className="px-4 py-2 border rounded-lg text-sm">Hủy</button>
                                <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold">Lưu thông tin</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL DEPT FORM */}
            {isDeptModalOpen && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl">
                        <h3 className="text-lg font-bold text-slate-800 mb-4">
                            {editingDept ? 'Sửa Phòng Ban' : 'Tạo Phòng Ban Mới'}
                        </h3>
                        <form onSubmit={(e) => { e.preventDefault(); handleSaveDepartment(deptForm); }} className="space-y-3">
                            <div>
                                <label className="text-xs font-semibold text-slate-600">Tên Phòng ban</label>
                                <input 
                                    type="text" required
                                    value={deptForm.name}
                                    onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
                                    className="w-full px-3 py-2 border rounded-lg text-sm mt-1"
                                />
                            </div>
                            <div>
                                <label className="text-xs font-semibold text-slate-600">Mô tả</label>
                                <textarea 
                                    rows="3"
                                    value={deptForm.description}
                                    onChange={(e) => setDeptForm({ ...deptForm, description: e.target.value })}
                                    className="w-full px-3 py-2 border rounded-lg text-sm mt-1"
                                />
                            </div>
                            <div className="flex justify-end gap-2 pt-4">
                                <button type="button" onClick={() => setIsDeptModalOpen(false)} className="px-4 py-2 border rounded-lg text-sm">Hủy</button>
                                <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold">Lưu phòng ban</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
+
+            {/* CHAT MODAL for Admin (can message everyone) */}
+            {isChatOpen && (
+                <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
+                    <div className="bg-white rounded-xl max-w-4xl w-full p-0 shadow-xl overflow-hidden">
+                        <div className="grid grid-cols-3 gap-0 h-[70vh]">
+                            {/* contacts */}
+                            <div className="col-span-1 border-r overflow-auto">
+                                <div className="p-4 border-b flex items-center justify-between">
+                                    <div className="font-semibold">Danh bạ</div>
+                                    <button className="text-sm text-slate-500" onClick={() => setIsChatOpen(false)}>Đóng</button>
+                                </div>
+                                <div>
+                                    {chatUsers.map(u => (
+                                        <div key={u.id} onClick={() => handleSelectContact(u)} className={`p-3 border-b cursor-pointer flex items-center gap-3 ${selectedChatUser && String(selectedChatUser.id) === String(u.id) ? 'bg-slate-50' : ''}`}>
+                                            <div className="flex-1">
+                                                <div className="font-semibold">{u.username}</div>
+                                                <div className="text-xs text-slate-500">{u.departmentName || '---'}</div>
+                                            </div>
+                                            {u.unreadCount ? <div className="text-xs bg-rose-100 text-rose-700 rounded-full px-2 py-0.5">{u.unreadCount}</div> : null}
+                                        </div>
+                                    ))}
+                                </div>
+                            </div>
+
+                            {/* messages */}
+                            <div className="col-span-2 flex flex-col">
+                                <div className="p-4 border-b">
+                                    <div className="font-semibold">{selectedChatUser ? selectedChatUser.username : 'Chọn liên hệ'}</div>
+                                </div>
+                                <div ref={chatContainerRef} onScroll={handleScrollChat} className="flex-1 overflow-auto p-4 bg-slate-50">
+                                    {isLoadingMore && <div className="text-center text-xs text-slate-500 mb-2">Đang tải...</div>}
+                                    {messages.length === 0 ? (
+                                        <div className="text-center text-slate-400 mt-8">Chưa có tin nhắn nào</div>
+                                    ) : (
+                                        messages.map(m => (
+                                            <div key={m.id} className={`mb-3 max-w-[80%] ${m.senderId === selectedChatUser?.id ? 'ml-auto text-right' : 'mr-auto text-left'}`}>
+                                                <div className={`inline-block px-3 py-2 rounded-lg ${m.senderId === selectedChatUser?.id ? 'bg-indigo-600 text-white' : 'bg-white text-slate-800 border'}`}>
+                                                    {m.message}
+                                                </div>
+                                                <div className="text-xs text-slate-400 mt-1">{new Date(m.createdAt).toLocaleString()}</div>
+                                            </div>
+                                        ))
+                                    )}
+                                    <div ref={messagesEndRef} />
+                                </div>
+
+                                {selectedChatUser && (
+                                    <form onSubmit={handleSendMessage} className="p-3 bg-white border-t flex gap-2">
+                                        <input
+                                            type="text"
+                                            placeholder={`Nhắn cho ${selectedChatUser.username}...`}
+                                            className="flex-1 p-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500"
+                                            value={inputMessage}
+                                            onChange={(e) => setInputMessage(e.target.value)}
+                                        />
+                                        <button type="submit" className="px-4 py-2 bg-indigo-600 text-white font-semibold text-sm rounded-lg hover:bg-indigo-700 cursor-pointer">
+                                            Gửi
+                                        </button>
+                                    </form>
+                                )}
+                            </div>
+                        </div>
+                    </div>
+                </div>
+            )}

        </div>
    );
};