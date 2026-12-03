import {
    BrowserRouter,
    Routes,
    Route,
    Navigate
} from "react-router-dom";

import { AuthProvider, useAuth } from "./context/AuthContext";

import Login from "./pages/Login";
import Register from "./pages/Register";
import FrontdeskDashboard from "./pages/FrontdeskDashboard";
import Appointments from "./pages/Appointments";
import Alerts from "./pages/Alerts";

import ProviderDashboard from "./pages/ProviderDashboard";
import ProviderAppointments from "./pages/ProviderAppointments";
import ProviderSlots from "./pages/ProviderSlots";
import VisitNotes from "./pages/VisitNotes";

import Sidebar from "./components/Sidebar";

const ProtectedRoute = ({ children, allowedRole }) => {
    const { user } = useAuth();
    const token = localStorage.getItem("token");

    if (!token || !user) {
        return <Navigate to="/" replace />;
    }

    if (allowedRole && user.role !== allowedRole) {
        return <Navigate to="/" replace />;
    }

    return children;
};

const AppRoutes = () => {
    const { user } = useAuth();

    return (
        <Routes>
            <Route
                path="/"
                element={
                    user ? (
                        user.role === "frontdesk" ? (
                            <Navigate to="/frontdesk" replace />
                        ) : user.role === "provider" ? (
                            <Navigate to="/provider" replace />
                        ) : (
                            <Login />
                        )
                    ) : (
                        <Login />
                    )
                }
            />

            <Route path="/register" element={<Register />} />

            {/* Frontdesk routes */}
            <Route
                path="/frontdesk"
                element={
                    <ProtectedRoute allowedRole="frontdesk">
                        <FrontdeskDashboard />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/frontdesk/appointments"
                element={
                    <ProtectedRoute allowedRole="frontdesk">
                        <Appointments />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/frontdesk/alerts"
                element={
                    <ProtectedRoute allowedRole="frontdesk">
                        <Alerts />
                    </ProtectedRoute>
                }
            />

            {/* Provider routes */}
            <Route
                path="/provider"
                element={
                    <ProtectedRoute allowedRole="provider">
                        <ProviderDashboard />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/provider/appointments"
                element={
                    <ProtectedRoute allowedRole="provider">
                        <ProviderAppointments />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/provider/slots"
                element={
                    <ProtectedRoute allowedRole="provider">
                        <ProviderSlots />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/provider/visit-notes"
                element={
                    <ProtectedRoute allowedRole="provider">
                        <VisitNotes />
                    </ProtectedRoute>
                }
            />

            <Route
                path="*"
                element={<Navigate to="/" replace />}
            />
        </Routes>
    );
};

const App = () => (
    <AuthProvider>
        <BrowserRouter>
            <AppRoutes />
        </BrowserRouter>
    </AuthProvider>
);

export default App;