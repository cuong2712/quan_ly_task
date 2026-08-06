import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import HeaderBar from './components/HeaderBar';
import ManagerDashboard from './pages/ManagerDashboard';
import EmployeeDashboard from './pages/EmployeeDashboard';
import AdminDashboard from './pages/AdminDashboard';
import LoginPage from './pages/LoginPage';
import { AuthHeaderProvider, useAuthHeader } from './context/AuthHeaderContext';

function ProtectedRoute({ children }) {
    const { user } = useAuthHeader();
    if (!user) {
        return <Navigate to="/login" replace />;
    }
    return children;
}

function DashboardRouter() {
    const { user } = useAuthHeader();
    if (user?.role === 'Admin') {
        return <AdminDashboard />;
    }
    if (user?.role === 'Manager') {
        return <ManagerDashboard />;
    }
    return <EmployeeDashboard />;
}

export default function App() {
    return (
        <AuthHeaderProvider>
            <BrowserRouter>
                <Routes>
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/*" element={
                        <ProtectedRoute>
                            <div className="min-h-screen bg-gray-100 flex flex-col">
                                <HeaderBar />
                                <main className="flex-1 p-4 md:p-6 max-w-7xl mx-auto w-full">
                                    <DashboardRouter />
                                </main>
                            </div>
                        </ProtectedRoute>
                    } />
                </Routes>
            </BrowserRouter>
        </AuthHeaderProvider>
    );
}