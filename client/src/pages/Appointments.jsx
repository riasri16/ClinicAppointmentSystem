
import { useEffect, useState } from "react";
import {
    Search,
    RefreshCw,
    CalendarDays,
    CheckCircle,
    UserCheck,
    XCircle,
    Clock,
    Users,
    Download,
    Plus,
    UserPlus
} from "lucide-react";

import API from "../services/api";
import Sidebar from "../components/Sidebar";
import "../styles/Appointments.css";

const Appointments = () => {
    const [appointments, setAppointments] = useState([]);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [selectedAppointment, setSelectedAppointment] = useState(null);
    const [cancelReason, setCancelReason] = useState("");

    const [showBooking, setShowBooking] = useState(false);
    const [availableSlots, setAvailableSlots] = useState([]);
    const [slotsLoading, setSlotsLoading] = useState(false);
    const [bookingSlot, setBookingSlot] = useState(null);

    const [patientName, setPatientName] = useState("");
    const [patientEmail, setPatientEmail] = useState("");
    const [patientPhone, setPatientPhone] = useState("");

    const [exportDate, setExportDate] = useState(() => {
        const today = new Date();
        const offset = today.getTimezoneOffset();
        return new Date(today.getTime() - offset * 60000)
            .toISOString()
            .slice(0, 10);
    });

    const fetchAppointments = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await API.get("/appointments", {
                params: { limit: 100 }
            });

            const data = response.data;
            const list = Array.isArray(data)
                ? data
                : data.appointments || [];

            setAppointments(list);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load appointments."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAppointments();
    }, []);

    const handleAction = async (appointmentId, action, body = {}) => {
        try {
            setError("");
            setSuccess("");

            await API.patch(
                `/appointments/${appointmentId}/${action}`,
                body
            );

            setSuccess("Appointment updated successfully.");
            setSelectedAppointment(null);
            setCancelReason("");

            await fetchAppointments();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to update appointment."
            );
        }
    };

    const fetchAvailableSlots = async () => {
        try {
            setSlotsLoading(true);
            setError("");

            const response = await API.get("/appointments", {
                params: {
                    status: "Available",
                    limit: 100
                }
            });

            const data = response.data;
            const list = Array.isArray(data)
                ? data
                : data.appointments || [];

            setAvailableSlots(list);
            setShowBooking(true);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load available slots."
            );
        } finally {
            setSlotsLoading(false);
        }
    };

    const handleBooking = async (event) => {
        event.preventDefault();

        if (!bookingSlot) return;

        try {
            setError("");
            setSuccess("");

            await API.post(
                `/appointments/slots/${bookingSlot._id}/book`,
                {
                    patientName,
                    patientEmail,
                    patientPhone
                }
            );

            setSuccess("Appointment booked successfully.");
            setShowBooking(false);
            setBookingSlot(null);
            setPatientName("");
            setPatientEmail("");
            setPatientPhone("");

            await fetchAppointments();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to book appointment."
            );
        }
    };

    const exportCSV = async () => {
        try {
            setError("");
            setSuccess("");

            const response = await API.get(
                "/appointments/export/csv",
                {
                    params: { date: exportDate },
                    responseType: "blob"
                }
            );

            const file = new Blob(
                [response.data],
                { type: "text/csv;charset=utf-8;" }
            );

            const url = window.URL.createObjectURL(file);
            const link = document.createElement("a");

            link.href = url;
            link.download = `appointments-${exportDate}.csv`;

            document.body.appendChild(link);
            link.click();
            link.remove();

            window.URL.revokeObjectURL(url);

            setSuccess("CSV report downloaded successfully.");
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to export appointments."
            );
        }
    };

    const filteredAppointments = appointments.filter((appointment) => {
        const searchText = search.toLowerCase();

        const matchesSearch =
            appointment.patientName?.toLowerCase().includes(searchText) ||
            appointment.patientEmail?.toLowerCase().includes(searchText);

        const matchesStatus =
            statusFilter === "All" ||
            appointment.status === statusFilter;

        return matchesSearch && matchesStatus;
    });

    const formatDate = (date) => {
        if (!date) return "N/A";
        return new Date(date).toLocaleDateString("en-IN");
    };

    const formatTime = (date) => {
        if (!date) return "N/A";

        return new Date(date).toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    const renderActions = (appointment) => {
        const id = appointment._id;

        switch (appointment.status) {
            case "Available":
                return (
                    <button
                        className="action-button confirm"
                        onClick={() => {
                            setBookingSlot(appointment);
                            setPatientName("");
                            setPatientEmail("");
                            setPatientPhone("");
                        }}
                    >
                        <UserPlus size={15} />
                        Book
                    </button>
                );

            case "Requested":
                return (
                    <>
                        <button
                            className="action-button confirm"
                            onClick={() => handleAction(id, "confirm")}
                        >
                            <CheckCircle size={15} />
                            Confirm
                        </button>

                        <button
                            className="action-button cancel"
                            onClick={() => setSelectedAppointment(appointment)}
                        >
                            <XCircle size={15} />
                            Cancel
                        </button>
                    </>
                );

            case "Confirmed":
                return (
                    <>
                        <button
                            className="action-button checkin"
                            onClick={() => handleAction(id, "check-in")}
                        >
                            <UserCheck size={15} />
                            Check In
                        </button>

                        <button
                            className="action-button cancel"
                            onClick={() => setSelectedAppointment(appointment)}
                        >
                            <XCircle size={15} />
                            Cancel
                        </button>

                        <button
                            className="action-button no-show"
                            disabled={new Date() < new Date(appointment.startTime)}
                            title={
                                new Date() < new Date(appointment.startTime)
                                    ? "Available after the appointment start time"
                                    : "Mark as No Show"
                            }
                            onClick={() => handleAction(id, "no-show")}
                        >
                            No Show
                        </button>
                    </>
                );

            case "Checked In":
                return (
                    <span className="action-note">
                        Waiting for provider
                    </span>
                );

            default:
                return (
                    <span className="action-note">
                        No actions available
                    </span>
                );
        }
    };

    return (
        <div className="dashboard-layout">
            <Sidebar />

            <main className="dashboard-main">
                <header className="appointments-header">
                    <div>
                        <h1>Appointments</h1>
                        <p>Manage patient bookings and appointment status.</p>
                    </div>

                    <div className="appointment-header-actions">
                        <button
                            className="refresh-button"
                            onClick={fetchAppointments}
                        >
                            <RefreshCw size={17} />
                            Refresh
                        </button>

                        <button
                            className="book-appointment-button"
                            onClick={fetchAvailableSlots}
                            disabled={slotsLoading}
                        >
                            <Plus size={17} />
                            {slotsLoading ? "Loading..." : "Book Appointment"}
                        </button>
                    </div>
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

                <section className="appointment-summary">
                    <div className="summary-card">
                        <CalendarDays />
                        <div>
                            <span>Total Appointments</span>
                            <h2>{appointments.length}</h2>
                        </div>
                    </div>

                    <div className="summary-card">
                        <Clock />
                        <div>
                            <span>Requested</span>
                            <h2>{appointments.filter(a => a.status === "Requested").length}</h2>
                        </div>
                    </div>

                    <div className="summary-card">
                        <CheckCircle />
                        <div>
                            <span>Confirmed</span>
                            <h2>{appointments.filter(a => a.status === "Confirmed").length}</h2>
                        </div>
                    </div>

                    <div className="summary-card">
                        <Users />
                        <div>
                            <span>Checked In</span>
                            <h2>{appointments.filter(a => a.status === "Checked In").length}</h2>
                        </div>
                    </div>
                </section>

                <section className="appointments-table-card">
                    <div className="appointment-toolbar">
                        <div className="search-box">
                            <Search size={18} />
                            <input
                                type="text"
                                placeholder="Search patient name or email..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>

                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                        >
                            <option value="All">All Statuses</option>
                            <option value="Available">Available</option>
                            <option value="Requested">Requested</option>
                            <option value="Confirmed">Confirmed</option>
                            <option value="Checked In">Checked In</option>
                            <option value="Completed">Completed</option>
                            <option value="No Show">No Show</option>
                            <option value="Cancelled">Cancelled</option>
                        </select>
                    </div>

                    <div className="csv-export-bar">
                        <label htmlFor="exportDate">Export appointments for:</label>
                        <input
                            id="exportDate"
                            type="date"
                            value={exportDate}
                            onChange={(e) => setExportDate(e.target.value)}
                        />
                        <button
                            className="export-button"
                            onClick={exportCSV}
                            disabled={!exportDate}
                        >
                            <Download size={16} />
                            Export CSV
                        </button>
                    </div>

                    {loading ? (
                        <p className="appointment-empty">Loading appointments...</p>
                    ) : filteredAppointments.length === 0 ? (
                        <p className="appointment-empty">No matching appointments found.</p>
                    ) : (
                        <div className="table-wrapper">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Patient</th>
                                        <th>Contact</th>
                                        <th>Date</th>
                                        <th>Time</th>
                                        <th>Status</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {filteredAppointments.map((appointment) => (
                                        <tr key={appointment._id}>
                                            <td>
                                                <strong>
                                                    {appointment.patientName || "Available Slot"}
                                                </strong>
                                            </td>

                                            <td>
                                                {appointment.patientEmail || appointment.patientPhone || "—"}
                                            </td>

                                            <td>{formatDate(appointment.startTime)}</td>
                                            <td>{formatTime(appointment.startTime)}</td>

                                            <td>
                                                <span className={`status-badge ${
                                                    appointment.status?.toLowerCase().replace(" ", "-")
                                                }`}>
                                                    {appointment.status}
                                                </span>
                                            </td>

                                            <td>
                                                <div className="appointment-actions">
                                                    {renderActions(appointment)}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                {selectedAppointment && (
                    <div className="modal-overlay">
                        <div className="appointment-modal">
                            <h2>Cancel Appointment</h2>
                            <p>Patient: {selectedAppointment.patientName}</p>

                            <label>Cancellation Reason</label>
                            <textarea
                                value={cancelReason}
                                onChange={(e) => setCancelReason(e.target.value)}
                                placeholder="Enter the reason for cancellation"
                                rows={4}
                            />

                            <div className="modal-actions">
                                <button
                                    className="modal-close"
                                    onClick={() => {
                                        setSelectedAppointment(null);
                                        setCancelReason("");
                                    }}
                                >
                                    Close
                                </button>

                                <button
                                    className="modal-cancel"
                                    disabled={!cancelReason.trim()}
                                    onClick={() =>
                                        handleAction(
                                            selectedAppointment._id,
                                            "cancel",
                                            { reason: cancelReason }
                                        )
                                    }
                                >
                                    Confirm Cancellation
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {bookingSlot && (
                    <div className="modal-overlay">
                        <div className="appointment-modal">
                            <h2>Book Appointment</h2>
                            <p>
                                Date: {formatDate(bookingSlot.startTime)} |
                                Time: {formatTime(bookingSlot.startTime)}
                            </p>

                            <form onSubmit={handleBooking}>
                                <label>Patient Name</label>
                                <input
                                    type="text"
                                    value={patientName}
                                    onChange={(e) => setPatientName(e.target.value)}
                                    placeholder="Enter patient name"
                                    required
                                />

                                <label>Patient Email</label>
                                <input
                                    type="email"
                                    value={patientEmail}
                                    onChange={(e) => setPatientEmail(e.target.value)}
                                    placeholder="Enter patient email"
                                    required
                                />

                                <label>Patient Phone</label>
                                <input
                                    type="tel"
                                    value={patientPhone}
                                    onChange={(e) => setPatientPhone(e.target.value)}
                                    placeholder="Enter patient phone"
                                    required
                                />

                                <div className="modal-actions">
                                    <button
                                        type="button"
                                        className="modal-close"
                                        onClick={() => setBookingSlot(null)}
                                    >
                                        Close
                                    </button>

                                    <button
                                        type="submit"
                                        className="modal-book"
                                    >
                                        Confirm Booking
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {showBooking && !bookingSlot && (
                    <div className="modal-overlay">
                        <div className="appointment-modal booking-slots-modal">
                            <h2>Available Appointment Slots</h2>

                            {availableSlots.length === 0 ? (
                                <p>No available slots found.</p>
                            ) : (
                                <div className="available-slots-list">
                                    {availableSlots.map((slot) => (
                                        <div className="available-slot" key={slot._id}>
                                            <div>
                                                <strong>{formatDate(slot.startTime)}</strong>
                                                <span>
                                                    {formatTime(slot.startTime)} - {formatTime(slot.endTime)}
                                                </span>
                                            </div>

                                            <button
                                                className="action-button confirm"
                                                onClick={() => setBookingSlot(slot)}
                                            >
                                                Select
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}

                            <div className="modal-actions">
                                <button
                                    className="modal-close"
                                    onClick={() => setShowBooking(false)}
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
};

export default Appointments;
