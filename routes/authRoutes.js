const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../config/db');
const { setFlash } = require('../utils/flash');
const router = express.Router();

router.get('/register', (req, res) => res.render('auth/register'));
router.post('/register', async (req, res) => {
    try {
        const { reg_number, first_name, last_name, gender, email, phone, password, confirm_password, option_code } = req.body;
        if (!reg_number || !first_name || !last_name || !gender || !email || !phone || !password) {
            setFlash(req, 'error', 'Please complete all required fields.');
            return res.redirect('/register');
        }
        if (password.length < 6 || password !== confirm_password) {
            setFlash(req, 'error', 'Passwords must match and contain at least 6 characters.');
            return res.redirect('/register');
        }
        const hash = await bcrypt.hash(password, 12);
        await db.execute(
            `INSERT INTO students (reg_number, first_name, last_name, gender, email, phone, password_hash)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [reg_number.trim(), first_name.trim(), last_name.trim(), gender, email.trim().toLowerCase(), phone.trim(), hash]
        );
        if (option_code) {
            await db.execute(
                'INSERT INTO student_options (reg_number, option_code) VALUES (?, ?)',
                [reg_number.trim(), option_code]
            );
        }
        setFlash(req, 'success', 'Registration successful. You can now log in.');
        res.redirect('/login');
    } catch (err) {
        console.error('REGISTER:', err);
        setFlash(req, 'error', err.code === 'ER_DUP_ENTRY' ? 'Registration number, email or phone already exists.' : 'Registration failed. Check the information and try again.');
        res.redirect('/register');
    }
});

router.get('/login', (req, res) => res.render('auth/login'));
router.post('/login', async (req, res) => {
    try {
        const { reg_number, password } = req.body;
        const [rows] = await db.execute('SELECT * FROM students WHERE reg_number = ?', [reg_number]);
        if (!rows.length || !(await bcrypt.compare(password || '', rows[0].password_hash))) {
            setFlash(req, 'error', 'Invalid registration number or password.');
            return res.redirect('/login');
        }
        req.session.user = {
            id: rows[0].reg_number,
            regNumber: rows[0].reg_number,
            name: `${rows[0].first_name} ${rows[0].last_name}`,
            role: 'student'
        };
        res.redirect('/student/dashboard');
    } catch (err) {
        console.error('STUDENT LOGIN:', err);
        setFlash(req, 'error', 'Unable to log in. Please try again.');
        res.redirect('/login');
    }
});

router.get('/admin/login', (req, res) => res.render('auth/admin-login'));
router.post('/admin/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const [rows] = await db.execute('SELECT * FROM admins WHERE email = ?', [email]);
        if (!rows.length || !(await bcrypt.compare(password || '', rows[0].password_hash))) {
            setFlash(req, 'error', 'Invalid administrator email or password.');
            return res.redirect('/admin/login');
        }
        req.session.user = { id: rows[0].admin_id, name: rows[0].full_name, role: 'admin' };
        res.redirect('/admin/dashboard');
    } catch (err) {
        console.error('ADMIN LOGIN:', err);
        setFlash(req, 'error', 'Unable to log in.');
        res.redirect('/admin/login');
    }
});

router.get('/admin/setup', async (req, res) => {
    const [rows] = await db.execute('SELECT COUNT(*) AS total FROM admins');
    if (rows[0].total > 0) return res.status(403).send('An administrator already exists. Use the admin login page.');
    res.render('auth/admin-setup');
});
router.post('/admin/setup', async (req, res) => {
    try {
        const [rows] = await db.execute('SELECT COUNT(*) AS total FROM admins');
        if (rows[0].total > 0) return res.status(403).send('Administrator setup is closed.');
        const { full_name, email, password, confirm_password } = req.body;
        if (!full_name || !email || !password || password.length < 8 || password !== confirm_password) {
            setFlash(req, 'error', 'Enter all fields. Passwords must match and be at least 8 characters.');
            return res.redirect('/admin/setup');
        }
        const hash = await bcrypt.hash(password, 12);
        await db.execute('INSERT INTO admins (full_name, email, password_hash) VALUES (?, ?, ?)', [full_name.trim(), email.trim().toLowerCase(), hash]);
        setFlash(req, 'success', 'Administrator created. Please log in.');
        res.redirect('/admin/login');
    } catch (err) {
        console.error('ADMIN SETUP:', err);
        setFlash(req, 'error', 'Could not create administrator.');
        res.redirect('/admin/setup');
    }
});


router.get('/supervisor/login', (req, res) => res.render('auth/supervisor-login'));
router.post('/supervisor/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const [rows] = await db.execute('SELECT * FROM supervisors WHERE email = ?', [String(email || '').trim().toLowerCase()]);
        if (!rows.length || !rows[0].password_hash || !(await bcrypt.compare(password || '', rows[0].password_hash))) {
            setFlash(req, 'error', 'Invalid supervisor email or password. Contact the administrator if you do not have an account.');
            return res.redirect('/supervisor/login');
        }
        req.session.user = { id: rows[0].supervisor_id, name: `${rows[0].first_name} ${rows[0].last_name}`, role: 'supervisor' };
        res.redirect('/supervisor/dashboard');
    } catch (err) {
        console.error('SUPERVISOR LOGIN:', err);
        setFlash(req, 'error', 'Unable to log in. Please try again.');
        res.redirect('/supervisor/login');
    }
});


router.post('/logout', (req, res) => req.session.destroy(() => res.redirect('/')));
module.exports = router;
