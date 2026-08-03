import express from 'express';
import db from '../db.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

function generateBookingRef() {
    return 'BKG' + Math.random().toString(36).substring(2, 9).toUpperCase();
}

// Book a train
router.post('/book', authMiddleware, async (req, res) => {
    const { schedule_id, seats } = req.body;
    const numSeats = parseInt(seats) || 1;

    if (!schedule_id) return res.status(400).json({ message: 'Schedule ID is required' });

    let connection;
    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        // Check availability with lock
        const [scheduleRows] = await connection.query(
            'SELECT available_seats FROM train_schedule WHERE id = ? FOR UPDATE',
            [schedule_id]
        );

        if (scheduleRows.length === 0) {
            await connection.rollback();
            return res.status(404).json({ message: 'Schedule not found' });
        }

        const availableSeats = scheduleRows[0].available_seats;

        if (availableSeats < numSeats) {
            await connection.rollback();
            return res.status(400).json({ message: 'Not enough seats available' });
        }

        const bookingRef = generateBookingRef();

        // Decrease the seats
        await connection.query(
            'UPDATE train_schedule SET available_seats = available_seats - ? WHERE id = ?',
            [numSeats, schedule_id]
        );

        // Create booking record
        await connection.query(
            'INSERT INTO bookings (user_id, schedule_id, booking_reference, seats_booked, status) VALUES (?, ?, ?, ?, ?)',
            [req.user.id, schedule_id, bookingRef, numSeats, 'confirmed']
        );

        await connection.commit();

        res.json({ message: 'Booking successful', booking_reference: bookingRef });
    } catch (err) {
        if (connection) await connection.rollback();
        console.error(err);
        res.status(500).json({ message: 'Server error during booking' });
    } finally {
        if (connection) connection.release();
    }
});

// View booking history
router.get('/history', authMiddleware, async (req, res) => {
    try {
        const query = `
      SELECT b.id, b.booking_reference, b.seats_booked, b.status, b.booking_time,
             t.train_name, t.train_number, s1.name as source_station, s2.name as destination_station,
             t.departure_time, t.arrival_time, ts.running_date
      FROM bookings b
      JOIN train_schedule ts ON b.schedule_id = ts.id
      JOIN trains t ON ts.train_id = t.id
      JOIN stations s1 ON t.source_station_id = s1.id
      JOIN stations s2 ON t.destination_station_id = s2.id
      WHERE b.user_id = ?
      ORDER BY b.booking_time DESC
    `;

        const [bookings] = await db.query(query, [req.user.id]);
        res.json({ bookings });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// Cancel a booking
router.post('/cancel', authMiddleware, async (req, res) => {
    const { booking_id } = req.body;

    if (!booking_id) return res.status(400).json({ message: 'Booking ID required' });

    let connection;
    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        const [booking] = await connection.query(
            'SELECT * FROM bookings WHERE id = ? AND user_id = ? FOR UPDATE',
            [booking_id, req.user.id]
        );

        if (booking.length === 0) {
            await connection.rollback();
            return res.status(404).json({ message: 'Booking not found' });
        }

        if (booking[0].status === 'cancelled') {
            await connection.rollback();
            return res.status(400).json({ message: 'Booking already cancelled' });
        }

        // Cancel booking
        await connection.query(
            'UPDATE bookings SET status = ? WHERE id = ?',
            ['cancelled', booking_id]
        );

        // Return seats
        await connection.query(
            'UPDATE train_schedule SET available_seats = available_seats + ? WHERE id = ?',
            [booking[0].seats_booked, booking[0].schedule_id]
        );

        await connection.commit();
        res.json({ message: 'Booking cancelled successfully' });
    } catch (err) {
        if (connection) await connection.rollback();
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    } finally {
        if (connection) connection.release();
    }
});

export default router;
