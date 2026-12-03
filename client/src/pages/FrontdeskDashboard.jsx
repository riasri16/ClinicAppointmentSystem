
import { useEffect, useState } from "react";
import {
    CalendarDays,
    Clock,
    CheckCircle,
    Users,
    RefreshCw
} from "lucide-react";

import API from "../services/api";
import Sidebar from "../components/Sidebar";
import "../styles/Dashboard.css";

const FrontdeskDashboard = () => {
    const [appointments, setAppointments] = useState([]);
    const [stats, setStats] = useState({
        total: 0,
        today: 0,
        pending: 0,
        confirmed: 0
    });

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchDashboard = async () => {
        try {
            setLoading(true);
            setError("");

            const [appointmentResponse, dashboardResponse] =
                await Promise.all([
                    API.get("/appointments"),
                    API.get("/appointments/dashboard")
                ]);

            const appointmentData = appointmentResponse.data;
            const dashboardData = dashboardResponse.data;

            const list = Array.isArray(appointmentData)
                ? appointmentData
                : appointmentData.appointments || [];

            setAppointments(list.slice(0, 6));

            // Adjust these mappings after confirming your API response.
            setStats({
                total: dashboardData.totalAppointments ?? list.length,
                today: dashboardData.todayAppointments ?? 0,
                pending: dashboardData.pendingAppointments ?? 0,
                confirmed: dashboardData.confirmedAppointments ?? 0
            });

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load dashboard information."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDashboard();
    }, []);

    const cards = [
        {
            title: "Total Appointments",
            value: stats.total,
            icon: CalendarDays,
            color: "blue"
        },
        {
            title: "Today's Appointments",
            value: stats.today,
            icon: Clock,
            color: "purple"
        },
        {
            title: "Pending Requests",
            value: stats.pending,
            icon: Users,
            color: "orange"
        },
        {
            title: "Confirmed",
            value: stats.confirmed,
            icon: CheckCircle,
            color: "green"
        }
    ];

    return (
        <div className="dashboard-layout">
            <Sidebar />

            <main className="dashboard-main">
                <header className="dashboard-header">
                    <div>
                        <h1>Frontdesk Dashboard</h1>
                        <p>Manage your clinic appointments and patients.</p>
                    </div>

                    <button
                        className="refresh-button"
                        onClick={fetchDashboard}
                    >
                        <RefreshCw size={17} />
                        Refresh
                    </button>
                </header>

                {error && (
                    <div className="dashboard-error">{error}</div>
                )}

                <section className="stats-grid">
                    {cards.map((card) => {
                        const Icon = card.icon;

                        return (
                            <div className="stat-card" key={card.title}>
                                <div className={`stat-icon ${card.color}`}>
                                    <Icon size={23} />
                                </div>

                                <div>
                                    <p>{card.title}</p>
                                    <h2>
                                        {loading ? "..." : card.value}
                                    </h2>
                                </div>
                            </div>
                        );
                    })}
                </section>

                <section className="appointments-section">
                    <div className="section-heading">
                        <div>
                            <h2>Recent Appointments</h2>
                            <p>Latest patient appointment records</p>
                        </div>
                    </div>

                    {loading ? (
                        <p className="empty-message">
                            Loading appointments...
                        </p>
                    ) : appointments.length === 0 ? (
                        <p className="empty-message">
                            No appointments found.
                        </p>
                    ) : (
                        <div className="table-wrapper">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Patient</th>
                                        <th>Email</th>
                                        <th>Date</th>
                                        <th>Time</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {appointments.map((appointment) => (
                                        <tr key={appointment._id}>
                                            <td>
                                                {appointment.patientName}
                                            </td>

                                            <td>
                                                {appointment.patientEmail}
                                            </td>

                                            <td>
                                                {new Date(
                                                    appointment.startTime
                                                ).toLocaleDateString()}
                                            </td>

                                            <td>
                                                {new Date(
                                                    appointment.startTime
                                                ).toLocaleTimeString([], {
                                                    hour: "2-digit",
                                                    minute: "2-digit"
                                                })}
                                            </td>

                                            <td>
                                                <span className={`status-badge ${
                                                    appointment.status
                                                        ?.toLowerCase()
                                                        .replace(" ", "-")
                                                }`}>
                                                    {appointment.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            </main>
        </div>
    );
};

export default FrontdeskDashboard;
