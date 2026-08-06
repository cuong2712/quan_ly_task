import { useState } from 'react';
import { taskService } from '../api/taskService';

export default function EditableTitle({ task, onUpdate }) {
    const [isEditing, setIsEditing] = useState(false);
    const [title, setTitle] = useState(task.title);

    const handleSave = async () => {
        try {
            await taskService.updateTitle(task.id, title);
            setIsEditing(false);
            if (onUpdate) onUpdate();
        } catch (err) {
            alert("Cập nhật tiêu đề thất bại!");
        }
    };

    return isEditing ? (
        <div className="flex gap-2">
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="border px-2 py-1 text-sm rounded" />
            <button onClick={handleSave} className="bg-green-600 text-white px-2 py-1 text-xs rounded">Lưu</button>
            <button onClick={() => setIsEditing(false)} className="bg-gray-400 text-white px-2 py-1 text-xs rounded">Hủy</button>
        </div>
    ) : (
        <span onClick={() => setIsEditing(true)} className="cursor-pointer hover:text-blue-600" title="Bấm để sửa">{task.title}</span>
    );
}