import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import { Search, MapPin, Calendar, Clock, ArrowRight, TrendingUp, IndianRupee, Map } from 'lucide-react';

const Dashboard = () => {
    const [stations, setStations] = useState([]);
    const [searchParams, setSearchParams] = useState({
        source: '',
        dest: '',
        date: new Date(new Date().setDate(new Date().getDate() + 1)).toISOString().split('T')[0], // Default tomorrow
        sortBy: 'departure_time'
    });

    const [trains, setTrains] = useState([]);
    const [optimalRoute, setOptimalRoute] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [bookingSuccess, setBookingSuccess] = useState('');

    // AI Optimization Mode
    const [optimizeMode, setOptimizeMode] = useState('');

    useEffect(() => {
        const fetchStations = async () => {
            try {
                const res = await api.get('/trains/stations');
                setStations(res.data);
            } catch (err) {
                console.error('Failed to fetch stations');
            }
        };
        fetchStations();
    }, []);

    const handleSearch = async (e) => {
        e.preventDefault();
        if (!searchParams.source || !searchParams.dest) {
            setError('Please select source and destination stations');
            return;
        }

        setLoading(true);
        setError('');
        setTrains([]);
        setOptimalRoute(null);
        setBookingSuccess('');

        try {
            if (optimizeMode) {
                // Multi-hop search
                const res = await api.get('/trains/optimize', {
                    params: { ...searchParams, optimizeBy: optimizeMode }
                });
                setOptimalRoute(res.data);
            } else {
                // Direct train search
                const res = await api.get('/trains/search', { params: searchParams });
                if (res.data.trains.length === 0) {
                    setError('No direct trains found on this date.');
                } else {
                    setTrains(res.data.trains);
                }
            }
        } catch (err) {
            setError(err.response?.data?.message || 'Search failed');
        } finally {
            setLoading(false);
        }
    };

    const handleBook = async (scheduleId) => {
        try {
            setBookingSuccess('');
            setError('');
            const res = await api.post('/bookings/book', { schedule_id: scheduleId, seats: 1 });
            setBookingSuccess(`Booking confirmed! Ref: ${res.data.booking_reference}`);

            // Update seat count locally to avoid refetch
            setTrains(prev => prev.map(t => t.schedule_id === scheduleId ? { ...t, available_seats: t.available_seats - 1 } : t));
        } catch (err) {
            setError(err.response?.data?.message || 'Booking failed');
        }
    };

    return (
        <div>
            <div className="search-hero">
                <h1>Where to next?</h1>
                <p>Find and book the smartest train routes with our AI optimizer.</p>

                <form className="search-form" onSubmit={handleSearch}>
                    <div className="form-group">
                        <label className="form-label flex items-center gap-2"><MapPin size={16} /> From</label>
                        <select
                            className="form-control"
                            value={searchParams.source}
                            onChange={(e) => setSearchParams({ ...searchParams, source: e.target.value })}
                        >
                            <option value="">Select Origin</option>
                            {stations.map(s => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
                        </select>
                    </div>

                    <div className="form-group">
                        <label className="form-label flex items-center gap-2"><MapPin size={16} /> To</label>
                        <select
                            className="form-control"
                            value={searchParams.dest}
                            onChange={(e) => setSearchParams({ ...searchParams, dest: e.target.value })}
                        >
                            <option value="">Select Destination</option>
                            {stations.map(s => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
                        </select>
                    </div>

                    <div className="form-group">
                        <label className="form-label flex items-center gap-2"><Calendar size={16} /> Travel Date</label>
                        <input
                            type="date"
                            className="form-control"
                            value={searchParams.date}
                            onChange={(e) => setSearchParams({ ...searchParams, date: e.target.value })}
                            min={new Date().toISOString().split('T')[0]}
                        />
                    </div>

                    <button type="submit" className="btn btn-primary" style={{ padding: '0.8rem 2rem' }}>
                        <Search size={20} /> Search
                    </button>
                </form>

                {/* Filters / Engine Mode Selection underneath the search bar */}
                <div className="mt-4 flex items-center justify-between" style={{ color: 'white', flexWrap: 'wrap' }}>
                    <div className="flex items-center gap-4">
                        <span className="font-semibold" style={{ opacity: 0.9 }}>AI Smart Router:</span>

                        <button
                            type="button"
                            className={`btn ${optimizeMode === '' ? 'btn-primary' : 'btn-outline'}`}
                            style={{ borderColor: 'rgba(255,255,255,0.3)', color: optimizeMode === '' ? 'white' : 'rgba(255,255,255,0.8)' }}
                            onClick={() => setOptimizeMode('')}
                        >
                            Direct Only
                        </button>

                        <button
                            type="button"
                            className={`btn ${optimizeMode === 'time' ? 'btn-primary' : 'btn-outline'}`}
                            style={{ borderColor: 'rgba(255,255,255,0.3)', color: optimizeMode === 'time' ? 'white' : 'rgba(255,255,255,0.8)' }}
                            onClick={() => setOptimizeMode('time')}
                        >
                            <TrendingUp size={16} /> Fastest Route
                        </button>

                        <button
                            type="button"
                            className={`btn ${optimizeMode === 'fare' ? 'btn-primary' : 'btn-outline'}`}
                            style={{ borderColor: 'rgba(255,255,255,0.3)', color: optimizeMode === 'fare' ? 'white' : 'rgba(255,255,255,0.8)' }}
                            onClick={() => setOptimizeMode('fare')}
                        >
                            <IndianRupee size={16} /> Cheapest
                        </button>

                        <button
                            type="button"
                            className={`btn ${optimizeMode === 'balanced' ? 'btn-primary' : 'btn-outline'}`}
                            style={{ borderColor: 'rgba(255,255,255,0.3)', color: optimizeMode === 'balanced' ? 'white' : 'rgba(255,255,255,0.8)' }}
                            onClick={() => setOptimizeMode('balanced')}
                        >
                            <Map size={16} /> Best Balanced
                        </button>
                    </div>

                    {optimizeMode === '' && (
                        <div className="flex items-center gap-2">
                            <span style={{ fontSize: '0.9rem', opacity: 0.8 }}>Sort by:</span>
                            <select
                                style={{ background: 'transparent', color: 'white', border: 'none', outline: 'none', borderBottom: '1px solid white', paddingBottom: '2px', cursor: 'pointer' }}
                                value={searchParams.sortBy}
                                onChange={(e) => setSearchParams({ ...searchParams, sortBy: e.target.value })}
                            >
                                <option value="departure_time" style={{ color: 'black' }}>Departure Time</option>
                                <option value="duration" style={{ color: 'black' }}>Shortest Duration</option>
                                <option value="fare" style={{ color: 'black' }}>Lowest Fare</option>
                            </select>
                        </div>
                    )}
                </div>
            </div>

            <div className="search-results">
                {loading && <div className="text-center mt-4"><h3>Searching the best routes...</h3></div>}

                {error && <div className="card text-center text-danger mb-4 font-semibold">{error}</div>}
                {bookingSuccess && <div className="card text-center mb-4 font-semibold" style={{ color: '#2e7d32', backgroundColor: '#e8f5e9' }}>{bookingSuccess}</div>}

                {/* Direct Trains Results List */}
                {!optimizeMode && trains.length > 0 && (
                    <div>
                        <h2 className="mb-3">Available Direct Trains</h2>
                        {trains.map(train => (
                            <div key={train.id} className="train-card">
                                <div style={{ flex: 1 }}>
                                    <h3 className="mb-1">{train.train_name} <span className="text-muted" style={{ fontSize: '0.9rem' }}>({train.train_number})</span></h3>
                                    <div className="train-time-info mt-3">
                                        <div className="time-block">
                                            <h3>{train.departure_time.substring(0, 5)}</h3>
                                            <p>{train.source_station}</p>
                                        </div>

                                        <div className="duration-block">
                                            <span>{Math.floor(train.duration / 60)}h {train.duration % 60}m</span>
                                        </div>

                                        <div className="time-block">
                                            <h3>{train.arrival_time.substring(0, 5)}</h3>
                                            <p>{train.destination_station}</p>
                                        </div>
                                    </div>
                                </div>

                                <div className="train-pricing">
                                    <div className="price">₹{train.fare}</div>
                                    <div className="seats mb-2">{train.available_seats} Seats Left</div>
                                    <button
                                        className="btn btn-primary"
                                        onClick={() => handleBook(train.schedule_id)}
                                        disabled={train.available_seats <= 0}
                                    >
                                        {train.available_seats > 0 ? 'Book Now' : 'Waitlist'}
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* AI Optimized Route Display */}
                {optimizeMode && optimalRoute && (
                    <div className="card mb-4" style={{ borderTop: '4px solid var(--primary-color)' }}>
                        <div className="optimized-badge">
                            ⭐ AI Optimized Path ({optimizeMode})
                        </div>
                        <h2 className="mb-4">Multi-Hop Intelligence Route</h2>

                        <div className="flex justify-between items-center mb-4 pb-4" style={{ borderBottom: '1px solid var(--border-color)' }}>
                            <div>
                                <div className="text-muted text-sm uppercase font-bold tracking-wide">Total Duration</div>
                                <div className="flex items-center gap-2 text-xl font-bold"><Clock size={20} /> {Math.floor(optimalRoute.totalDuration / 60)}h {optimalRoute.totalDuration % 60}m</div>
                            </div>
                            <div className="text-right">
                                <div className="text-muted text-sm uppercase font-bold tracking-wide">Total Connecting Fare</div>
                                <div className="text-2xl font-bold" style={{ color: 'var(--primary-color)' }}>₹{optimalRoute.totalFare}</div>
                            </div>
                        </div>

                        <div className="route-timeline pl-2" style={{ borderLeft: '2px dashed var(--border-color)', marginLeft: '1rem', paddingTop: '1rem' }}>
                            {optimalRoute.trains.map((train, idx) => (
                                <div key={idx} className="mb-4 relative" style={{ paddingLeft: '2rem' }}>
                                    <div style={{ position: 'absolute', left: '-13px', top: '0', width: '24px', height: '24px', background: 'white', border: '4px solid var(--secondary-color)', borderRadius: '50%' }}></div>

                                    <h4 style={{ color: 'var(--secondary-color)' }}>Hop {idx + 1}: {train.train_name}</h4>
                                    <div className="flex gap-4 mt-2 mb-2 text-sm font-semibold">
                                        <span className="bg-light px-2 py-1 rounded">Departs: {train.departure_time.substring(0, 5)}</span>
                                        <span className="text-muted"><ArrowRight size={16} /></span>
                                        <span className="bg-light px-2 py-1 rounded">Arrives: {train.arrival_time.substring(0, 5)}</span>
                                    </div>

                                    <div className="flex justify-between items-center bg-gray-50 p-3 rounded" style={{ background: '#f8f9fa' }}>
                                        <span className="text-muted flex items-center gap-1"><IndianRupee size={14} /> {train.fare}</span>
                                        <button className="btn btn-secondary" style={{ padding: '0.4rem 1rem', fontSize: '0.85rem' }} onClick={() => handleBook(train.schedule_id)}>
                                            Book Segment
                                        </button>
                                    </div>
                                </div>
                            ))}

                            <div className="relative" style={{ paddingLeft: '2rem' }}>
                                <div style={{ position: 'absolute', left: '-13px', top: '0', width: '24px', height: '24px', background: 'var(--primary-color)', borderRadius: '50%' }}></div>
                                <h4 style={{ color: 'var(--primary-color)' }}>Destination Reached</h4>
                            </div>
                        </div>
                    </div>
                )}

            </div>
        </div>
    );
};

export default Dashboard;
