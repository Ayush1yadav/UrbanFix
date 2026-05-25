// server.js
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 5050;
const DATA_FILE = path.join(__dirname, 'data.json');

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static(__dirname)); // This line serves the HTML/CSS/JS frontend files

// Initial data schema matching local storage setup
const initData = {
    users: [
        { id: 'u1', name: 'Ayush Client', email: 'user@test.com', password: 'password', role: 'user' },
        { id: 'p1', name: 'John Plumber', email: 'john@test.com', password: 'password', role: 'provider' },
        { id: 'p2', name: 'Sarah Spark', email: 'sarah@test.com', password: 'password', role: 'provider' },
        { id: 'p3', name: 'Mike Clean', email: 'mike@test.com', password: 'password', role: 'provider' }
    ],
    providers: [
        { id: 'prov1', userId: 'p1', category: 'plumber', costPerHour: 450, rating: 4.8, completedJobs: 124, description: 'Expert plumber with 15 years of experience. Fully licensed.', services: ['Pipe Leak Repair', 'Water Heater Installation', 'Drain Unclogging'] },
        { id: 'prov2', userId: 'p2', category: 'electrician', costPerHour: 550, rating: 4.9, completedJobs: 89, description: 'Master electrician for residential and commercial spaces.', services: ['Wiring setup', 'Panel Upgrade', 'Fixture Installation'] },
        { id: 'prov3', userId: 'p3', category: 'cleaning', costPerHour: 300, rating: 4.5, completedJobs: 210, description: 'Detail-oriented cleaning services.', services: ['Deep House Cleaning', 'Move-in/Move-out Cleaning', 'Office Cleaning'] }
    ],
    bookings: [],
    reviews: [
        { id: 'r1', providerId: 'prov1', userId: 'u1', userName: 'Ayush', rating: 5, text: 'Fantastic work. Fixed my sink quickly!', date: '2023-10-01' }
    ]
};

// Ensure data exists
if (!fs.existsSync(DATA_FILE)) {
    console.log("Creating new data.json file from initial data.");
    fs.writeFileSync(DATA_FILE, JSON.stringify(initData, null, 2));
}

function getData() {
    try {
        const raw = fs.readFileSync(DATA_FILE);
        return JSON.parse(raw);
    } catch (e) {
        return { users: [], providers: [], bookings: [], reviews: [] };
    }
}

function saveData(data) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// Routes
// Admin direct page access
app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Get whole DB (for init)
app.get('/api/data', (req, res) => {
    res.json(getData());
});

// Replace whole DB or partial keys
app.post('/api/data', (req, res) => {
    const currentData = getData();
    const newData = req.body;
    
    for (const key of ['users', 'providers', 'bookings', 'reviews']) {
        if (newData[key]) {
            currentData[key] = newData[key];
        }
    }
    
    saveData(currentData);
    res.json({ success: true });
});

// Update a specific key
app.post('/api/data/:key', (req, res) => {
    const currentData = getData();
    const key = req.params.key;
    if (currentData[key] !== undefined) {
        currentData[key] = req.body;
        saveData(currentData);
        res.json({ success: true });
    } else {
        res.status(400).json({ error: 'Invalid key' });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
