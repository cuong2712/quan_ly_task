export default function TaskFilters({ filters, setFilters }) {
    const handleChange = (e) => {
        const { name, value } = e.target;
        setFilters(prev => ({ ...prev, [name]: value, pageNumber: 1 }));
    };

    return (
        <div className="bg-white p-4 rounded-lg shadow flex flex-wrap gap-4 items-center">
            <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Trạng thái</label>
                <select name="status" value={filters.status} onChange={handleChange} className="border rounded px-3 py-1.5 text-sm bg-gray-50">
                    <option value="">Tất cả</option>
                    <option value="To Do">To Do</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Done">Done</option>
                </select>
            </div>
            <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Ưu tiên</label>
                <select name="priority" value={filters.priority} onChange={handleChange} className="border rounded px-3 py-1.5 text-sm bg-gray-50">
                    <option value="">Tất cả</option>
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                </select>
            </div>
        </div>
    );
}