import { useEffect, useState } from "react";
import { RefreshCw, CheckCircle } from "lucide-react";

import API from "../services/api";
import Sidebar from "../components/Sidebar";
import "../styles/Provider.css";

const ProviderAppointments = () => {

    const [appointments, setAppointments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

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
                "Unable to fetch appointments"
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAppointments();
    }, []);

    const completeAppointment = async (id) => {
        try {
            setMessage("");
            setError("");

            await API.patch(`/appointments/${id}/complete`);

            setMessage("Appointment marked as completed.");
            fetchAppointments();

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to complete appointment"
            );
        }
    };

    return (
        <div className="dashboard-layout">

            <Sidebar />

            <main className="dashboard-main">

                <div className="dashboard-header">
                    <div>
                        <h1>My Appointments</h1>
                        <p>View and manage your scheduled appointments</p>
                    </div>

                    <button
                        className="refresh-button"
                        onClick={fetchAppointments}
                    >
                        <RefreshCw size={17} />
                        Refresh
                    </button>
                </div>

                {error && <div className="provider-error">{error}</div>}
                {message && <div className="provider-success">{message}</div>}

                <section className="provider-section">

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
                                        <th>Email</th>
                                        <th>Phone</th>
                                        <th>Date</th>
                                        <th>Time</th>
                                        <th>Status</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {appointments
                                        .filter(item => item.status !== "Available")
                                        .sort(
                                            (a, b) =>
                                                new Date(a.startTime) -
                                                new Date(b.startTime)
                                        )
                                        .map(item => (
                                            <tr key={item._id}>
                                                <td>{item.patientName}</td>
                                                <td>{item.patientEmail}</td>
                                                <td>{item.patientPhone}</td>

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

                                                <td>
                                                    {item.status === "Checked In" ? (
                                                        <button
                                                            className="provider-action-button"
                                                            onClick={() =>
                                                                completeAppointment(item._id)
                                                            }
                                                        >
                                                            <CheckCircle size={15} />
                                                            Complete
                                                        </button>
                                                    ) : item.status === "Completed" ? (
                                                        <span>Completed</span>
                                                    ) : (
                                                        <span>—</span>
                                                    )}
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

export default ProviderAppointments;