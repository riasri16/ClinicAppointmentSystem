
import { useEffect, useState } from "react";
import {
    Bell,
    RefreshCw,
    CheckCircle,
    CalendarDays,
    Clock
} from "lucide-react";

import API from "../services/api";
import Sidebar from "../components/Sidebar";
import "../styles/Alerts.css";

const Alerts = () => {
    const [alerts, setAlerts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const fetchAlerts = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await API.get("/appointments/alerts");

            setAlerts(response.data.alerts || []);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load alerts."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAlerts();
    }, []);

    const dismissAlert = async (alertId) => {
        try {
            setError("");
            setSuccess("");

            await API.patch(
                `/appointments/alerts/${alertId}/dismiss`
            );

            setSuccess("Alert dismissed successfully.");
            await fetchAlerts();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to dismiss alert."
            );
        }
    };

    const formatDateTime = (date) => {
        if (!date) return "N/A";

        return new Date(date).toLocaleString("en-IN", {
            dateStyle: "medium",
            timeStyle: "short"
        });
    };

    return (
        <div className="dashboard-layout">
            <Sidebar />

            <main className="dashboard-main">
                <header className="alerts-header">
                    <div>
                        <h1>Appointment Alerts</h1>
                        <p>View appointment reminders and pending alerts.</p>
                    </div>

                    <button
                        className="refresh-button"
                        onClick={fetchAlerts}
                    >
                        <RefreshCw size={17} />
                        Refresh
                    </button>
                </header>

                {error && (
                    <div className="appointment-message error">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="appointment-message success">
                        {success}
                    </div>
                )}

                <section className="alerts-summary">
                    <div className="summary-card">
                        <Bell />
                        <div>
                            <span>Pending Alerts</span>
                            <h2>{alerts.length}</h2>
                        </div>
                    </div>
                </section>

                <section className="alerts-list-card">
                    <h2>Pending Reminders</h2>

                    {loading ? (
                        <p className="appointment-empty">
                            Loading alerts...
                        </p>
                    ) : alerts.length === 0 ? (
                        <div className="alerts-empty">
                            <CheckCircle size={35} />
                            <h3>No pending alerts</h3>
                            <p>You are all caught up.</p>
                        </div>
                    ) : (
                        <div className="alerts-list">
                            {alerts.map((alert) => (
                                <div className="alert-item" key={alert._id}>
                                    <div className="alert-icon">
                                        <Bell size={21} />
                                    </div>

                                    <div className="alert-content">
                                        <h3>{alert.message}</h3>

                                        {alert.appointment && (
                                            <>
                                                <p>
                                                    <CalendarDays size={15} />
                                                    {formatDateTime(
                                                        alert.appointment.startTime
                                                    )}
                                                </p>

                                                {alert.appointment.patientName && (
                                                    <p>
                                                        Patient: {alert.appointment.patientName}
                                                    </p>
                                                )}
                                            </>
                                        )}

                                        <span className="alert-reminder-time">
                                            <Clock size={14} />
                                            Reminder: {formatDateTime(alert.remindAt)}
                                        </span>
                                    </div>

                                    <button
                                        className="dismiss-alert-button"
                                        onClick={() => dismissAlert(alert._id)}
                                    >
                                        <CheckCircle size={16} />
                                        Dismiss
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </main>
        </div>
    );
};

export default Alerts;
