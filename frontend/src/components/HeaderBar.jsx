import React from 'react';
import { useAuthHeader } from '../context/AuthHeaderContext';
import { useNavigate } from 'react-router-dom';

export default function HeaderBar() {
    const { user, logout } = useAuthHeader();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <header className="bg-white shadow px-6 py-4 flex justify-between items-center">
            <div className="flex items-center gap-4">
                <h1 className="text-xl font-bold text-blue-600">Task Management Full-Stack</h1>
            </div>

            {user && (
                <div className="flex items-center gap-4">
                    <div className="text-right">
                        <p className="text-sm font-semibold text-gray-800">{user.username}</p>
                        <span className="text-xs px-2 py-0.5 bg-blue-100 text-blue-700 rounded font-medium">
                            {user.role} (ID: {user.id})
                        </span>
                    </div>
                    <button
                        onClick={handleLogout}
                        className="px-3 py-1.5 bg-red-50 text-red-600 rounded-md hover:bg-red-100 text-sm font-medium transition"
                    >
                        Đăng xuất
                    </button>
                </div>
            )}
        </header>
    );
}