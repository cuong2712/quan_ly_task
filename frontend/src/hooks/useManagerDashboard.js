import { useState, useEffect, useContext, useRef } from 'react';
import { startSignalRConnection, getSignalRConnection } from '../api/signalrService';
import { 
    getTasks, 
    createTask, 
    updateTask, 
    deleteTask, 
    getChatUsers, 
    getConversation, 
    sendChatMessage 
} from '../api/taskService';
import { AuthHeaderContext } from '../context/AuthHeaderContext';

export const useManagerDashboard = () => {
    const { user } = useContext(AuthHeaderContext);

    // ==========================================
    // 1. STATES DANH SÁCH TASK, BỘ LỌC & TÌM KIẾM
    // ==========================================
    const [tasks, setTasks] = useState([]);
    const [statusFilter, setStatusFilter] = useState('');
    const [priorityFilter, setPriorityFilter] = useState('');
    const [employeeFilter, setEmployeeFilter] = useState('');
    const [dueFilter, setDueFilter] = useState(''); 
    const [searchTerm, setSearchTerm] = useState('');

    // Phân trang Task
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const pageSize = 7;

    // Modals
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingTask, setEditingTask] = useState(null);
    const [selectedTask, setSelectedTask] = useState(null);
    const [isDetailOpen, setIsDetailOpen] = useState(false);

    // ==========================================
    // 2. STATES CHAT 1-1 & LAZY LOADING
    // ==========================================
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [chatUsers, setChatUsers] = useState([]);
    const [selectedChatUser, setSelectedChatUser] = useState(null);
    const [messages, setMessages] = useState([]);
    const [inputMessage, setInputMessage] = useState("");

    const [chatPage, setChatPage] = useState(1);
    const [hasMoreMessages, setHasMoreMessages] = useState(true);
    const [isLoadingMore, setIsLoadingMore] = useState(false);

    const messagesEndRef = useRef(null);
    const chatContainerRef = useRef(null);

    const selectedChatUserRef = useRef(selectedChatUser);
    useEffect(() => {
        selectedChatUserRef.current = selectedChatUser;
    }, [selectedChatUser]);

    // ==========================================
    // 3. STATES THÔNG BÁO & TOAST NỔI
    // ==========================================
    const [toasts, setToasts] = useState([]);
    const [unreadChatCount, setUnreadChatCount] = useState(0);
    const [notifications, setNotifications] = useState([]);
    const [showNotiDropdown, setShowNotiDropdown] = useState(false);

    const unreadMapRef = useRef({});

    // ==========================================
    // 4. HELPER FUNCTIONS
    // ==========================================
    const syncUnreadCount = () => {
        const total = Object.values(unreadMapRef.current).reduce((sum, count) => sum + (count || 0), 0);
        setUnreadChatCount(total);
    };

    const addToast = (title, message, type = 'info') => {
        const id = Date.now();
        setToasts(prev => [{ id, title, message, type }, ...prev]);
        setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000);
    };

    const removeToast = (id) => setToasts(prev => prev.filter(t => t.id !== id));

    const checkNotifications = (taskList) => {
        const notiList = [];
        const today = new Date();

        taskList.forEach(t => {
            if (t.status === 'Submitted') {
                notiList.unshift({ id: `sub-${t.id}`, text: `📥 Task #${t.id} "${t.title}" đã nộp, chờ duyệt!`, type: 'info' });
            }
            if (t.priority === 'High' && t.status !== 'Done') {
                notiList.unshift({ id: `prio-${t.id}`, text: `⚠️ Task #${t.id} "${t.title}" ưu tiên CAO!`, type: 'warning' });
            }
            if (t.dueDate && t.status !== 'Done') {
                if (new Date(t.dueDate) < today) {
                    notiList.unshift({ id: `due-${t.id}`, text: `🚨 Task #${t.id} "${t.title}" đã QUÁ HẠN!`, type: 'danger' });
                }
            }
        });
        setNotifications(notiList);
    };

    const fetchChatUsersList = async () => {
        try {
            const resUsers = await getChatUsers();
            let userList = [];
            if (Array.isArray(resUsers)) userList = resUsers;
            else if (Array.isArray(resUsers?.data)) userList = resUsers.data;
            else if (Array.isArray(resUsers?.data?.data)) userList = resUsers.data.data;
            else if (Array.isArray(resUsers?.items)) userList = resUsers.items;

            setChatUsers(userList);
            return userList;
        } catch (error) {
            console.error('Lỗi tải danh bạ:', error);
            setChatUsers([]);
            return [];
        }
    };

    // ==========================================
    // 5. CALL API LẤY DANH SÁCH TASK
    // ==========================================
    const fetchTasks = async () => {
        try {
            const status = statusFilter.trim() ? statusFilter : null;
            const priority = priorityFilter.trim() ? priorityFilter : null;
            const targetUserId = employeeFilter ? Number(employeeFilter) : null;

            const res = await getTasks(status, priority, targetUserId, currentPage, pageSize);

            let rawList = [];
            let totalP = 1;
            let totalC = 0;

            const dataObj = res?.data ?? res?.Data ?? res;

            if (Array.isArray(dataObj)) {
                rawList = dataObj;
                totalC = dataObj.length;
            } else if (dataObj && typeof dataObj === 'object') {
                const items = dataObj.items ?? dataObj.Items ?? (Array.isArray(dataObj.data) ? dataObj.data : null);
                if (Array.isArray(items)) {
                    rawList = items;
                    totalP = dataObj.totalPages ?? dataObj.TotalPages ?? 1;
                    totalC = dataObj.totalCount ?? dataObj.TotalCount ?? items.length;
                }
            }

            setTotalPages(totalP);
            setTotalCount(totalC);

            const today = new Date();
            let filteredList = [...rawList];

            if (dueFilter === 'expiring') {
                filteredList = filteredList.filter(t => {
                    if (!t.dueDate || t.status === 'Done') return false;
                    const diffHours = (new Date(t.dueDate) - today) / (1000 * 60 * 60);
                    return diffHours > 0 && diffHours <= 24;
                });
            } else if (dueFilter === 'overdue') {
                filteredList = filteredList.filter(t => {
                    if (!t.dueDate || t.status === 'Done') return false;
                    return new Date(t.dueDate) < today;
                });
            }

            if (searchTerm.trim()) {
                const term = searchTerm.toLowerCase().trim();
                filteredList = filteredList.filter(t => 
                    t.title?.toLowerCase().includes(term) || 
                    t.description?.toLowerCase().includes(term)
                );
            }

            setTasks(filteredList);
            checkNotifications(rawList);
        } catch (error) {
            console.error('Lỗi tải task:', error);
            setTasks([]);
        }
    };

    useEffect(() => {
        if (user) {
            fetchTasks();
            fetchChatUsersList();
        }
    }, [user, currentPage, statusFilter, priorityFilter, employeeFilter, dueFilter, searchTerm]);

    // ==========================================
    // 6. REAL-TIME SIGNALR LISTENER (ĐÃ SỬA CHỐNG TRÙNG LẶP)
    // ==========================================
    useEffect(() => {
        if (!user) return;

        const conn = getSignalRConnection();

        const setupSignalR = async () => {
            await startSignalRConnection();

            // 🟢 XÓA LISTENER CŨ TRƯỚC KHI ĐĂNG KÝ MỚI
            conn.off("TaskSubmitted");
            conn.off("TaskStatusUpdated");
            conn.off("ReceiveChatMessage");

            // 1. Khi Nhân viên nộp bài
            conn.on("TaskSubmitted", (submittedTask) => {
                setTasks(prev => prev.map(t => t.id === submittedTask.id ? { ...t, ...submittedTask, status: 'Submitted' } : t));
                addToast("📥 Báo cáo mới nộp!", `Nhân viên vừa nộp báo cáo cho Task #${submittedTask.id}`, "info");
            });

            // 2. Khi cập nhật trạng thái Task
            conn.on("TaskStatusUpdated", (updatedTask) => {
                setTasks(prev => prev.map(t => t.id === updatedTask.id ? { ...t, ...updatedTask } : t));
            });

            // 3. LẮNG NGHE CHAT REALTIME
            conn.on("ReceiveChatMessage", (newMsg) => {
                const senderId = newMsg.senderId || newMsg.SenderId;
                const receiverId = newMsg.receiverId || newMsg.ReceiverId;
                const senderName = newMsg.senderName || newMsg.SenderName || newMsg.username || 'Thành viên';
                const messageContent = newMsg.message || newMsg.content || newMsg.Message || newMsg.Content || '';
                const msgTime = newMsg.createdAt || newMsg.CreatedAt || new Date().toISOString();

                const currentChatUser = selectedChatUserRef.current;
                const activeId = currentChatUser?.id ?? currentChatUser?.Id;

                if (activeId && (String(senderId) === String(activeId) || String(receiverId) === String(activeId))) {
                    setMessages(prev => {
                        if (newMsg.id && prev.some(m => String(m.id) === String(newMsg.id))) return prev;
                        return [...prev, {
                            id: newMsg.id || Date.now(),
                            senderId: senderId,
                            receiverId: receiverId,
                            content: messageContent,
                            message: messageContent,
                            createdAt: msgTime
                        }];
                    });
                    setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
                } else if (String(senderId) !== String(user?.id)) {
                    addToast(`💬 Tin nhắn từ ${senderName}`, messageContent, "chat");
                    unreadMapRef.current[senderId] = (unreadMapRef.current[senderId] || 0) + 1;
                    syncUnreadCount();
                }

                setChatUsers(prev => {
                    const list = [...prev];
                    const idx = list.findIndex(u => String(u.id) === String(senderId));

                    if (idx !== -1) {
                        const updatedUser = {
                            ...list[idx],
                            lastMessage: messageContent,
                            lastMessageTime: msgTime,
                            unreadCount: unreadMapRef.current[senderId] || 0
                        };
                        list.splice(idx, 1);
                        return [updatedUser, ...list];
                    }
                    return prev;
                });
            });
        };

        setupSignalR();

        return () => {
            conn.off("TaskSubmitted");
            conn.off("TaskStatusUpdated");
            conn.off("ReceiveChatMessage");
        };
    }, [user]);

    // ==========================================
    // 7. LAZY LOADING & CHAT LOGIC
    // ==========================================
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
                    const existingIds = new Set(prev.map(m => m.id));
                    const newOldMsgs = msgList.filter(m => !existingIds.has(m.id));
                    return [...newOldMsgs, ...prev];
                });

                requestAnimationFrame(() => {
                    if (container) {
                        container.scrollTop = container.scrollHeight - prevScrollHeight;
                    }
                });
            } else {
                setMessages(msgList);
                setChatPage(1);
                setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'auto' }), 100);
            }
        } catch (error) {
            console.error('Lỗi tải tin nhắn:', error);
        } finally {
            if (isLoadMore) setIsLoadingMore(false);
        }
    };

    const handleScrollChat = (e) => {
        const { scrollTop } = e.target;
        if (scrollTop <= 20 && hasMoreMessages && !isLoadingMore && selectedChatUser) {
            const nextPage = chatPage + 1;
            setChatPage(nextPage);
            fetchConversationMessages(selectedChatUser.id, nextPage, true);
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
        if (list.length === 0) {
            list = await fetchChatUsersList();
        }
        const activeUser = targetUser || selectedChatUser || (list.length > 0 ? list[0] : null);
        if (activeUser) {
            handleSelectContact(activeUser);
        } else {
            syncUnreadCount();
        }
    };

    const handleSendMessage = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        if (!inputMessage.trim() || !selectedChatUser) return;

        try {
            await sendChatMessage(selectedChatUser.id, inputMessage.trim());
            setInputMessage("");
            await fetchConversationMessages(selectedChatUser.id, 1, false);
        } catch (error) {
            alert('Không thể gửi tin nhắn!');
        }
    };

    // ==========================================
    // 8. MANAGER TASK ACTIONS
    // ==========================================
    const handleSaveTask = async (taskData) => {
        try {
            if (editingTask) {
                await updateTask(editingTask.id, taskData);
                addToast("Thành công", `Đã cập nhật Task #${editingTask.id}!`, "success");
            } else {
                await createTask(taskData);
                addToast("Thành công", "Đã giao Task mới thành công!", "success");
            }
            setIsModalOpen(false);
            setEditingTask(null);
            fetchTasks();
        } catch (error) {
            console.error("Lỗi lưu task:", error);
            alert("Không thể lưu thông tin task!");
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm('Bạn có chắc chắn muốn xóa task này?')) {
            try {
                await deleteTask(id);
                addToast("Đã xóa", `Task #${id} đã bị xóa khỏi hệ thống.`, "info");
                fetchTasks();
            } catch (error) {
                console.error("Lỗi xóa task:", error);
                alert("Không thể xóa task này!");
            }
        }
    };

    const handleApproveTask = async (task, approved = true) => {
        try {
            const newStatus = approved ? 'Done' : 'In Progress';
            await updateTask(task.id, { ...task, status: newStatus });
            addToast(
                approved ? "Đã Phê Duyệt" : "Đã Yêu Cầu Sửa",
                approved ? '✅ Đã hoàn thành Task!' : '🔄 Đã yêu cầu nhân viên làm lại!',
                approved ? "success" : "warning"
            );
            if (isDetailOpen) setIsDetailOpen(false);
            fetchTasks();
        } catch (error) {
            console.error("Lỗi phê duyệt task:", error);
            alert("Không thể cập nhật trạng thái duyệt!");
        }
    };

    // ==========================================
    // 9. THỐNG KÊ DASHBOARD (METRICS)
    // ==========================================
    const today = new Date();
    const metrics = {
        total: totalCount,
        submitted: tasks.filter(t => t.status === 'Submitted').length,
        done: tasks.filter(t => t.status === 'Done').length,
        inProgress: tasks.filter(t => t.status === 'In Progress').length,
        overdue: tasks.filter(t => t.dueDate && t.status !== 'Done' && new Date(t.dueDate) < today).length
    };

    // ==========================================
    // 10. EXPORT HOOK DATA
    // ==========================================
    return {
        user, tasks, metrics,
        statusFilter, setStatusFilter,
        priorityFilter, setPriorityFilter,
        employeeFilter, setEmployeeFilter,
        dueFilter, setDueFilter,
        searchTerm, setSearchTerm,
        isModalOpen, setIsModalOpen,
        editingTask, setEditingTask,
        selectedTask, setSelectedTask,
        isDetailOpen, setIsDetailOpen,
        currentPage, setCurrentPage,
        totalPages, totalCount,
        isChatOpen, setIsChatOpen,
        chatUsers, selectedChatUser,
        messages, inputMessage, setInputMessage,
        messagesEndRef, chatContainerRef,
        isLoadingMore, hasMoreMessages,
        notifications, showNotiDropdown, setShowNotiDropdown,
        toasts, removeToast, unreadChatCount,
        fetchTasks,
        handleOpenCreateModal: () => { setEditingTask(null); setIsModalOpen(true); },
        handleOpenEditModal: (task) => { setEditingTask(task); setIsModalOpen(true); },
        handleSaveTask,
        handleDelete,
        handleApproveTask,
        handleOpenChatModal,
        handleSelectContact,
        handleSendMessage,
        handleScrollChat
    };
};