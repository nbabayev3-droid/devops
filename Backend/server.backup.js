const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
    res.send('JobFinder Backend is working!');
});

app.get('/api/jobs', (req, res) => {
    res.json([
        {
            id: 1,
            title: 'Junior DevOps Engineer',
            company: 'Tech Company',
            location: 'Baku',
            salary: '$800',
            type: 'Full-time'
	
        },
        {
            id: 2,
            title: 'Junior Backend Developer',
            company: 'IT Solutions',
            location: 'Baku',
            salary: '$1000',
            type: 'Full-time'
        }
    ]);
});

app.listen(PORT, '0.0.0.0', () => {
    console.log('JobFinder server running on port ' + PORT);
});
