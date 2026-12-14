require('dotenv').config();
const express = require('express');
const session = require('express-session');
const helmet = require('helmet');
const path = require('path');
const db = require('./config/db');
const flashMiddleware = require('./middleware/flash');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
    secret: process.env.SESSION_SECRET || 'development-secret-change-me',
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax', maxAge: 1000 * 60 * 60 * 3 }
}));
app.use(flashMiddleware);

app.get('/', (req, res) => res.render('home'));
app.use('/', require('./routes/authRoutes'));
app.use('/student', require('./routes/studentRoutes'));
app.use('/admin', require('./routes/adminRoutes'));
app.use('/supervisor', require('./routes/supervisorRoutes'));

app.use((req, res) => {
    res.status(404).render('404', { requestedUrl: req.originalUrl });
});

app.use((err, req, res, next) => {
    console.error('UNHANDLED ERROR:', err);
    res.status(500).send('Server error. Check the terminal for details.');
});

(async () => {
    try {
        const connection = await db.getConnection();
        console.log('MySQL database connected successfully.');
        connection.release();
        app.listen(PORT, () => console.log(`FYP Portal running at http://localhost:${PORT}`));
    } catch (err) {
        console.error('DATABASE CONNECTION FAILED:', err.message);
        process.exit(1);
    }
})();
