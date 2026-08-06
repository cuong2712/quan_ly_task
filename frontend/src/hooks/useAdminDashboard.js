import { useState, useEffect } from 'react';
import {
    getAllUsers,
    createUserByAdmin,
    updateUserByAdmin,
    toggleUserStatus,
    resetUserPassword,
    deleteUserByAdmin,
    getDepartments,
    createDepartment,
    updateDepartment,
    deleteDepartment,
    getDashboardSummary
} from '../api/adminService';
import { useRef } from 'react';
import { startSignalRConnection, getSignalRConnection } from '../api/signalrService';
import { getChatUsers, getConversation, sendChatMessage } from '../api/taskService';

export const useAdminDashboard = () => {
    const [activeTab, setActiveTab] = useState('users');
    const [users, setUsers] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [loading, setLoading] = useState(false);
    const [dashboardSummary, setDashboardSummary] = useState(null);

    // 🟢 State quản lý bộ lọc
    const [searchTerm, setSearchTerm] = useState('');
    const [filterDepartment, setFilterDepartment] = useState(''); // Lọc theo Phòng Ban
    const [filterRole, setFilterRole] = useState('');             // Lọc theo Role
    const [filterStatus, setFilterStatus] = useState('');           // Lọc theo Trạng thái (Active/Inactive)

    // Modal Reset Password State
    const [isResetPwdModalOpen, setIsResetPwdModalOpen] = useState(false);
    const [resetPwdData, setResetPwdData] = useState({ userId: null, username: '', newPassword: '' });

    // Modal User State
    const [isUserModalOpen, setIsUserModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState(null);
    const [userFormData, setUserFormData] = useState({
        username: '',
        password: '',
        role: 'Employee',
        departmentId: '',
        managerId: ''
    });

    // Modal Department State
    const [isDeptModalOpen, setIsDeptModalOpen] = useState(false);
    const [editingDept, setEditingDept] = useState(null);
    const [deptFormData, setDeptFormData] = useState({
        name: '',
        description: ''
    });

    const [message, setMessage] = useState({ text: '', type: 'success' });

    // CHAT states
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [chatUsers, setChatUsers] = useState([]);
    const [selectedChatUser, setSelectedChatUser] = useState(null);
    const [messages, setMessages] = useState([]);
    const [inputMessage, setInputMessage] = useState('');
    const messagesEndRef = useRef(null);
    const chatContainerRef = useRef(null);
    const [chatPage, setChatPage] = useState(1);
    const [hasMoreMessages, setHasMoreMessages] = useState(true);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const unreadMapRef = useRef({});
    const [unreadChatCount, setUnreadChatCount] = useState(0);

    // Fetch dữ liệu
    const fetchUsers = async () => {
        try {
            setLoading(true);
            const res = await getAllUsers();
            const data = res?.data || res || [];
            setUsers(Array.isArray(data) ? data : []);
        } catch (error) {
            console.error('Lỗi tải danh sách người dùng:', error);
            setMessage({ text: 'Không thể tải danh sách người dùng.', type: 'error' });
        } finally {
            setLoading(false);
        }
    };

    const fetchDepartments = async () => {
        try {
            const res = await getDepartments();
            const data = res?.data || res || [];
            setDepartments(Array.isArray(data) ? data : []);
        } catch (error) {
            console.error('Lỗi tải danh sách phòng ban:', error);
            setMessage({ text: 'Không thể tải danh sách phòng ban.', type: 'error' });
        }
    };

    useEffect(() => {
        fetchUsers();
        fetchDepartments();
        fetchSummary();
    }, []);

    const fetchSummary = async () => {
        try {
            const res = await getDashboardSummary();
            const data = res?.data || res || null;
            setDashboardSummary(data);
        } catch (error) {
            console.error('Lỗi tải tóm tắt dashboard:', error);
        }
    };

    // Handlers Modal User
    const openCreateUserModal = () => {
        setEditingUser(null);
        setUserFormData({
            username: '',
            password: '',
            role: 'Employee',
            departmentId: '',
            managerId: ''
        });
        setIsUserModalOpen(true);
    };

    const openEditUserModal = (user) => {
        setEditingUser(user);
        setUserFormData({
            username: user.username || '',
            password: '',
            role: user.role || 'Employee',
            departmentId: user.departmentId ?? '',
            managerId: user.managerId ?? ''
        });
        setIsUserModalOpen(true);
    };

    // Handlers Modal Dept
    const openCreateDeptModal = () => {
        setEditingDept(null);
        setDeptFormData({ name: '', description: '' });
        setIsDeptModalOpen(true);
    };

    const openEditDeptModal = (department) => {
        setEditingDept(department);
        setDeptFormData({
            name: department.name || '',
            description: department.description || ''
        });
        setIsDeptModalOpen(true);
    };

    // Save Handlers User
    const handleSaveUser = async (formData) => {
        try {
            // Chuẩn hóa Payload gửi lên API
            const payload = {
                username: formData.username?.trim(),
                role: formData.role || 'Employee',
                
                departmentId: (formData.departmentId !== '' && formData.departmentId !== null && formData.departmentId !== undefined) 
                    ? Number(formData.departmentId) 
                    : null,

                managerId: (formData.managerId !== '' && formData.managerId !== null && formData.managerId !== undefined) 
                    ? Number(formData.managerId) 
                    : null
            };

            if (!editingUser) {
                payload.password = formData.password;
            }

            if (editingUser) {
                await updateUserByAdmin(editingUser.id, payload);
                setMessage({ text: 'Cập nhật người dùng thành công!', type: 'success' });
            } else {
                await createUserByAdmin(payload);
                setMessage({ text: 'Tạo tài khoản mới thành công!', type: 'success' });
            }

            setIsUserModalOpen(false);
            setEditingUser(null);
            fetchUsers();
        } catch (error) {
            const apiError = error.response?.data?.message || error.response?.data?.title || 'Lỗi lưu thông tin người dùng!';
            setMessage({ text: apiError, type: 'error' });
        }
    };

    const handleDeleteUser = async (id) => {
        if (!window.confirm('Bạn có chắc chắn muốn xóa tài khoản này?')) return;
        try {
            await deleteUserByAdmin(id);
            setMessage({ text: 'Xóa tài khoản thành công!', type: 'success' });
            fetchUsers();
        } catch (error) {
            setMessage({ text: 'Không thể xóa tài khoản!', type: 'error' });
        }
    };

    const handleToggleStatus = async (id) => {
        try {
            await toggleUserStatus(id);
            setMessage({ text: 'Thay đổi trạng thái tài khoản thành công!', type: 'success' });
            fetchUsers();
        } catch (error) {
            const apiError = error.response?.data?.message || 'Không thể thay đổi trạng thái tài khoản!';
            setMessage({ text: apiError, type: 'error' });
        }
    };

    // Modal Reset Password
    const openResetPasswordModal = (user) => {
        setResetPwdData({ userId: user.id, username: user.username, newPassword: '' });
        setIsResetPwdModalOpen(true);
    };

    const handleConfirmResetPassword = async () => {
        if (!resetPwdData.newPassword || !resetPwdData.newPassword.trim()) {
            setMessage({ text: 'Vui lòng nhập mật khẩu mới!', type: 'error' });
            return;
        }

        try {
            await resetUserPassword(resetPwdData.userId, resetPwdData.newPassword.trim());
            setMessage({ text: `Đặt lại mật khẩu cho ${resetPwdData.username} thành công!`, type: 'success' });
            setIsResetPwdModalOpen(false);
            setResetPwdData({ userId: null, username: '', newPassword: '' });
        } catch (error) {
            setMessage({ text: 'Không thể đặt lại mật khẩu!', type: 'error' });
        }
    };

    // Department Handlers
    const handleSaveDepartment = async (formData) => {
        try {
            if (editingDept) {
                await updateDepartment(editingDept.id, formData);
                setMessage({ text: 'Cập nhật phòng ban thành công!', type: 'success' });
            } else {
                await createDepartment(formData);
                setMessage({ text: 'Tạo phòng ban mới thành công!', type: 'success' });
            }
            setIsDeptModalOpen(false);
            setEditingDept(null);
            fetchDepartments();
        } catch (error) {
            setMessage({ text: 'Có lỗi xảy ra khi lưu phòng ban!', type: 'error' });
        }
    };

    const handleDeleteDepartment = async (id) => {
        if (!window.confirm('Bạn có chắc chắn muốn xóa phòng ban này?')) return;
        try {
            await deleteDepartment(id);
            fetchDepartments();
            setMessage({ text: 'Xóa phòng ban thành công!', type: 'success' });
        } catch (error) {
            setMessage({ text: 'Không thể xóa phòng ban!', type: 'error' });
        }
    };

    const managersList = users.filter(u => u.role === 'Manager');

    // ===== Chat helpers =====
    const syncUnreadCount = () => {
        const total = Object.values(unreadMapRef.current).reduce((sum, c) => sum + (c || 0), 0);
        setUnreadChatCount(total);
    };

    const fetchChatUsersList = async () => {
        try {
            const res = await getChatUsers();
            const list = Array.isArray(res) ? res : (res?.data || res?.data?.data || res?.items || []);
            setChatUsers(list);
            return list;
        } catch (err) {
            console.error('Lỗi tải chat users', err);
            setChatUsers([]);
            return [];
        }
    };

    const fetchConversationMessages = async (otherUserId, page = 1, isLoadMore = false) => {
        if (!otherUserId) return;
        try {
            if (isLoadMore) setIsLoadingMore(true);
            const res = await getConversation(otherUserId, page, 20);
            const msgList = Array.isArray(res) ? res : (res?.data || res?.data?.data || []);
            setHasMoreMessages(msgList.length >= 20);

            if (isLoadMore) {
                const container = chatContainerRef.current;
                const prevScrollHeight = container ? container.scrollHeight : 0;
                setMessages(prev => {
                    const existing = new Set(prev.map(m => m.id));
                    const newOld = msgList.filter(m => !existing.has(m.id));
                    return [...newOld, ...prev];
                });
                requestAnimationFrame(() => {
                    if (container) container.scrollTop = container.scrollHeight - prevScrollHeight;
                });
            } else {
                setMessages(msgList);
                setChatPage(1);
                setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'auto' }), 100);
            }
        } catch (err) {
            console.error('Lỗi tải conversation', err);
        } finally {
            if (isLoadMore) setIsLoadingMore(false);
        }
    };

    const handleSelectContact = (contact) => {
        setSelectedChatUser(contact);
        unreadMapRef.current[contact.id] = 0;
        syncUnreadCount();
        setChatUsers(prev => prev.map(u => u.id === contact.id ? { ...u, unreadCount: 0 } : u));
        fetchConversationMessages(contact.id, 1, false);
    };

    const handleOpenChatModal = async (targetUser = null) => {
        setIsChatOpen(true);
        let list = chatUsers;
        if (!list || list.length === 0) list = await fetchChatUsersList();
        const activeUser = targetUser || selectedChatUser || (list.length > 0 ? list[0] : null);
        if (activeUser) handleSelectContact(activeUser);
        else syncUnreadCount();
    };

    const handleScrollChat = (e) => {
        const { scrollTop } = e.target;
        if (scrollTop <= 20 && hasMoreMessages && !isLoadingMore && selectedChatUser) {
            const next = chatPage + 1;
            setChatPage(next);
            fetchConversationMessages(selectedChatUser.id, next, true);
        }
    };

    const handleSendMessage = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        if (!inputMessage.trim() || !selectedChatUser) return;
        try {
            await sendChatMessage(selectedChatUser.id, inputMessage.trim());
            setInputMessage('');
            await fetchConversationMessages(selectedChatUser.id, 1, false);
        } catch (err) {
            console.error('Không thể gửi tin nhắn', err);
            alert('Không thể gửi tin nhắn!');
        }
    };

    // SignalR setup to listen to ReceiveChatMessage
    useEffect(() => {
        const setup = async () => {
            await startSignalRConnection();
            const conn = getSignalRConnection();
            conn.off('ReceiveChatMessage');
            conn.on('ReceiveChatMessage', (newMsg) => {
                const senderId = newMsg.senderId || newMsg.SenderId;
                const messageContent = newMsg.message || newMsg.Message || newMsg.content || '';
                const msgTime = new Date(newMsg.createdAt || newMsg.CreatedAt || Date.now()).getTime();

                const currentSelected = selectedChatUser;
                if (currentSelected && String(senderId) === String(currentSelected.id)) {
                    setMessages(prev => {
                        if (newMsg.id && prev.some(m => String(m.id) === String(newMsg.id))) return prev;
                        return [...prev, { id: newMsg.id || Date.now(), senderId, receiverId: newMsg.receiverId || null, message: messageContent, createdAt: newMsg.createdAt || new Date().toISOString(), senderName: newMsg.senderName || newMsg.SenderName }];
                    });
                    setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
                } else {
                    // update chatUsers list and unread map
                    unreadMapRef.current[senderId] = (unreadMapRef.current[senderId] || 0) + 1;
                    syncUnreadCount();
                    setChatUsers(prev => {
                        const list = [...prev];
                        const idx = list.findIndex(u => String(u.id) === String(senderId));
                        if (idx !== -1) {
                            const updated = { ...list[idx], lastMessage: messageContent, lastMessageTime: msgTime, unreadCount: unreadMapRef.current[senderId] || 0 };
                            list.splice(idx, 1);
                            return [updated, ...list];
                        }
                        return prev;
                    });
                }
            });
        };

        if (isChatOpen) setup();

        return () => {
            const conn = getSignalRConnection();
            if (conn) {
                conn.off('ReceiveChatMessage');
            }
        };
    }, [isChatOpen, selectedChatUser]);

    const getManagersByDepartment = (departmentId) => {
        if (!departmentId) return managersList;
        return managersList.filter(manager => manager.departmentId === Number(departmentId));
    };

    // 🟢 Logic lọc đa tiêu chí
    const filteredUsers = users.filter((u) => {
        const term = searchTerm.trim().toLowerCase();
        const matchesSearch =
            !term ||
            u.username?.toLowerCase().includes(term) ||
            u.id?.toString().includes(term) ||
            u.departmentName?.toLowerCase().includes(term);

        const matchesDept = !filterDepartment || u.departmentId === Number(filterDepartment);
        const matchesRole = !filterRole || u.role === filterRole;
        const matchesStatus =
            !filterStatus ||
            (filterStatus === 'active' && u.isActive) ||
            (filterStatus === 'inactive' && !u.isActive);

        return matchesSearch && matchesDept && matchesRole && matchesStatus;
    });

    // 🟢 Hàm reset nhanh các bộ lọc
    const resetFilters = () => {
        setSearchTerm('');
        setFilterDepartment('');
        setFilterRole('');
        setFilterStatus('');
    };

    // Cho phép frontend truy cập summary
    const getDashboardData = () => dashboardSummary; 

    return {
        activeTab,
        setActiveTab,
        users: filteredUsers,
        departments,
        managersList,
        loading,
        message,

        // 🟢 Bộ lọc (Filters)
        searchTerm,
        setSearchTerm,
        filterDepartment,
        setFilterDepartment,
        filterRole,
        setFilterRole,
        filterStatus,
        setFilterStatus,
        resetFilters,

        // Modal User
        isUserModalOpen,
        setIsUserModalOpen,
        editingUser,
        setEditingUser,
        userFormData,
        setUserFormData,
        openCreateUserModal,
        openEditUserModal,
        handleSaveUser,
        handleToggleStatus,
        handleDeleteUser,
        
        // Modal Reset Pwd
        isResetPwdModalOpen,
        setIsResetPwdModalOpen,
        resetPwdData,
        setResetPwdData,
        openResetPasswordModal,
        handleConfirmResetPassword,

        // Modal Dept
        handleSaveDepartment,
        handleDeleteDepartment,
        isDeptModalOpen,
        setIsDeptModalOpen,
        editingDept,
        setEditingDept,
        deptFormData,
        setDeptFormData,
        openCreateDeptModal,
        openEditDeptModal,
        getManagersByDepartment,

        // dashboard
        dashboardData: getDashboardData,
        fetchDashboard: fetchSummary,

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
        handleScrollChat,

        loadData: () => { fetchUsers(); fetchDepartments(); }
    };
};