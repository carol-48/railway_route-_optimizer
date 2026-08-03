import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { PlusCircle, Trash2, Edit } from 'lucide-react';

const AdminPanel = () => {
    const { user } = useAuth();
    const [stations, setStations] = useState([]);
    const [trains, setTrains] = useState([]);
    const [bookings, setBookings] = useState([]);
    const [activeTab, setActiveTab] = useState('trains');

    // Forms
    const [stationForm, setStationForm] = useState({ name: '', code: '' });
    const [trainForm, setTrainForm] = useState({ train_number: '', train_name: '', source: '', dest: '', dept: '', arr: '', duration: '', fare: '' });
    const [scheduleForm, setScheduleForm] = useState({ train_id: '', date: '', seats: 60 });

    const [message, setMessage] = useState({ text: '', type: '' });

    useEffect(() => {
        if (user && user.role === 'admin') {
            fetchData();
        }
    }, [user, activeTab]);

    const fetchData = async () => {
        try {
            if (activeTab === 'stations' || activeTab === 'trains') {
                const resStations = await api.get('/trains/stations');
                setStations(resStations.data);
            }
            if (activeTab === 'bookings') {
                const resBookings = await api.get('/admin/bookings');
                setBookings(resBookings.data.bookings);
            }
            // We would need a get trains route for full admin view, for now we will assume trains are managed implicitly by adding schedules
        } catch (err) {
            showMessage('Error fetching data', 'error');
        }
    };

    const showMessage = (text, type) => {
        setMessage({ text, type });
        setTimeout(() => setMessage({ text: '', type: '' }), 3000);
    };

    const handleAddStation = async (e) => {
        e.preventDefault();
        try {
            await api.post('/admin/stations', stationForm);
            showMessage('Station added successfully', 'success');
            setStationForm({ name: '', code: '' });
            fetchData();
        } catch (err) {
            showMessage(err.response?.data?.message || 'Error adding station', 'error');
        }
    };

    const handleAddTrain = async (e) => {
        e.preventDefault();
        try {
            await api.post('/admin/trains', trainForm);
            showMessage('Train added successfully', 'success');
            setTrainForm({ train_number: '', train_name: '', source: '', dest: '', dept: '', arr: '', duration: '', fare: '' });
        } catch (err) {
            showMessage(err.response?.data?.message || 'Error adding train', 'error');
        }
    };

    const handleAddSchedule = async (e) => {
        e.preventDefault();
        try {
            await api.post('/admin/schedules', scheduleForm);
            showMessage('Schedule added successfully', 'success');
            setScheduleForm({ train_id: '', date: '', seats: 60 });
        } catch (err) {
            showMessage(err.response?.data?.message || 'Error adding schedule', 'error');
        }
    };

    if (!user || user.role !== 'admin') {
        return <div className="card text-center text-danger mt-5"><h1>Access Denied. Admins only.</h1></div>;
    }

    return (
        <div>
            <h2 className="mb-4">Admin Dashboard</h2>

            {message.text && (
                <div className={`card mb-4 text-center ${message.type === 'error' ? 'text-danger' : ''}`}
                    style={{ background: message.type === 'error' ? '#ffebee' : '#e8f5e9', color: message.type === 'error' ? '#c62828' : '#2e7d32' }}>
                    <strong>{message.text}</strong>
                </div>
            )}

            <div className="flex gap-4 mb-4" style={{ flexWrap: 'wrap' }}>
                <button className={`btn ${activeTab === 'trains' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setActiveTab('trains')}>Manage Trains</button>
                <button className={`btn ${activeTab === 'stations' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setActiveTab('stations')}>Manage Stations</button>
                <button className={`btn ${activeTab === 'schedules' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setActiveTab('schedules')}>Add Schedules</button>
                <button className={`btn ${activeTab === 'bookings' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setActiveTab('bookings')}>All Bookings</button>
            </div>

            {activeTab === 'trains' && (
                <div className="card">
                    <h3>Add New Train</h3>
                    <form className="mt-3 flex gap-4" style={{ flexWrap: 'wrap' }} onSubmit={handleAddTrain}>
                        <div className="form-group"><label className="form-label">Train Number</label><input type="text" className="form-control" required value={trainForm.train_number} onChange={e => setTrainForm({ ...trainForm, train_number: e.target.value })} /></div>
                        <div className="form-group" style={{ flex: 2, minWidth: '200px' }}><label className="form-label">Train Name</label><input type="text" className="form-control" required value={trainForm.train_name} onChange={e => setTrainForm({ ...trainForm, train_name: e.target.value })} /></div>

                        <div className="form-group">
                            <label className="form-label">Source</label>
                            <select className="form-control" required value={trainForm.source} onChange={e => setTrainForm({ ...trainForm, source: e.target.value })}>
                                <option value="">Select Station</option>
                                {stations.map(s => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
                            </select>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Destination</label>
                            <select className="form-control" required value={trainForm.dest} onChange={e => setTrainForm({ ...trainForm, dest: e.target.value })}>
                                <option value="">Select Station</option>
                                {stations.map(s => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
                            </select>
                        </div>

                        <div className="form-group"><label className="form-label">Departure (HH:MM)</label><input type="time" className="form-control" required value={trainForm.dept} onChange={e => setTrainForm({ ...trainForm, dept: e.target.value })} /></div>
                        <div className="form-group"><label className="form-label">Arrival (HH:MM)</label><input type="time" className="form-control" required value={trainForm.arr} onChange={e => setTrainForm({ ...trainForm, arr: e.target.value })} /></div>
                        <div className="form-group"><label className="form-label">Duration (mins)</label><input type="number" className="form-control" required value={trainForm.duration} onChange={e => setTrainForm({ ...trainForm, duration: e.target.value })} /></div>
                        <div className="form-group"><label className="form-label">Fare</label><input type="number" step="0.01" className="form-control" required value={trainForm.fare} onChange={e => setTrainForm({ ...trainForm, fare: e.target.value })} /></div>

                        <div className="w-100 flex items-center justify-between" style={{ width: '100%' }}>
                            <button type="submit" className="btn btn-primary"><PlusCircle size={16} /> Add Train</button>
                        </div>
                    </form>
                </div>
            )}

            {activeTab === 'stations' && (
                <div className="card">
                    <h3>Add New Station</h3>
                    <form className="mt-3 flex gap-4" style={{ alignItems: 'flex-end' }} onSubmit={handleAddStation}>
                        <div className="form-group mb-0 flex-1">
                            <label className="form-label">Station Name</label>
                            <input type="text" className="form-control" required value={stationForm.name} onChange={e => setStationForm({ ...stationForm, name: e.target.value })} />
                        </div>
                        <div className="form-group mb-0 flex-1">
                            <label className="form-label">Station Code</label>
                            <input type="text" className="form-control" required value={stationForm.code} onChange={e => setStationForm({ ...stationForm, code: e.target.value })} />
                        </div>
                        <button type="submit" className="btn btn-primary"><PlusCircle size={16} /> Add</button>
                    </form>

                    <h3 className="mt-5 mb-3">Existing Stations</h3>
                    <div className="flex gap-2 mb-3" style={{ flexWrap: 'wrap' }}>
                        {stations.map(s => (
                            <div key={s.id} className="badge bg-light px-3 py-2 border rounded" style={{ borderColor: 'var(--border-color)' }}>
                                {s.name} <strong className="text-secondary ml-2">{s.code}</strong>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {activeTab === 'schedules' && (
                <div className="card">
                    <h3>Add Train Schedule</h3>
                    <p className="text-muted">Manually schedule a train to run on a specific date</p>
                    <form className="mt-3 flex gap-4" style={{ alignItems: 'flex-end' }} onSubmit={handleAddSchedule}>
                        <div className="form-group mb-0 flex-1">
                            <label className="form-label">Train ID</label>
                            <input type="number" className="form-control" placeholder="E.g. 1" required value={scheduleForm.train_id} onChange={e => setScheduleForm({ ...scheduleForm, train_id: e.target.value })} />
                        </div>
                        <div className="form-group mb-0 flex-1">
                            <label className="form-label">Running Date</label>
                            <input type="date" className="form-control" required value={scheduleForm.date} onChange={e => setScheduleForm({ ...scheduleForm, date: e.target.value })} />
                        </div>
                        <div className="form-group mb-0 flex-1">
                            <label className="form-label">Total Seats</label>
                            <input type="number" className="form-control" required value={scheduleForm.seats} onChange={e => setScheduleForm({ ...scheduleForm, seats: e.target.value })} />
                        </div>
                        <button type="submit" className="btn btn-primary"><PlusCircle size={16} /> Schedule</button>
                    </form>
                </div>
            )}

            {activeTab === 'bookings' && (
                <div className="card">
                    <h3>All Platform Bookings</h3>
                    <table className="mt-3 w-100" style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr style={{ borderBottom: '2px solid var(--border-color)' }}>
                                <th className="py-2">Reference</th>
                                <th className="py-2">User</th>
                                <th className="py-2">Train</th>
                                <th className="py-2">Date</th>
                                <th className="py-2">Seats</th>
                                <th className="py-2">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {bookings.map(b => (
                                <tr key={b.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                    <td className="py-3 font-semibold">{b.booking_reference}</td>
                                    <td className="py-3">{b.user_name} <span className="text-muted" style={{ fontSize: '0.8rem', display: 'block' }}>{b.user_email}</span></td>
                                    <td className="py-3">{b.train_name} ({b.train_number})</td>
                                    <td className="py-3">{new Date(b.running_date).toLocaleDateString()}</td>
                                    <td className="py-3">{b.seats_booked}</td>
                                    <td className="py-3">
                                        <span style={{ color: b.status === 'cancelled' ? '#d32f2f' : '#2e7d32', fontWeight: 'bold' }}>
                                            {b.status.toUpperCase()}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                            {bookings.length === 0 && (
                                <tr><td colSpan="6" className="text-center py-4 text-muted">No bookings found in the system.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};

export default AdminPanel;
