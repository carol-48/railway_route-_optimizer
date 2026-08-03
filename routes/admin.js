import express from 'express';
import db from '../db.js';
import { authMiddleware, adminMiddleware } from '../middleware/auth.js';

const router = express.Router();

router.use(authMiddleware);
router.use(adminMiddleware);

// Add Station
router.post('/stations', async (req, res) => {
    try {
        const { name, code } = req.body;
        const [result] = await db.query('INSERT INTO stations (name, code) VALUES (?, ?)', [name, code]);
        res.status(201).json({ message: 'Station added', id: result.insertId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error or duplicate code' });
    }
});

// Add Train
router.post('/trains', async (req, res) => {
    try {
        const { train_number, train_name, source, dest, dept, arr, duration, fare } = req.body;

        // Simplification parameter names matched to query below
        const [result] = await db.query(
            'INSERT INTO trains (train_number, train_name, source_station_id, destination_station_id, departure_time, arrival_time, duration, fare) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [train_number, train_name, source, dest, dept, arr, duration, fare]
        );
        res.status(201).json({ message: 'Train added', id: result.insertId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error or duplicate train' });
    }
});

// Add Schedule
router.post('/schedules', async (req, res) => {
    try {
        const { train_id, date, seats } = req.body;
        const [result] = await db.query(
            'INSERT INTO train_schedule (train_id, running_date, available_seats) VALUES (?, ?, ?)',
            [train_id, date, seats || 60]
        );
        res.status(201).json({ message: 'Schedule added', id: result.insertId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error. Train may already run on this date.' });
    }
});

// Update Seat Count
router.put('/schedules/:id/seats', async (req, res) => {
    try {
        const { id } = req.params;
        const { seats } = req.body;
        await db.query('UPDATE train_schedule SET available_seats = ? WHERE id = ?', [seats, id]);
        res.json({ message: 'Seats updated' });
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Delete Train
router.delete('/trains/:id', async (req, res) => {
    try {
        const { id } = req.params;
        await db.query('DELETE FROM trains WHERE id = ?', [id]);
        res.json({ message: 'Train deleted' });
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
});

// View all bookings
router.get('/bookings', async (req, res) => {
    try {
        const query = `
      SELECT b.id, b.booking_reference, b.seats_booked, b.status, 
             u.name as user_name, u.email as user_email,
             t.train_name, t.train_number, ts.running_date
      FROM bookings b
      JOIN users u ON b.user_id = u.id
      JOIN train_schedule ts ON b.schedule_id = ts.id
      JOIN trains t ON ts.train_id = t.id
      ORDER BY b.booking_time DESC
    `;
        const [bookings] = await db.query(query);
        res.json({ bookings });
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
});

export default router;
