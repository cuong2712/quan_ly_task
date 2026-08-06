import { useState } from 'react';
import { taskService } from '../api/taskService';

export default function UserTasksPage() {
    const [targetUserId, setTargetUserId] = useState(2);
    const [tasks, setTasks] = useState([]);
    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSearch = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const res = await taskService.getTasksByUser(targetUserId);
            setTasks(res.data || []);
            setMessage(res.message || '');
        } catch (err) {
            setTasks([]);
            setMessage(err.response?.data?.message || "Lỗi khi gọi API xem task của user!");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="bg-white p-6 rounded-lg shadow">
                <h2 className="text-xl font-bold mb-4">Tra Cứu Task Theo User ID</h2>
                <form onSubmit={handleSearch} className="flex gap-4 items-center">
                    <input 
                        type="number" 
                        value={targetUserId} 
                        onChange={(e) => setTargetUserId(e.target.value)} 
                        className="border rounded px-3 py-2 w-32" 
                        placeholder="User ID"
                    />
                    <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">Tìm kiếm</button>
                </form>
            </div>

            {message && <div className="bg-blue-50 text-blue-700 p-4 rounded-lg border border-blue-200">{message}</div>}

            {loading ? (
                <div className="text-center py-6 text-gray-500">Đang tải...</div>
            ) : (
                <div className="bg-white shadow rounded-lg overflow-hidden">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">ID</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tiêu đề</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Trạng thái</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Ưu tiên</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {tasks.map(task => (
                                <tr key={task.id}>
                                    <td className="px-6 py-4 text-sm">{task.id}</td>
                                    <td className="px-6 py-4 text-sm font-medium">{task.title}</td>
                                    <td className="px-6 py-4 text-sm">{task.status}</td>
                                    <td className="px-6 py-4 text-sm">{task.priority}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}