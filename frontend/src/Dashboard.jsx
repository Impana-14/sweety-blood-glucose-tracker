import { useCallback, useEffect, useState } from 'react';

const API_BASE_URL = 'http://localhost:5000/api';

const getToday = () => {
    const today = new Date();

    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
};

const initialForm = {
    reading_date: getToday(),
    time_slot: 'Morning',
    value: '',
};

function Dashboard({ user, onLogout }) {
    const [readings, setReadings] = useState([]);
    const [form, setForm] = useState(initialForm);
    const [editingId, setEditingId] = useState(null);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [reportType, setReportType] = useState('daily');
    const [reportDate, setReportDate] = useState(getToday());
    const [reportData, setReportData] = useState(null);
    const [reportLoading, setReportLoading] = useState(false);
    const [reportMessage, setReportMessage] = useState('');

    const token = localStorage.getItem('sweetyToken');

    const fetchReadings = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/readings`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Unable to load readings.');
            }

            setReadings(data.readings || []);
        } catch (error) {
            setMessage(error.message);
        }
    }, [token]);

    const fetchReport = async () => {
        setReportLoading(true);
        setReportMessage('');
        setReportData(null);

        try {
            const response = await fetch(
                `${API_BASE_URL}/reports/${reportType}?date=${reportDate}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Unable to load report.');
            }

            setReportData(data);
        } catch (error) {
            setReportMessage(error.message);
        } finally {
            setReportLoading(false);
        }
    };

    useEffect(() => {
        Promise.resolve().then(fetchReadings);
    }, [fetchReadings]);

    const handleInputChange = (event) => {
        const { name, value } = event.target;

        setForm((previous) => ({
            ...previous,
            [name]: value,
        }));
        setMessage('');
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setMessage('');
        setLoading(true);

        try {
            const endpoint = editingId
                ? `${API_BASE_URL}/readings/${editingId}`
                : `${API_BASE_URL}/readings`;

            const response = await fetch(endpoint, {
                method: editingId ? 'PUT' : 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    ...form,
                    value: Number(form.value),
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Unable to save reading.');
            }

            setMessage(
                editingId
                    ? 'Glucose reading updated successfully.'
                    : 'Glucose reading added successfully.'
            );

            setForm(initialForm);
            setEditingId(null);

            await fetchReadings();
        } catch (error) {
            setMessage(error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = (reading) => {
        setEditingId(reading.id);

        setForm({
            reading_date: reading.reading_date,
            time_slot: reading.time_slot,
            value: String(reading.value),
        });

        setMessage('');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleDelete = async (id) => {
        const confirmed = window.confirm(
            'Are you sure you want to delete this reading?'
        );

        if (!confirmed) return;

        try {
            const response = await fetch(`${API_BASE_URL}/readings/${id}`, {
                method: 'DELETE',
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Unable to delete reading.');
            }

            setMessage('Glucose reading deleted successfully.');
            await fetchReadings();
        } catch (error) {
            setMessage(error.message);
        }
    };

    const handleCancelEdit = () => {
        setEditingId(null);
        setForm(initialForm);
        setMessage('');
    };

    return (
        <main className="app-container">
            <header className="app-header">
                <div className="brand">
                    <span className="brand-icon">♥</span>
                    <span>Sweety</span>
                </div>

                <button className="logout-button" onClick={onLogout}>
                    Logout
                </button>
            </header>

            <section className="dashboard-content">
                <div className="welcome-section">
                    <p className="eyebrow">YOUR HEALTH COMPANION</p>
                    <h1>Welcome, {user.name || user.email}!</h1>
                    <p>Track your blood glucose and stay informed about your health.</p>
                </div>

                <section className="dashboard-card">
                    <h2>{editingId ? 'Update Reading' : 'Add Glucose Reading'}</h2>

                    <form onSubmit={handleSubmit}>
                        <div className="reading-form-grid">
                            <div className="form-group">
                                <label htmlFor="reading_date">Reading date</label>
                                <input
                                    id="reading_date"
                                    type="date"
                                    name="reading_date"
                                    value={form.reading_date}
                                    max={getToday()}
                                    onChange={handleInputChange}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label htmlFor="time_slot">Time slot</label>
                                <select
                                    id="time_slot"
                                    name="time_slot"
                                    value={form.time_slot}
                                    onChange={handleInputChange}
                                    required
                                >
                                    <option value="Morning">Morning</option>
                                    <option value="After breakfast">After breakfast</option>
                                    <option value="After lunch">After lunch</option>
                                    <option value="After dinner">After dinner</option>
                                </select>
                            </div>

                            <div className="form-group">
                                <label htmlFor="value">Glucose value (mg/dl)</label>
                                <input
                                    id="value"
                                    type="number"
                                    name="value"
                                    step="1"
                                    placeholder="Enter value"
                                    value={form.value}
                                    onChange={handleInputChange}
                                    required
                                />
                            </div>
                        </div>

                        {message && (
                            <p className="form-message" role="alert">
                                {message}
                            </p>
                        )}

                        <div className="form-actions">
                            <button
                                className="submit-button"
                                type="submit"
                                disabled={loading}
                            >
                                {loading
                                    ? 'Please wait...'
                                    : editingId
                                        ? 'Update Reading'
                                        : 'Add Reading'}
                            </button>

                            {editingId && (
                                <button
                                    className="cancel-button"
                                    type="button"
                                    onClick={handleCancelEdit}
                                >
                                    Cancel
                                </button>
                            )}
                        </div>
                    </form>
                </section>

                <section className="dashboard-card">
                    <div className="section-heading">
                        <h2>Glucose Readings</h2>
                        <span>{readings.length} total readings</span>
                    </div>

                    {readings.length === 0 ? (
                        <div className="empty-state">
                            <span className="empty-icon">♡</span>
                            <h3>No readings yet</h3>
                            <p>Add your first glucose reading to get started.</p>
                        </div>
                    ) : (
                        <div className="table-wrapper">
                            <table className="readings-table">
                                <thead>
                                    <tr>
                                        <th>Date</th>
                                        <th>Time slot</th>
                                        <th>Value (mg/dl)</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {readings.map((reading) => (
                                        <tr key={reading.id}>
                                            <td>{reading.reading_date}</td>
                                            <td>{reading.time_slot}</td>
                                            <td>
                                                <strong>{reading.value}</strong>
                                            </td>
                                            <td>
                                                <div className="table-actions">
                                                    <button
                                                        className="edit-button"
                                                        onClick={() => handleEdit(reading)}
                                                    >
                                                        Edit
                                                    </button>

                                                    <button
                                                        className="delete-button"
                                                        onClick={() => handleDelete(reading.id)}
                                                    >
                                                        Delete
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                {/* Glucose Reports */}
                <section className="dashboard-card">
                    <h2>Glucose Reports</h2>

                    <div className="report-controls">
                        <div className="form-group">
                            <label htmlFor="reportType">Report type</label>
                            <select
                                id="reportType"
                                value={reportType}
                                onChange={(event) => {
                                    setReportType(event.target.value);
                                    setReportData(null);
                                    setReportMessage('');
                                }}
                            >
                                <option value="daily">Daily Report</option>
                                <option value="month-to-date">Month-to-Date Report</option>
                                <option value="previous-month">Previous-Month Report</option>
                            </select>
                        </div>

                        <div className="form-group">
                            <label htmlFor="reportDate">Select date</label>
                            <input
                                id="reportDate"
                                type="date"
                                value={reportDate}
                                max={getToday()}
                                onChange={(event) => {
                                    setReportDate(event.target.value);
                                    setReportData(null);
                                    setReportMessage('');
                                }}
                                required
                            />
                        </div>

                        <button
                            type="button"
                            className="submit-button report-button"
                            onClick={fetchReport}
                            disabled={reportLoading || !reportDate}
                        >
                            {reportLoading ? 'Loading...' : 'Generate Report'}
                        </button>
                    </div>

                    {reportMessage && (
                        <p className="form-message" role="alert">
                            {reportMessage}
                        </p>
                    )}

                    {reportData && (
                        <div className="report-results">
                            <p className="report-period">
                                Report period: {reportData.startDate || reportData.date}
                                {reportData.endDate && ` to ${reportData.endDate}`}
                            </p>

                            {reportData.summary ? (
                                <>
                                    <div className="report-summary">
                                        <div className="summary-item">
                                            <span>Highest</span>
                                            <strong>{reportData.summary.highest}</strong>
                                            <small>mg/dl</small>
                                        </div>

                                        <div className="summary-item">
                                            <span>Lowest</span>
                                            <strong>{reportData.summary.lowest}</strong>
                                            <small>mg/dl</small>
                                        </div>

                                        <div className="summary-item">
                                            <span>Average</span>
                                            <strong>{reportData.summary.average}</strong>
                                            <small>mg/dl</small>
                                        </div>

                                        <div className="summary-item">
                                            <span>Total readings</span>
                                            <strong>{reportData.summary.totalReadings}</strong>
                                            <small>readings</small>
                                        </div>
                                    </div>

                                    <div className="table-wrapper">
                                        <table className="readings-table">
                                            <thead>
                                                <tr>
                                                    <th>Date</th>
                                                    <th>Time slot</th>
                                                    <th>Value (mg/dl)</th>
                                                </tr>
                                            </thead>

                                            <tbody>
                                                {reportData.readings.map((reading) => (
                                                    <tr key={reading.id}>
                                                        <td>{reading.reading_date}</td>
                                                        <td>{reading.time_slot}</td>
                                                        <td><strong>{reading.value}</strong></td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </>
                            ) : (
                                <div className="empty-state">
                                    <span className="empty-icon">♡</span>
                                    <h3>No readings found</h3>
                                    <p>
                                        {reportData.message ||
                                            'No glucose readings are available for this period.'}
                                    </p>
                                </div>
                            )}
                        </div>
                    )}
                </section>

            </section>
        </main>
    );
}

export default Dashboard;
