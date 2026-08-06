import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { AuthHeaderProvider } from './context/AuthHeaderContext';
import HeaderBar from './components/HeaderBar';
import TaskListPage from './pages/TaskListPage';

export default function App() {
    return (
        <AuthHeaderProvider>
            <Router>
                <div className="min-h-screen bg-gray-100 text-gray-800">
                    <HeaderBar />
                    <nav className="bg-white shadow-sm px-6 py-3 flex gap-6 border-b">
                        <Link to="/" className="text-blue-600 font-semibold hover:underline">Tất cả Công việc</Link>
                    </nav>
                    <main className="max-w-7xl mx-auto p-6">
                        <Routes>
                            <Route path="/" element={<TaskListPage />} />
                        </Routes>
                    </main>
                </div>
            </Router>
        </AuthHeaderProvider>
    );
}