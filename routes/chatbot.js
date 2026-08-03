import express from 'express';
import db from '../db.js';
import { findOptimalRoute } from '../services/dijkstra.js';

const router = express.Router();

// A simple local chatbot engine (simulated AI)
// In a production app, this would use an LLM API like OpenAI or Google Gemini.
router.post('/query', async (req, res) => {
    try {
        let { message } = req.body;
        if (!message) return res.status(400).json({ answer: 'Please provide a message.' });

        message = message.toLowerCase();

        // Fetch stations to resolve names in the prompt
        const [stations] = await db.query('SELECT id, name FROM stations');

        let sourceId, destId;

        // Crude NLP: Try to extract station names from input
        // Example format: "cheapest train from station1 to station10 tomorrow"
        const words = message.replace(/[.,!?]/g, '').split(' ');

        let fromKeywordFound = false;
        let toKeywordFound = false;

        for (let word of words) {
            if (word === 'from') { fromKeywordFound = true; continue; }
            if (word === 'to') { toKeywordFound = true; continue; }

            let matchedStation = stations.find(s => s.name.toLowerCase() === word || s.name.toLowerCase().replace(' ', '') === word);
            if (matchedStation) {
                if (fromKeywordFound && !sourceId) {
                    sourceId = matchedStation.id;
                } else if (toKeywordFound && !destId) {
                    destId = matchedStation.id;
                } else if (!sourceId) {
                    sourceId = matchedStation.id;
                } else if (!destId) {
                    destId = matchedStation.id;
                }
            }
        }

        // Default to tomorrow if not specified
        const date = new Date();
        date.setDate(date.getDate() + 1);
        const dateStr = date.toISOString().split('T')[0];

        // Identify optimization type
        let optimizeBy = 'time'; // default
        if (message.includes('cheap') || message.includes('cost') || message.includes('price')) {
            optimizeBy = 'fare';
        } else if (message.includes('balanced') || message.includes('best')) {
            optimizeBy = 'balanced';
        } else if (message.includes('fast') || message.includes('quick') || message.includes('time')) {
            optimizeBy = 'time';
        }

        // Default response if we can't parse locations
        if (!sourceId || !destId) {
            return res.json({
                answer: "I couldn't quite understand the locations you wanted. Could you rephrase your query? e.g. 'Find the cheapest train from Station1 to Station8 tomorrow'"
            });
        }

        // Trigger Optimizer
        const result = await findOptimalRoute(db, sourceId, destId, dateStr, optimizeBy);

        if (result.error) {
            return res.json({ answer: "I couldn't find any connecting trains between those stations on that date." });
        }

        const sName = stations.find(s => s.id === sourceId).name;
        const dName = stations.find(s => s.id === destId).name;

        // Formatting reasoning context
        let reason = "This route is optimized for ";
        if (optimizeBy === 'time') reason += "the shortest overall travel time.";
        else if (optimizeBy === 'fare') reason += "the lowest total ticket cost.";
        else reason += "a balance of fair time and reasonable cost.";

        let trainSequenceStr = result.trains.map(t => `${t.train_name} (${t.train_number}) from ${t.departure_time} to ${t.arrival_time}`).join(' -> ');

        const finalAnswer = `
      **Best Route from ${sName} to ${dName}**
      *Reason*: ${reason}
      
      *Itinerary*: ${trainSequenceStr}
      *Total Duration*: ${result.totalDuration} minutes
      *Total Fare*: ₹${result.totalFare}
      
      Would you like me to book this for you? (You can navigate to the search page for full details).
    `;

        res.json({ answer: finalAnswer.trim() });

    } catch (err) {
        console.error(err);
        res.status(500).json({ answer: 'Sorry, I am experiencing logical difficulties today.' });
    }
});

export default router;
