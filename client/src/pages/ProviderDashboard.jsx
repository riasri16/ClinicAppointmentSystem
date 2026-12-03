import { useEffect, useState } from "react";
import {
    CalendarDays,
    Clock,
    CheckCircle,
    Users,
    RefreshCw,
    FileText
} from "lucide-react";

import { Link } from "react-router-dom";
import API from "../services/api";
import Sidebar from "../components/Sidebar";
import "../styles/Provider.css";

const ProviderDashboard = () => {

    const [appointments, setAppointments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchAppointments = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await API.get(
                "/appointments/provider/my-appointments"
            );

            setAppointments(response.data.appointments || []);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load appointments"
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAppointments();
    }, []);

    const today = new Date();

    const todayAppointments = appointments.filter(item => {
        const date = new Date(item.startTime);

        return (
            date.toDateString() === today.toDateString() &&
            item.status !== "Available" &&
            item.status !== "Cancelled"
        );
    });

    const upcomingAppointments = appointments.filter(item => {
        return (
            new Date(item.startTime) >= today &&
            ["Requested", "Confirmed"].includes(item.status)
        );
    });

    const availableSlots = appointments.filter(
        item => item.status === "Available"
    );

    const completedAppointments = appointments.filter(
        item => item.status === "Completed"
    );

    const stats = [
        {
            title: "Today's Appointments",
            value: todayAppointments.length,
            icon: CalendarDays
        },
        {
            title: "Upcoming Appointments",
            value: upcomingAppointments.length,
            icon: Clock
        },
        {
            title: "Available Slots",
            value: availableSlots.length,
            icon: Users
        },
        {
            title: "Completed Appointments",
            value: completedAppointments.length,
            icon: CheckCircle
        }
    ];

    return (
        <div className="dashboard-layout">

            <Sidebar />

            <main className="dashboard-main">

                <div className="dashboard-header">
                    <div>
                        <h1>Provider Dashboard</h1>
                        <p>Manage your appointments and availability</p>
                    </div>

                    <button
                        className="refresh-button"
                        onClick={fetchAppointments}
                    >
                        <RefreshCw size={17} />
                        Refresh
                    </button>
                </div>

                {error && (
                    <div className="provider-error">
                        {error}
                    </div>
                )}

                <div className="provider-stats-grid">
                    {stats.map((stat, index) => {
                        const Icon = stat.icon;

                        return (
                            <div className="provider-stat-card" key={index}>
                                <div className="provider-stat-icon">
                                    <Icon size={23} />
                                </div>

                                <div>
                                    <h3>{loading ? "..." : stat.value}</h3>
                                    <p>{stat.title}</p>
                                </div>
                            </div>
                        );
                    })}
                </div>

                <section className="provider-section">

                    <div className="provider-section-header">
                        <h2>Recent Appointments</h2>

                        <Link to="/provider/appointments">
                            View All
                        </Link>
                    </div>

                    {loading ? (
                        <p>Loading appointments...</p>
                    ) : appointments.length === 0 ? (
                        <p>No appointments found.</p>
                    ) : (
                        <div className="provider-table-wrapper">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Patient</th>
                                        <th>Date</th>
                                        <th>Time</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {[...appointments]
                                        .sort(
                                            (a, b) =>
                                                new Date(a.startTime) -
                                                new Date(b.startTime)
                                        )
                                        .slice(0, 6)
                                        .map(item => (
                                            <tr key={item._id}>
                                                <td>
                                                    {item.patientName || "Available Slot"}
                                                </td>

                                                <td>
                                                    {new Date(
                                                        item.startTime
                                                    ).toLocaleDateString()}
                                                </td>

                                                <td>
                                                    {new Date(
                                                        item.startTime
                                                    ).toLocaleTimeString([], {
                                                        hour: "2-digit",
                                                        minute: "2-digit"
                                                    })}
                                                </td>

                                                <td>
                                                    <span className={`provider-status ${item.status?.toLowerCase().replace(/\s+/g, "-")}`}>
                                                        {item.status}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                </section>

                <div className="provider-quick-links">
                    <Link to="/provider/slots">
                        <Clock />
                        <div>
                            <h3>Manage Availability</h3>
                            <p>Create and manage appointment slots</p>
                        </div>
                    </Link>

                    <Link to="/provider/visit-notes">
                        <FileText />
                        <div>
                            <h3>Visit Notes</h3>
                            <p>Create and update completed visit notes</p>
                        </div>
                    </Link>
                </div>

            </main>
        </div>
    );
};

export default ProviderDashboard;