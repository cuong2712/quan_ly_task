import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import HeaderBar from './components/HeaderBar';
import ManagerDashboard from './pages/ManagerDashboard';
import EmployeeDashboard from './pages/EmployeeDashboard';
import AdminDashboard from './pages/AdminDashboard';
import LoginPage from './pages/LoginPage';
import { AuthHeaderProvider, useAuthHeader } from './context/AuthHeaderContext';

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, errorInfo) {
        console.error("React ErrorBoundary caught error:", error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center p-6 text-center">
                    <div className="bg-white p-8 rounded-2xl shadow-xl max-w-md w-full border border-slate-200">
                        <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-4 font-bold text-xl">
                            ⚠️
                        </div>
                        <h2 className="text-xl font-bold text-slate-800 mb-2">Đã xảy ra sự cố giao diện</h2>
                        <p className="text-xs text-slate-500 mb-6 leading-relaxed">
                            {this.state.error?.message || 'Bộ nhớ tạm của trình duyệt hoặc phiên đăng nhập đã thay đổi. Vui lòng tải lại.'}
                        </p>
                        <button
                            onClick={() => {
                                localStorage.removeItem('currentUser');
                                localStorage.removeItem('token');
                                window.location.href = '/login';
                            }}
                            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl shadow transition cursor-pointer"
                        >
                            🔄 Đăng Nhập Lại Hệ Thống
                        </button>
                    </div>
                </div>
            );
        }
        return this.props.children;
    }
}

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
        <ErrorBoundary>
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
        </ErrorBoundary>
    );
}