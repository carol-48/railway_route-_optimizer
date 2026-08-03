class PriorityQueue {
    constructor() {
        this.values = [];
    }

    enqueue(val, priority) {
        this.values.push({ val, priority });
        this.sort();
    }

    dequeue() {
        return this.values.shift();
    }

    sort() {
        this.values.sort((a, b) => a.priority - b.priority);
    }

    isEmpty() {
        return this.values.length === 0;
    }
}

// Optimization parameters: 'time', 'fare', 'balanced'
// Balanced weight: 0.6 * (time/maxTime) + 0.4 * (fare/maxFare) -> Simplified to 1*duration + 2*fare for local weights

export const findOptimalRoute = async (db, sourceId, destId, dateStr, optimizeBy = 'time') => {
    // Fetch all trains running on the specific date with seats > 0
    const [trains] = await db.query(
        `SELECT t.id, t.train_number, t.train_name, t.source_station_id, t.destination_station_id, 
            t.departure_time, t.arrival_time, t.duration, t.fare, ts.id as schedule_id, ts.available_seats
     FROM trains t
     JOIN train_schedule ts ON t.id = ts.train_id
     WHERE ts.running_date = ? AND ts.available_seats > 0`,
        [dateStr]
    );

    const adjacencyList = {};

    // Build graph
    trains.forEach((t) => {
        if (!adjacencyList[t.source_station_id]) adjacencyList[t.source_station_id] = [];
        if (!adjacencyList[t.destination_station_id]) adjacencyList[t.destination_station_id] = [];

        let weight = 0;
        if (optimizeBy === 'time') {
            weight = t.duration;
        } else if (optimizeBy === 'fare') {
            weight = parseFloat(t.fare);
        } else {
            // balanced
            weight = t.duration + (parseFloat(t.fare) * 0.5);
        }

        adjacencyList[t.source_station_id].push({
            node: t.destination_station_id,
            weight: weight,
            trainDetails: t
        });
    });

    const distances = {};
    const previous = {};
    const previousTrain = {};
    const pq = new PriorityQueue();

    // Initialize
    Object.keys(adjacencyList).forEach((vertex) => {
        const vId = parseInt(vertex);
        if (vId === sourceId) {
            distances[vId] = 0;
            pq.enqueue(vId, 0);
        } else {
            distances[vId] = Infinity;
            pq.enqueue(vId, Infinity);
        }
        previous[vId] = null;
        previousTrain[vId] = null;
    });

    // Dijkstra
    while (!pq.isEmpty()) {
        let smallest = pq.dequeue().val;

        if (smallest === destId) {
            // Path found
            const path = [];
            const trainsUsed = [];
            let totalDuration = 0;
            let totalFare = 0;

            let current = smallest;
            while (previous[current]) {
                path.push(current);
                trainsUsed.push(previousTrain[current]);
                totalDuration += previousTrain[current].duration;
                totalFare += parseFloat(previousTrain[current].fare);
                current = previous[current];
            }
            path.push(sourceId);

            return {
                path: path.reverse(),
                trains: trainsUsed.reverse(),
                totalDuration,
                totalFare,
                error: null
            };
        }

        if (smallest || distances[smallest] !== Infinity) {
            if (adjacencyList[smallest]) {
                for (let i = 0; i < adjacencyList[smallest].length; i++) {
                    let neighborNode = adjacencyList[smallest][i];
                    let potential = distances[smallest] + neighborNode.weight;

                    let nextNode = neighborNode.node;
                    if (potential < distances[nextNode]) {
                        distances[nextNode] = potential;
                        previous[nextNode] = smallest;
                        previousTrain[nextNode] = neighborNode.trainDetails;
                        pq.enqueue(nextNode, potential);
                    }
                }
            }
        }
    }

    return { error: 'No route found connecting the stations on the given date.' };
};
