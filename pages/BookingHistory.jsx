import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { Calendar, Clock, MapPin, Ticket } from 'lucide-react';

const BookingHistory = () => {
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        fetchBookings();
    }, []);

    const fetchBookings = async () => {
        try {
            const res = await api.get('/bookings/history');
            setBookings(res.data.bookings);
        } catch (err) {
            setError('Failed to fetch booking history');
        } finally {
            setLoading(false);
        }
    };

    const handleCancel = async (bookingId) => {
        if (window.confirm('Are you sure you want to cancel this booking?')) {
            try {
                await api.post('/bookings/cancel', { booking_id: bookingId });
                fetchBookings(); // refresh list
            } catch (err) {
                alert(err.response?.data?.message || 'Cancellation failed');
            }
        }
    };

    if (loading) return <div className="text-center mt-4"><h3>Loading history...</h3></div>;

    return (
        <div>
            <h2 className="mb-4 flex items-center gap-2"><Ticket /> My Completed Bookings</h2>

            {error && <div className="text-danger mb-4">{error}</div>}

            {bookings.length === 0 ? (
                <div className="card text-center py-5">
                    <Ticket size={48} className="text-muted mb-3" style={{ opacity: 0.5, margin: '0 auto' }} />
                    <h3>No bookings found</h3>
                    <p className="text-muted mt-2">You haven't booked any trips yet. Head over to the search page to find your next adventure!</p>
                </div>
            ) : (
                <div className="history-list">
                    {bookings.map((b) => (
                        <div key={b.id} className="card mb-3 flex justify-between items-center" style={{ borderLeft: b.status === 'cancelled' ? '4px solid #d32f2f' : '4px solid #2e7d32' }}>
                            <div>
                                <div className="flex items-center gap-3 mb-2">
                                    <span className="font-bold text-lg">{b.booking_reference}</span>
                                    <span className="badge" style={{
                                        padding: '2px 8px',
                                        borderRadius: '12px',
                                        fontSize: '0.8rem',
                                        background: b.status === 'cancelled' ? '#ffebee' : '#e8f5e9',
                                        color: b.status === 'cancelled' ? '#c62828' : '#2e7d32'
                                    }}>
                                        {b.status.toUpperCase()}
                                    </span>
                                </div>

                                <h4 className="text-secondary mb-2">{b.train_name} ({b.train_number})</h4>

                                <div className="flex gap-4 text-sm text-muted">
                                    <span className="flex items-center gap-1"><MapPin size={14} /> {b.source_station} → {b.destination_station}</span>
                                    <span className="flex items-center gap-1"><Calendar size={14} /> {new Date(b.running_date).toLocaleDateString()}</span>
                                    <span className="flex items-center gap-1"><Clock size={14} /> {b.departure_time.substring(0, 5)}</span>
                                </div>
                            </div>

                            <div className="text-right">
                                <div className="mb-2 font-semibold">{b.seats_booked} Passenger(s)</div>
                                {b.status !== 'cancelled' && (
                                    <button className="btn btn-outline" style={{ color: '#d32f2f', borderColor: '#d32f2f' }} onClick={() => handleCancel(b.id)}>
                                        Cancel Booking
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default BookingHistory;
