import { useEffect, useState } from "react";
import { Save, RefreshCw, FileText } from "lucide-react";

import API from "../services/api";
import Sidebar from "../components/Sidebar";
import "../styles/Provider.css";

const VisitNotes = () => {
    const [appointments, setAppointments] = useState([]);
    const [selectedAppointment, setSelectedAppointment] = useState("");

    const [notes, setNotes] = useState("");
    const [visitNoteId, setVisitNoteId] = useState(null);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    // Fetch completed appointments
    const fetchAppointments = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await API.get(
                "/appointments/provider/my-appointments"
            );

            const completed = (
                response.data.appointments || []
            ).filter(item => item.status === "Completed");

            setAppointments(completed);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load completed appointments"
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAppointments();
    }, []);

    // Fetch note when appointment is selected
    const handleAppointmentChange = async (appointmentId) => {
        setSelectedAppointment(appointmentId);
        setNotes("");
        setVisitNoteId(null);
        setError("");
        setMessage("");

        if (!appointmentId) return;

        try {
            const response = await API.get(
                `/visit-notes/appointment/${appointmentId}`
            );

            setNotes(response.data.visitNote.notes);
            setVisitNoteId(response.data.visitNote._id);

            setMessage("Existing visit note loaded.");

        } catch (err) {
            if (err.response?.status === 404) {
                setMessage("No visit note exists. You can create one.");
            } else {
                setError(
                    err.response?.data?.message ||
                    "Unable to fetch visit note"
                );
            }
        }
    };

    // Create or update visit note
    const handleSave = async (e) => {
        e.preventDefault();

        if (!selectedAppointment) {
            setError("Please select an appointment.");
            return;
        }

        if (!notes.trim()) {
            setError("Please enter visit notes.");
            return;
        }

        try {
            setSaving(true);
            setError("");
            setMessage("");

            if (visitNoteId) {
                await API.patch(
                    `/visit-notes/${visitNoteId}`,
                    { notes }
                );

                setMessage("Visit note updated successfully.");

            } else {
                const response = await API.post(
                    "/visit-notes",
                    {
                        appointmentId: selectedAppointment,
                        notes
                    }
                );

                setVisitNoteId(response.data.visitNote._id);

                setMessage("Visit note created successfully.");
            }

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to save visit note"
            );
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="dashboard-layout">

            <Sidebar />

            <main className="dashboard-main">

                <div className="dashboard-header">
                    <div>
                        <h1>Visit Notes</h1>
                        <p>Create and manage patient visit notes</p>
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

                {message && (
                    <div className="provider-success">
                        {message}
                    </div>
                )}

                <section className="provider-section">

                    <h2>
                        <FileText
                            size={20}
                            style={{
                                verticalAlign: "middle",
                                marginRight: "8px"
                            }}
                        />
                        Patient Visit Notes
                    </h2>

                    {loading ? (
                        <p>Loading completed appointments...</p>
                    ) : appointments.length === 0 ? (
                        <p>
                            No completed appointments found.
                            Visit notes can only be created after an
                            appointment is completed.
                        </p>
                    ) : (
                        <form
                            className="provider-form visit-note-form"
                            onSubmit={handleSave}
                        >

                            <label className="visit-note-select">
                                Select Completed Appointment

                                <select
                                    value={selectedAppointment}
                                    onChange={e =>
                                        handleAppointmentChange(e.target.value)
                                    }
                                    required
                                >
                                    <option value="">
                                        Select an appointment
                                    </option>

                                    {appointments.map(item => (
                                        <option
                                            key={item._id}
                                            value={item._id}
                                        >
                                            {item.patientName} — {
                                                new Date(
                                                    item.startTime
                                                ).toLocaleDateString()
                                            }
                                        </option>
                                    ))}
                                </select>
                            </label>

                            <label className="visit-note-textarea">
                                Visit Notes

                                <textarea
                                    rows="9"
                                    placeholder="Enter patient visit details, observations, treatment information, and recommendations..."
                                    value={notes}
                                    onChange={e => setNotes(e.target.value)}
                                    required
                                />
                            </label>

                            <button
                                type="submit"
                                className="provider-action-button"
                                disabled={saving || !selectedAppointment}
                            >
                                <Save size={17} />

                                {saving
                                    ? "Saving..."
                                    : visitNoteId
                                        ? "Update Visit Note"
                                        : "Save Visit Note"
                                }
                            </button>

                        </form>
                    )}

                </section>

            </main>
        </div>
    );
};

export default VisitNotes;