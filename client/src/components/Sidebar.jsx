import {
    LayoutDashboard,
    CalendarDays,
    Bell,
    LogOut,
    Stethoscope,
    Clock,
    FileText
} from "lucide-react";

import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const Sidebar = () => {
    const { logout, user } = useAuth();
    const navigate = useNavigate();

    const isProvider = user?.role === "provider";

    const handleLogout = () => {
        logout();
        navigate("/");
    };

    return (
        <aside className="sidebar">

            <div className="sidebar-brand">
                <Stethoscope size={30} />

                <div>
                    <h2>ClinicCare</h2>
                    <span>Management System</span>
                </div>
            </div>

            <div className="sidebar-user">
                <div className="user-avatar">
                    {user?.name?.charAt(0).toUpperCase()}
                </div>

                <div>
                    <strong>{user?.name}</strong>
                    <span>
                        {isProvider ? "Provider" : "Frontdesk"}
                    </span>
                </div>
            </div>

            <nav className="sidebar-nav">

                {isProvider ? (
                    <>
                        <NavLink to="/provider" end>
                            <LayoutDashboard />
                            Dashboard
                        </NavLink>

                        <NavLink to="/provider/appointments">
                            <CalendarDays />
                            My Appointments
                        </NavLink>

                        <NavLink to="/provider/slots">
                            <Clock />
                            Manage Slots
                        </NavLink>

                        <NavLink to="/provider/visit-notes">
                            <FileText />
                            Visit Notes
                        </NavLink>
                    </>
                ) : (
                    <>
                        <NavLink to="/frontdesk" end>
                            <LayoutDashboard />
                            Dashboard
                        </NavLink>

                        <NavLink to="/frontdesk/appointments">
                            <CalendarDays />
                            Appointments
                        </NavLink>

                        <NavLink to="/frontdesk/alerts">
                            <Bell />
                            Alerts
                        </NavLink>
                    </>
                )}

            </nav>

            <button
                className="logout-button"
                onClick={handleLogout}
            >
                <LogOut />
                Logout
            </button>

        </aside>
    );
};

export default Sidebar;