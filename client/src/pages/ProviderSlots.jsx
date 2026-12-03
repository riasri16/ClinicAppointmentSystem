import { useEffect, useState } from "react";
import { Plus, RefreshCw, Archive, RotateCcw } from "lucide-react";

import API from "../services/api";
import Sidebar from "../components/Sidebar";
import "../styles/Provider.css";

const ProviderSlots = () => {

    const [appointments, setAppointments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const [startTime, setStartTime] = useState("");
    const [endTime, setEndTime] = useState("");

    const [bulkData, setBulkData] = useState({
        startDate: "",
        endDate: "",
        startTime: "",
        endTime: "",
        weekdays: [1, 2, 3, 4, 5]
    });

    const fetchSlots = async () => {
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
                "Unable to load slots"
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSlots();
    }, []);

    const createSlot = async (e) => {
        e.preventDefault();

        try {
            setError("");
            setMessage("");

            await API.post("/appointments/slots", {
                startTime,
                endTime
            });

            setMessage("Appointment slot created successfully.");
            setStartTime("");
            setEndTime("");

            fetchSlots();

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to create slot"
            );
        }
    };

    const createBulkSlots = async (e) => {
        e.preventDefault();

        try {
            setError("");
            setMessage("");

            await API.post(
                "/appointments/bulk-availability",
                bulkData
            );

            setMessage("Bulk availability created successfully.");

            setBulkData({
                startDate: "",
                endDate: "",
                startTime: "",
                endTime: "",
                weekdays: [1, 2, 3, 4, 5]
            });

            fetchSlots();

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to create bulk availability"
            );
        }
    };

    const toggleWeekday = (day) => {
        setBulkData(previous => ({
            ...previous,
            weekdays: previous.weekdays.includes(day)
                ? previous.weekdays.filter(item => item !== day)
                : [...previous.weekdays, day]
        }));
    };

    const updateSlot = async (id, action) => {
        try {
            setError("");
            setMessage("");

            await API.patch(
                `/appointments/slots/${id}/${action}`
            );

            setMessage(
                action === "archive"
                    ? "Slot archived successfully."
                    : "Slot restored successfully."
            );

            fetchSlots();

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to update slot"
            );
        }
    };

    const editSlot = async (slot) => {
        const newStart = window.prompt(
            "Enter new start date and time:",
            new Date(slot.startTime).toISOString().slice(0, 16)
        );

        if (!newStart) return;

        const newEnd = window.prompt(
            "Enter new end date and time:",
            new Date(slot.endTime).toISOString().slice(0, 16)
        );

        if (!newEnd) return;

        try {
            await API.patch(`/appointments/slots/${slot._id}`, {
                startTime: new Date(newStart).toISOString(),
                endTime: new Date(newEnd).toISOString()
            });

            setMessage("Slot updated successfully.");
            fetchSlots();

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to edit slot"
            );
        }
    };

    const slots = appointments.filter(
        item => item.status === "Available"
    );

    return (
        <div className="dashboard-layout">

            <Sidebar />

            <main className="dashboard-main">

                <div className="dashboard-header">
                    <div>
                        <h1>Manage Slots</h1>
                        <p>Create and manage your appointment availability</p>
                    </div>

                    <button
                        className="refresh-button"
                        onClick={fetchSlots}
                    >
                        <RefreshCw size={17} />
                        Refresh
                    </button>
                </div>

                {error && <div className="provider-error">{error}</div>}
                {message && <div className="provider-success">{message}</div>}

                <section className="provider-section">
                    <h2>Create Single Slot</h2>

                    <form className="provider-form" onSubmit={createSlot}>
                        <label>
                            Start Date and Time
                            <input
                                type="datetime-local"
                                value={startTime}
                                onChange={e => setStartTime(e.target.value)}
                                required
                            />
                        </label>

                        <label>
                            End Date and Time
                            <input
                                type="datetime-local"
                                value={endTime}
                                onChange={e => setEndTime(e.target.value)}
                                required
                            />
                        </label>

                        <button type="submit" className="provider-action-button">
                            <Plus size={17} />
                            Create Slot
                        </button>
                    </form>
                </section>

                <section className="provider-section">
                    <h2>Create Multiple Slots</h2>

                    <form className="provider-form" onSubmit={createBulkSlots}>

                        <label>
                            Start Date
                            <input
                                type="date"
                                value={bulkData.startDate}
                                onChange={e =>
                                    setBulkData({
                                        ...bulkData,
                                        startDate: e.target.value
                                    })
                                }
                                required
                            />
                        </label>

                        <label>
                            End Date
                            <input
                                type="date"
                                value={bulkData.endDate}
                                onChange={e =>
                                    setBulkData({
                                        ...bulkData,
                                        endDate: e.target.value
                                    })
                                }
                                required
                            />
                        </label>

                        <label>
                            Daily Start Time
                            <input
                                type="time"
                                value={bulkData.startTime}
                                onChange={e =>
                                    setBulkData({
                                        ...bulkData,
                                        startTime: e.target.value
                                    })
                                }
                                required
                            />
                        </label>

                        <label>
                            Daily End Time
                            <input
                                type="time"
                                value={bulkData.endTime}
                                onChange={e =>
                                    setBulkData({
                                        ...bulkData,
                                        endTime: e.target.value
                                    })
                                }
                                required
                            />
                        </label>

                        <div className="weekday-selection">
                            <p>Select working days:</p>

                            {[
                                ["Sun", 0],
                                ["Mon", 1],
                                ["Tue", 2],
                                ["Wed", 3],
                                ["Thu", 4],
                                ["Fri", 5],
                                ["Sat", 6]
                            ].map(([label, day]) => (
                                <label key={day}>
                                    <input
                                        type="checkbox"
                                        checked={bulkData.weekdays.includes(day)}
                                        onChange={() => toggleWeekday(day)}
                                    />
                                    {label}
                                </label>
                            ))}
                        </div>

                        <button type="submit" className="provider-action-button">
                            <Plus size={17} />
                            Generate Availability
                        </button>

                    </form>
                </section>

                <section className="provider-section">
                    <h2>My Available Slots ({slots.length})</h2>

                    {loading ? (
                        <p>Loading slots...</p>
                    ) : slots.length === 0 ? (
                        <p>No available slots found.</p>
                    ) : (
                        <div className="provider-table-wrapper">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Date</th>
                                        <th>Start Time</th>
                                        <th>End Time</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {slots.map(slot => (
                                        <tr key={slot._id}>
                                            <td>
                                                {new Date(
                                                    slot.startTime
                                                ).toLocaleDateString()}
                                            </td>

                                            <td>
                                                {new Date(
                                                    slot.startTime
                                                ).toLocaleTimeString([], {
                                                    hour: "2-digit",
                                                    minute: "2-digit"
                                                })}
                                            </td>

                                            <td>
                                                {new Date(
                                                    slot.endTime
                                                ).toLocaleTimeString([], {
                                                    hour: "2-digit",
                                                    minute: "2-digit"
                                                })}
                                            </td>

                                            <td className="provider-actions">
                                                <button
                                                    onClick={() => editSlot(slot)}
                                                    className="provider-action-button"
                                                >
                                                    Edit
                                                </button>

                                                <button
                                                    onClick={() =>
                                                        updateSlot(slot._id, "archive")
                                                    }
                                                    className="provider-danger-button"
                                                >
                                                    <Archive size={15} />
                                                    Archive
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                <section className="provider-section">
                    <h2>Archived Slots</h2>

                    <div className="provider-table-wrapper">
                        <table>
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Start Time</th>
                                    <th>Action</th>
                                </tr>
                            </thead>

                            <tbody>
                                {appointments
                                    .filter(item => item.isArchived)
                                    .map(slot => (
                                        <tr key={slot._id}>
                                            <td>
                                                {new Date(
                                                    slot.startTime
                                                ).toLocaleDateString()}
                                            </td>

                                            <td>
                                                {new Date(
                                                    slot.startTime
                                                ).toLocaleTimeString([], {
                                                    hour: "2-digit",
                                                    minute: "2-digit"
                                                })}
                                            </td>

                                            <td>
                                                <button
                                                    className="provider-action-button"
                                                    onClick={() =>
                                                        updateSlot(slot._id, "restore")
                                                    }
                                                >
                                                    <RotateCcw size={15} />
                                                    Restore
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                            </tbody>
                        </table>
                    </div>
                </section>

            </main>
        </div>
    );
};

export default ProviderSlots;