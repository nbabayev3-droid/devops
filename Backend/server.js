const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('./database');

const app = express();
const PORT = 3000;

const JWT_SECRET = 'jobfinder_secret_key_2026_change_this';

app.use(cors());
app.use(express.json());

// TOKEN yoxlaması
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({
            message: 'Giriş tələb olunur'
        });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({
                message: 'Token etibarsızdır'
            });
        }

        req.user = user;
        next();
    });
}

// Ana səhifə
app.get('/', (req, res) => {
    res.send('JobFinder Backend is working!');
});

// QEYDIYYAT
app.post('/api/register', async (req, res) => {
    try {
        const { username, email, password } = req.body;

        if (!username || !email || !password) {
            return res.status(400).json({
                message: 'Bütün xanaları doldurun'
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                message: 'Şifrə ən azı 6 simvol olmalıdır'
            });
        }

        const cleanEmail = email.trim().toLowerCase();

        const existingUser = db.prepare(
            'SELECT id FROM users WHERE email = ?'
        ).get(cleanEmail);

        if (existingUser) {
            return res.status(409).json({
                message: 'Bu email artıq qeydiyyatdan keçib'
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const result = db.prepare(`
            INSERT INTO users (username, email, password_hash)
            VALUES (?, ?, ?)
        `).run(username.trim(), cleanEmail, hashedPassword);

        res.status(201).json({
            message: 'Qeydiyyat uğurla tamamlandı',
            userId: result.lastInsertRowid
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: 'Server xətası'
        });
    }
});

// LOGIN
app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: 'Email və şifrə daxil edin'
            });
        }

        const user = db.prepare(
            'SELECT * FROM users WHERE email = ?'
        ).get(email.trim().toLowerCase());

        if (!user) {
            return res.status(401).json({
                message: 'Email və ya şifrə yanlışdır'
            });
        }

        const passwordMatch = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: 'Email və ya şifrə yanlışdır'
            });
        }

        const token = jwt.sign(
            { userId: user.id },
            JWT_SECRET,
            { expiresIn: '1d' }
        );

        res.json({
            message: 'Giriş uğurludur',
            token: token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email
            }
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: 'Server xətası'
        });
    }
});

// DAXIL OLMUŞ İSTİFADƏÇİ
app.get('/api/me', authenticateToken, (req, res) => {
    const user = db.prepare(`
        SELECT id, username, email, created_at
        FROM users
        WHERE id = ?
    `).get(req.user.userId);

    if (!user) {
        return res.status(404).json({
            message: 'İstifadəçi tapılmadı'
        });
    }

    res.json(user);
});

// BÜTÜN VAKANSIYALAR
app.get('/api/jobs', (req, res) => {
    const jobs = db.prepare(
        'SELECT * FROM jobs'
    ).all();

    res.json(jobs);
});

// YENİ VAKANSIYA ƏLAVƏ ET
app.post('/api/jobs', authenticateToken, (req, res) => {
    const { title, company, location, salary, type } = req.body;

    if (!title || !company || !location || salary === undefined || !type) {
        return res.status(400).json({
            message: 'Bütün xanaları doldurun'
        });
    }

    const result = db.prepare(`
        INSERT INTO jobs (title, company, location, salary, type)
        VALUES (?, ?, ?, ?, ?)
    `).run(title, company, location, salary, type);

    res.status(201).json({
        message: 'Vakansiya əlavə edildi',
        id: result.lastInsertRowid
    });
});

// VAKANSIYANI SİL
app.delete('/api/jobs/:id', authenticateToken, (req, res) => {
    const result = db.prepare(
        'DELETE FROM jobs WHERE id = ?'
    ).run(req.params.id);

    if (result.changes === 0) {
        return res.status(404).json({
            message: 'Vakansiya tapılmadı'
        });
    }

    res.json({
        message: 'Vakansiya silindi'
    });
});

// VAKANSIYANI REDAKTƏ ET
app.put('/api/jobs/:id', authenticateToken, (req, res) => {
    const { title, company, location, salary, type } = req.body;

    if (!title || !company || !location || salary === undefined || !type) {
        return res.status(400).json({
            message: 'Bütün xanaları doldurun'
        });
    }

    const result = db.prepare(`
        UPDATE jobs
        SET title = ?, company = ?, location = ?, salary = ?, type = ?
        WHERE id = ?
    `).run(title, company, location, salary, type, req.params.id);

    if (result.changes === 0) {
        return res.status(404).json({
            message: 'Vakansiya tapılmadı'
        });
    }

    res.json({
        message: 'Vakansiya yeniləndi'
    });
});

// SERVERİ BAŞLAT
app.listen(PORT, '0.0.0.0', () => {
    console.log('JobFinder server running on port ' + PORT);
});
