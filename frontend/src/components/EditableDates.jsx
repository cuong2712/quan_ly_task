import { useState } from 'react';
import { taskService } from '../api/taskService';

export default function EditableDates({ task, onUpdate }) {
    const [isEditing, setIsEditing] = useState(false);
    const [startDate, setStartDate] = useState(task.startDate ? task.startDate.substring(0, 16) : '');
    const [dueDate, setDueDate] = useState(task.dueDate ? task.dueDate.substring(0, 16) : '');

    const handleSave = async () => {
        try {
            await taskService.updateDates(task.id, startDate, dueDate);
            setIsEditing(false);
            if (onUpdate) onUpdate();
        } catch (err) {
            alert("Cập nhật ngày tháng thất bại!");
        }
    };

    return isEditing ? (
        <div className="flex flex-col gap-1 text-xs">
            <input type="datetime-local" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="border rounded px-1" />
            <input type="datetime-local" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="border rounded px-1" />
            <div className="flex gap-1">
                <button onClick={handleSave} className="bg-green-600 text-white px-2 py-0.5 rounded">Lưu</button>
                <button onClick={() => setIsEditing(false)} className="bg-gray-400 text-white px-2 py-0.5 rounded">Hủy</button>
            </div>
        </div>
    ) : (
        <div onClick={() => setIsEditing(true)} className="cursor-pointer text-xs hover:text-blue-600" title="Bấm để sửa ngày">
            <div>Bắt đầu: {task.startDate ? new Date(task.startDate).toLocaleString() : 'N/A'}</div>
            <div>Hạn chót: {task.dueDate ? new Date(task.dueDate).toLocaleString() : 'N/A'}</div>
        </div>
    );
}