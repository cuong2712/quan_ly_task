import * as signalR from '@microsoft/signalr';

let connection = null;

// 1. Tạo kết nối SignalR Singleton
export const getSignalRConnection = () => {
    if (!connection) {
        // Lấy Token JWT lưu ở localStorage
        const token = localStorage.getItem('token') || JSON.parse(localStorage.getItem('currentUser') || '{}')?.token;

        connection = new signalR.HubConnectionBuilder()
            .withUrl('http://localhost:5000/hubs/task', { // Port Backend ASP.NET Core (5000)
                accessTokenFactory: () => token
            })
            .withAutomaticReconnect([0, 2000, 5000, 10000]) // Tự kết nối lại khi mất mạng
            .configureLogging(signalR.LogLevel.Information)
            .build();
    }
    return connection;
};

// 2. Hàm khởi chạy SignalR Connection (Xuất tên hàm chính xác)
export const startSignalRConnection = async () => {
    const conn = getSignalRConnection();
    if (conn.state === signalR.HubConnectionState.Disconnected) {
        try {
            await conn.start();
            console.log("🟢 SignalR Real-time Connected!");
        } catch (err) {
            console.error("🔴 SignalR Connection Error: ", err);
        }
    }
    return conn;
};