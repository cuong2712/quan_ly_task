import React, { useEffect, useState, useContext } from 'react';
import { getTasks, createTask, updateTask, deleteTask } from '../api/taskService';
import TaskTable from '../components/TaskTable';
import TaskFilters from '../components/TaskFilters';
import TaskFormModal from '../components/TaskFormModal';
import { AuthHeaderContext } from '../context/AuthHeaderContext';

export default function TaskListPage() {
    const [tasks, setTasks] = useState([]);
    const [filteredTasks, setFilteredTasks] = useState([]);
    const [filters, setFilters] = useState({ status: '', priority: '' });
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [currentTask, setCurrentTask] = useState(null);
    
    // State phân trang
    const [currentPage, setCurrentPage] = useState(1);
    const pageSize = 5;

    const { userId, role } = useContext(AuthHeaderContext);

    const fetchTasks = async () => {
        try {
            const data = await getTasks();
            // Đảm bảo luôn lấy ra mảng, phòng trường hợp API trả về dạng object bọc dữ liệu
            const taskList = Array.isArray(data) ? data : (data?.items || data?.data || []);
            setTasks(taskList);
            setFilteredTasks(taskList);
        } catch (error) {
            console.error('Lỗi khi tải danh sách task:', error);
            setTasks([]);
            setFilteredTasks([]);
        }
    };

    useEffect(() => {
        fetchTasks();
    }, [userId, role]);

    useEffect(() => {
        const safeTasks = Array.isArray(tasks) ? tasks : [];
        let result = safeTasks;
        
        if (filters.status) {
            result = result.filter(t => t.status === filters.status);
        }
        if (filters.priority) {
            result = result.filter(t => t.priority === filters.priority);
        }
        
        setFilteredTasks(result);
        setCurrentPage(1);
    }, [filters, tasks]);

    const handleSaveTask = async (taskData) => {
        try {
            if (currentTask) {
                await updateTask(currentTask.id, taskData);
            } else {
                await createTask(taskData);
            }
            setIsModalOpen(false);
            setCurrentTask(null);
            fetchTasks();
        } catch (error) {
            console.error('Lỗi khi lưu task:', error);
            alert('Có lỗi xảy ra khi lưu task!');
        }
    };

    const handleDeleteTask = async (id) => {
        if (window.confirm('Bạn có chắc muốn xóa task này không?')) {
            try {
                await deleteTask(id);
                fetchTasks();
            } catch (error) {
                console.error('Lỗi khi xóa task:', error);
            }
        }
    };

    // Đảm bảo filteredTasks luôn là mảng an toàn trước khi dùng .slice()
    const safeFilteredTasks = Array.isArray(filteredTasks) ? filteredTasks : [];
    const totalPages = Math.ceil(safeFilteredTasks.length / pageSize) || 1;
    const paginatedTasks = safeFilteredTasks.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
    );

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row justify-between items-center gap-4 bg-white p-4 rounded-lg shadow">
                <h1 className="text-2xl font-bold text-gray-800">Quản lý Công việc</h1>
                
                <div className="flex items-center gap-2">
                    <button
                        onClick={fetchTasks}
                        className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 flex items-center gap-1 font-medium"
                    >
                        🔄 Tải lại
                    </button>

                    <button
                        onClick={() => { setCurrentTask(null); setIsModalOpen(true); }}
                        className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 font-medium"
                    >
                        + Thêm Task Mới
                    </button>
                </div>
            </div>

            <div className="bg-white p-4 rounded-lg shadow">
                <TaskFilters filters={filters} setFilters={setFilters} />
            </div>

            <div className="bg-white rounded-lg shadow overflow-hidden">
                <TaskTable
                    tasks={paginatedTasks}
                    onEdit={(task) => { setCurrentTask(task); setIsModalOpen(true); }}
                    onDelete={handleDeleteTask}
                    onRefresh={fetchTasks}
                />

                <div className="flex justify-between items-center p-4 bg-gray-50 border-t">
                    <span className="text-sm text-gray-600">
                        Hiển thị trang <span className="font-semibold">{currentPage}</span> / <span className="font-semibold">{totalPages}</span> (Tổng số: {safeFilteredTasks.length} task)
                    </span>
                    <div className="flex gap-2">
                        <button
                            onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                            disabled={currentPage === 1}
                            className="px-3 py-1 bg-white border rounded disabled:opacity-50 hover:bg-gray-100"
                        >
                            Trang trước
                        </button>
                        <button
                            onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
                            disabled={currentPage === totalPages}
                            className="px-3 py-1 bg-white border rounded disabled:opacity-50 hover:bg-gray-100"
                        >
                            Trang sau
                        </button>
                    </div>
                </div>
            </div>

            <TaskFormModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSubmit={handleSaveTask}
                initialData={currentTask}
            />
        </div>
    );
}