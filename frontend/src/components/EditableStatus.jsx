import { taskService } from '../api/taskService';

export default function EditableStatus({ task, onUpdate }) {
    const handleChange = async (e) => {
        const newStatus = e.target.value;
        try {
            await taskService.updateStatus(task.id, newStatus);
            if (onUpdate) onUpdate();
        } catch (err) {
            alert("Cập nhật trạng thái thất bại!");
        }
    };

    return (
        <select value={task.status} onChange={handleChange} className="border rounded px-2 py-1 text-xs bg-gray-50 font-semibold">
            <option value="To Do">To Do</option>
            <option value="In Progress">In Progress</option>
            <option value="Done">Done</option>
        </select>
    );
}