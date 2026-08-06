import EditableTitle from './EditableTitle';
import EditableStatus from './EditableStatus';
import EditableDates from './EditableDates';

export default function TaskTable({ tasks, fetchTasks, onDelete, onEdit }) {
    return (
        <div className="bg-white shadow rounded-lg overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                    <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">ID</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tiêu đề</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Trạng thái</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Ưu tiên</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Thời gian</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">User</th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Thao tác</th>
                    </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                    {tasks.map((task) => (
                        <tr key={task.id}>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{task.id}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                <EditableTitle task={task} onUpdate={fetchTasks} />
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm">
                                <EditableStatus task={task} onUpdate={fetchTasks} />
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{task.priority}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                <EditableDates task={task} onUpdate={fetchTasks} />
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{task.username} (ID: {task.userId})</td>
                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                                <button onClick={() => onEdit(task)} className="text-indigo-600 hover:text-indigo-900">Sửa</button>
                                <button onClick={() => onDelete(task.id)} className="text-red-600 hover:text-red-900">Xóa</button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}