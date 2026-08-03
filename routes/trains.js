import express from 'express';
import db from '../db.js';
import { findOptimalRoute } from '../services/dijkstra.js';

const router = express.Router();

// Search trains based on source, destination, and date
router.get('/search', async (req, res) => {
    try {
        const { source, dest, date, sort } = req.query;

        if (!source || !dest || !date) {
            return res.status(400).json({ message: 'Source, destination, and date are required.' });
        }

        // Direct trains query
        let query = `
      SELECT t.id, t.train_number, t.train_name, 
             s1.name as source_station, s2.name as destination_station,
             t.departure_time, t.arrival_time, t.duration, t.fare,
             ts.id as schedule_id, ts.available_seats
      FROM trains t
      JOIN stations s1 ON t.source_station_id = s1.id
      JOIN stations s2 ON t.destination_station_id = s2.id
      JOIN train_schedule ts ON t.id = ts.train_id
      WHERE s1.id = ? AND s2.id = ? AND ts.running_date = ? AND ts.available_seats > 0
    `;

        const queryParams = [source, dest, date];

        const [trains] = await db.query(query, queryParams);

        // Apply sorting
        if (sort === 'departure_time') {
            trains.sort((a, b) => a.departure_time.localeCompare(b.departure_time));
        } else if (sort === 'duration') {
            trains.sort((a, b) => a.duration - b.duration);
        } else if (sort === 'fare') {
            trains.sort((a, b) => a.fare - b.fare);
        }

        res.json({ trains });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// Multi-hop optimal route search
router.get('/optimize', async (req, res) => {
    try {
        const { source, dest, date, optimizeBy } = req.query;

        if (!source || !dest || !date) {
            return res.status(400).json({ message: 'Source, destination, and date are required.' });
        }

        const sId = parseInt(source);
        const dId = parseInt(dest);

        const result = await findOptimalRoute(db, sId, dId, date, optimizeBy || 'time');

        if (result.error) {
            return res.status(404).json({ message: result.error });
        }

        res.json(result);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// Get all stations for dropdowns
router.get('/stations', async (req, res) => {
    try {
        const [stations] = await db.query('SELECT id, name, code FROM stations');
        res.json(stations);
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
});

export default router;
