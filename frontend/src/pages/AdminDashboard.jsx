import React from 'react';
import { useAdminDashboard } from '../hooks/useAdminDashboard';
import ChatModal from '../components/ChatModal';
import { 
  Users, Building2, UserPlus, Key, Lock, Unlock, 
  Trash2, Edit, CheckCircle2, XCircle, RefreshCw,
  Search, Filter, Plus, MessageSquare, ChevronLeft, ChevronRight
} from 'lucide-react';

export default function AdminDashboard() {
  const {
    activeTab, setActiveTab,
    users, departments, loading, message,
    
    // Phân trang
    currentPage, setCurrentPage,
    pageSize, setPageSize,
    totalPages, totalCount,

    // States & Handlers cho Bộ Lọc
    searchTerm, setSearchTerm,
    filterDepartment, setFilterDepartment,
    filterRole, setFilterRole,
    filterStatus, setFilterStatus,
    resetFilters,

    // Modal User
    isUserModalOpen, setIsUserModalOpen, editingUser, userFormData, setUserFormData, 
    openCreateUserModal, openEditUserModal, handleSaveUser, handleToggleStatus, handleDeleteUser,
    
    // Modal Reset Password
    isResetPwdModalOpen, setIsResetPwdModalOpen, resetPwdData, setResetPwdData, 
    openResetPasswordModal, handleConfirmResetPassword,

    // Modal Department
    isDeptModalOpen, setIsDeptModalOpen, editingDept, deptFormData, setDeptFormData, 
    openCreateDeptModal, openEditDeptModal, handleSaveDepartment, handleDeleteDepartment,
    
    getManagersByDepartment,
    loadData,

    // Chat states & handlers
    isChatOpen, setIsChatOpen, chatUsers, selectedChatUser,
    messages, inputMessage, setInputMessage,
    messagesEndRef, chatContainerRef,
    isLoadingMore, hasMoreMessages, unreadChatCount,
    handleSelectContact, handleOpenChatModal, handleSendMessage, handleScrollChat
  } = useAdminDashboard();

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex justify-between items-center bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Trang Quản Trị Hệ Thống (Admin)</h1>
            <p className="text-slate-500 text-sm mt-1">Quản lý người dùng, phân quyền role và phòng ban công ty</p>
          </div>
          <div className="flex gap-2 items-center">
            <button
              onClick={() => handleOpenChatModal()}
              className="relative flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium transition shadow-sm"
            >
              <MessageSquare className="w-4 h-4" /> Tin Nhắn
              {unreadChatCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-rose-500 text-white text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center animate-pulse shadow">
                  {unreadChatCount}
                </span>
              )}
            </button>
            <button 
              onClick={loadData}
              className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-lg font-medium transition"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Tải lại
            </button>
          </div>
        </div>

        {/* Thông báo Alert */}
        {message.text && (
          <div className={`p-4 rounded-lg flex items-center gap-3 text-sm font-medium ${
            message.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'
          }`}>
            {message.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
            {message.text}
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-200 space-x-4">
          <button
            onClick={() => setActiveTab('users')}
            className={`flex items-center gap-2 pb-3 px-2 font-medium text-sm transition border-b-2 ${
              activeTab === 'users' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <Users className="w-4 h-4" /> Quản Lý Người Dùng ({totalCount || users.length})
          </button>
          <button
            onClick={() => setActiveTab('departments')}
            className={`flex items-center gap-2 pb-3 px-2 font-medium text-sm transition border-b-2 ${
              activeTab === 'departments' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <Building2 className="w-4 h-4" /> Quản Lý Phòng Ban ({departments.length})
          </button>
        </div>

        {/* TAB 1: USERS TABLE & FILTERS */}
        {activeTab === 'users' && (
          <div className="space-y-4">
            
            {/* 🟢 BỘ LỌC TÌM KIẾM NÂNG CAO */}
            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
              <div className="flex items-center gap-2 mb-3 text-slate-700 font-semibold text-sm">
                <Filter className="w-4 h-4 text-indigo-600" />
                <span>Bộ Lọc Tìm Kiếm</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                
                {/* 🔍 Ô tìm kiếm theo Tên / ID / Phòng */}
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Tìm theo ID, Tên, Phòng..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {/* 🏢 Lọc theo Phòng Ban */}
                <div>
                  <select
                    value={filterDepartment}
                    onChange={(e) => setFilterDepartment(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                  >
                    <option value="">-- Tất cả phòng ban --</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>

                {/* 👑 Lọc theo Role */}
                <div>
                  <select
                    value={filterRole}
                    onChange={(e) => setFilterRole(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                  >
                    <option value="">-- Tất cả vai trò --</option>
                    <option value="Admin">Admin</option>
                    <option value="Manager">Manager</option>
                    <option value="Employee">Employee</option>
                  </select>
                </div>

                {/* ⚡ Lọc theo Trạng Thái & Reset Button */}
                <div className="flex gap-2">
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                  >
                    <option value="">-- Tất cả trạng thái --</option>
                    <option value="active">Hoạt động</option>
                    <option value="inactive">Đã khóa</option>
                  </select>

                  <button
                    onClick={resetFilters}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-xs font-medium transition whitespace-nowrap"
                  >
                    Đặt lại
                  </button>
                </div>

              </div>
            </div>

            {/* BẢNG DANH SÁCH TÀI KHOẢN */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
                <h2 className="font-semibold text-slate-700">Danh Sách Tài Khoản</h2>
                <button
                  onClick={openCreateUserModal}
                  className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition"
                >
                  <UserPlus className="w-4 h-4" /> Thêm Tài Khoản Mới
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-600">
                  <thead className="bg-slate-100 text-slate-700 font-semibold uppercase text-xs">
                    <tr>
                      <th className="p-4">ID</th>
                      <th className="p-4">Username</th>
                      <th className="p-4">Chức vụ (Role)</th>
                      <th className="p-4">Phòng ban</th>
                      <th className="p-4">Quản lý</th>
                      <th className="p-4">Trạng thái</th>
                      <th className="p-4 text-center">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {users.length > 0 ? (
                      users.map(u => {
                        const userId = u.id ?? u.Id;
                        const username = u.username || u.Username;
                        const role = u.role || u.Role;
                        const deptName = u.departmentName || u.DepartmentName;
                        const managerName = u.managerName || u.ManagerName;
                        const isActive = u.isActive ?? u.IsActive ?? true;

                        return (
                          <tr key={userId} className="hover:bg-slate-50">
                            <td className="p-4 font-medium text-slate-800">#{userId}</td>
                            <td className="p-4 font-semibold text-slate-900">{username}</td>
                            <td className="p-4">
                              <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                                role === 'Admin' ? 'bg-purple-100 text-purple-700' :
                                role === 'Manager' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'
                              }`}>
                                {role}
                              </span>
                            </td>
                            <td className="p-4">{deptName || <span className="text-slate-400">Chưa gán</span>}</td>
                            <td className="p-4">{managerName || <span className="text-slate-400">Không có</span>}</td>
                            <td className="p-4">
                              <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                                isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
                              }`}>
                                {isActive ? 'Hoạt động' : 'Đã khóa'}
                              </span>
                            </td>
                            <td className="p-4">
                              <div className="flex items-center justify-center gap-2">
                                <button
                                  title="Khóa/Mở khóa"
                                  onClick={() => handleToggleStatus(userId)}
                                  className="p-1.5 hover:bg-slate-200 rounded text-slate-600 transition"
                                >
                                  {isActive ? <Lock className="w-4 h-4 text-amber-600" /> : <Unlock className="w-4 h-4 text-emerald-600" />}
                                </button>
                              <button
                                title="Sửa thông tin"
                                onClick={() => openEditUserModal(u)}
                                className="p-1.5 hover:bg-slate-200 rounded text-blue-600 transition"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                              <button
                                title="Reset Mật khẩu"
                                onClick={() => openResetPasswordModal(u)}
                                className="p-1.5 hover:bg-slate-200 rounded text-purple-600 transition"
                              >
                                <Key className="w-4 h-4" />
                              </button>
                              <button
                                title="Xóa tài khoản"
                                onClick={() => handleDeleteUser(u.id)}
                                className="p-1.5 hover:bg-slate-200 rounded text-rose-600 transition"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                    ) : (
                      <tr>
                        <td colSpan="7" className="p-6 text-center text-slate-400">
                          Không tìm thấy tài khoản nào phù hợp với bộ lọc.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* 🟢 Thanh Phân Trang (Pagination Controls) */}
              {totalPages > 0 && (
                <div className="p-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50 text-sm text-slate-600">
                  <div>
                    Hiển thị <span className="font-semibold text-slate-800">{users.length}</span> / <span className="font-semibold text-slate-800">{totalCount}</span> người dùng (Trang <span className="font-semibold text-slate-800">{currentPage}</span> / <span className="font-semibold text-slate-800">{totalPages}</span>)
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                      disabled={currentPage === 1 || loading}
                      className="flex items-center gap-1 px-3 py-1.5 border border-slate-200 rounded-lg font-medium text-xs text-slate-600 bg-white hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed transition"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" /> Trước
                    </button>

                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                      <button
                        key={pageNum}
                        onClick={() => setCurrentPage(pageNum)}
                        disabled={loading}
                        className={`px-3 py-1.5 border rounded-lg font-medium text-xs transition ${
                          pageNum === currentPage
                            ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {pageNum}
                      </button>
                    ))}

                    <button
                      onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
                      disabled={currentPage === totalPages || totalPages === 0 || loading}
                      className="flex items-center gap-1 px-3 py-1.5 border border-slate-200 rounded-lg font-medium text-xs text-slate-600 bg-white hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed transition"
                    >
                      Sau <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: DEPARTMENTS GRID */}
        {activeTab === 'departments' && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
              <h2 className="font-semibold text-slate-700">Danh Sách Phòng Ban</h2>
              <button
                onClick={openCreateDeptModal}
                className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition"
              >
                <Building2 className="w-4 h-4" /> Thêm Phòng Ban
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
              {departments.map(d => (
                <div key={d.id} className="p-4 rounded-lg border border-slate-200 bg-slate-50 space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-bold text-slate-800 text-base">{d.name}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">{d.description || 'Chưa có mô tả'}</p>
                    </div>
                    <span className="bg-indigo-100 text-indigo-700 text-xs font-semibold px-2.5 py-1 rounded-full">
                      {d.memberCount} Thành viên
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs bg-white p-2 rounded-md border border-slate-200">
                    <span className="font-medium text-slate-500">Trưởng phòng:</span>
                    {d.managerName || (d.managerId && users.find(u => (u.id ?? u.Id) === d.managerId)?.username) ? (
                      <span className="font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                        👑 {d.managerName || users.find(u => (u.id ?? u.Id) === d.managerId)?.username}
                      </span>
                    ) : (
                      <span className="italic text-amber-600 font-medium">Chưa có Quản lý</span>
                    )}
                  </div>

                  <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                    <button
                      onClick={() => openEditDeptModal(d)}
                      className="px-3 py-1 bg-white border border-slate-300 rounded text-xs font-medium text-slate-700 hover:bg-slate-100"
                    >
                      Sửa
                    </button>
                    <button
                      onClick={() => handleDeleteDepartment(d.id)}
                      className="px-3 py-1 bg-rose-50 border border-rose-200 rounded text-xs font-medium text-rose-600 hover:bg-rose-100"
                    >
                      Xóa
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>

      {/* MODAL USER */}
      {isUserModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-800">
              {editingUser ? `Chỉnh Sửa Tài Khoản #${editingUser.id}` : 'Tạo Tài Khoản Mới'}
            </h3>
            <form onSubmit={(e) => { e.preventDefault(); handleSaveUser(userFormData); }} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Username</label>
                <input
                  type="text"
                  disabled={!!editingUser}
                  required
                  value={userFormData.username}
                  onChange={e => setUserFormData({ ...userFormData, username: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm disabled:bg-slate-100"
                />
              </div>

              {!editingUser && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Mật khẩu</label>
                    <input
                      type="password"
                      required
                      placeholder="Nhập mật khẩu..."
                      value={userFormData.password}
                      onChange={e => setUserFormData({ ...userFormData, password: e.target.value })}
                      className="w-full px-3 py-2 border rounded-lg text-sm"
                    />
                  </div>

                  <div className="p-3 bg-blue-50 rounded-lg text-[11px] text-blue-800 space-y-1">
                    <p className="font-bold">📌 Quy tắc đặt mật khẩu:</p>
                    <ul className="list-disc list-inside space-y-0.5 text-blue-700">
                      <li>Ít nhất 6 ký tự</li>
                      <li>Chứa ít nhất 1 chữ cái in hoa (A-Z)</li>
                      <li>Chứa ít nhất 1 chữ số (0-9)</li>
                      <li>Không được chứa dấu chấm (.) hoặc phẩy (,)</li>
                    </ul>
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Vai trò (Role)</label>
                <select
                  value={userFormData.role}
                  onChange={e => setUserFormData({
                    ...userFormData,
                    role: e.target.value,
                    managerId: e.target.value !== 'Employee' ? '' : userFormData.managerId
                  })}
                  className="w-full px-3 py-2 border rounded-lg text-sm bg-white"
                >
                  <option value="Employee">Employee</option>
                  <option value="Manager">Manager</option>
                  <option value="Admin">Admin</option>
                </select>
              </div>

              {/* 🟢 PHÒNG BAN DẠNG SELECT CÓ NÚT TẠO NHANH */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-xs font-semibold text-slate-600">Phòng ban <span className="text-red-500">*</span></label>
                  <button
                    type="button"
                    onClick={openCreateDeptModal}
                    className="text-xs text-indigo-600 hover:underline font-medium flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Tạo phòng ban mới
                  </button>
                </div>
                <select
                  required
                  value={userFormData.departmentId}
                  onChange={e => setUserFormData({
                    ...userFormData,
                    departmentId: e.target.value,
                    managerId: userFormData.role === 'Employee' ? '' : userFormData.managerId
                  })}
                  className="w-full px-3 py-2 border rounded-lg text-sm bg-white"
                >
                  <option value="">-- Chọn phòng ban (bắt buộc) --</option>
                  {departments.map(d => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
                {userFormData.role === 'Manager' && userFormData.departmentId && (() => {
                  const existingMgr = users.find(u => (u.role || u.Role) === 'Manager' && String(u.departmentId ?? u.DepartmentId ?? '') === String(userFormData.departmentId) && String(u.id ?? u.Id) !== String(editingUser?.id));
                  if (existingMgr) {
                    return (
                      <p className="mt-1 text-xs text-amber-700 font-medium bg-amber-50 p-2 rounded border border-amber-200">
                        ⚠️ Phòng ban này đã có Quản lý: <b>{existingMgr.username || existingMgr.Username}</b>. Mỗi phòng ban chỉ được có 1 Quản lý.
                      </p>
                    );
                  }
                  return null;
                })()}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Quản lý trực tiếp (Manager)</label>
                <select
                  value={userFormData.managerId}
                  onChange={e => setUserFormData({ ...userFormData, managerId: e.target.value })}
                  disabled={userFormData.role !== 'Employee'}
                  className="w-full px-3 py-2 border rounded-lg text-sm bg-white disabled:bg-slate-100"
                >
                  <option value="">-- Không có --</option>
                  {getManagersByDepartment(userFormData.departmentId).map(u => (
                    <option key={u.id} value={u.id}>{u.username} ({u.role})</option>
                  ))}
                </select>
                {userFormData.role !== 'Employee' && (
                  <p className="mt-1 text-xs text-slate-500">Chỉ Employee mới cần gán trực tiếp Manager.</p>
                )}
                {userFormData.role === 'Employee' && userFormData.departmentId && getManagersByDepartment(userFormData.departmentId).length === 0 && (
                  <p className="mt-1 text-xs text-amber-600">Hiện chưa có Manager nào cho phòng ban này.</p>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setIsUserModalOpen(false)}
                  className="px-4 py-2 border rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium"
                >
                  Lưu thay đổi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL RESET PASSWORD */}
      {isResetPwdModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-800">
              Đặt Lại Mật Khẩu ({resetPwdData.username})
            </h3>
            <form onSubmit={(e) => { e.preventDefault(); handleConfirmResetPassword(); }} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Mật khẩu mới</label>
                <input
                  type="password"
                  required
                  placeholder="Nhập mật khẩu mới..."
                  value={resetPwdData.newPassword}
                  onChange={e => setResetPwdData({ ...resetPwdData, newPassword: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-purple-500 outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsResetPwdModalOpen(false)}
                  className="px-4 py-2 border rounded-lg text-sm text-slate-600 hover:bg-slate-100"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm font-medium"
                >
                  Xác nhận
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DEPARTMENT */}
      {isDeptModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-800">
              {editingDept ? 'Sửa Phòng Ban' : 'Thêm Phòng Ban Mới'}
            </h3>
            <form onSubmit={(e) => { e.preventDefault(); handleSaveDepartment(deptFormData); }} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Tên phòng ban</label>
                <input
                  type="text"
                  required
                  placeholder="VD: Phòng CNTT, Phòng Kế Toán..."
                  value={deptFormData.name}
                  onChange={e => setDeptFormData({ ...deptFormData, name: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Mô tả</label>
                <textarea
                  rows="3"
                  placeholder="Mô tả nhiệm vụ phòng ban..."
                  value={deptFormData.description}
                  onChange={e => setDeptFormData({ ...deptFormData, description: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsDeptModalOpen(false)}
                  className="px-4 py-2 border rounded-lg text-sm text-slate-600 hover:bg-slate-100"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium"
                >
                  Lưu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* KHUNG CHAT MODAL DÀNH CHO ADMIN */}
      <ChatModal
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        chatUsers={chatUsers}
        selectedChatUser={selectedChatUser}
        onSelectContact={handleSelectContact}
        messages={messages}
        inputMessage={inputMessage}
        setInputMessage={setInputMessage}
        onSendMessage={handleSendMessage}
        chatContainerRef={chatContainerRef}
        messagesEndRef={messagesEndRef}
        onScrollChat={handleScrollChat}
        isLoadingMore={isLoadingMore}
      />

    </div>
  );
}