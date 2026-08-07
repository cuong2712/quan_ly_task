// quan li user dang nhap, luu vao localStorage de giu trang thai khi reload trang
import React, { createContext, useContext, useState } from 'react';

export const AuthHeaderContext = createContext();

export function AuthHeaderProvider({ children }) {
    // Lấy user đã lưu trước đó (nếu có), mặc định nếu chưa đăng nhập thì null
    const [user, setUser] = useState(() => {
        try {
            const saved = localStorage.getItem('currentUser');
            return saved ? JSON.parse(saved) : null;
        } catch (e) {
            console.error("Lỗi parse currentUser từ localStorage:", e);
            localStorage.removeItem('currentUser');
            return null;
        }
    });

    const login = (userData) => {
        setUser(userData);
        localStorage.setItem('currentUser', JSON.stringify(userData));
    };

    const logout = () => {
        setUser(null);
        localStorage.removeItem('currentUser');
    };

    return (
        <AuthHeaderContext.Provider value={{ user, login, logout }}>
            {children}
        </AuthHeaderContext.Provider>
    );
}

export function useAuthHeader() {
    return useContext(AuthHeaderContext);
}