const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../config/db');
const { requireAdmin } = require('../middleware/auth');
const { setFlash } = require('../utils/flash');
const router = express.Router();

router.use(requireAdmin);

router.get('/dashboard', async (req, res) => {
    const [[students]] = await db.execute('SELECT COUNT(*) AS total FROM students');
    const [[projects]] = await db.execute('SELECT COUNT(*) AS total FROM projects');
    const [[pending]] = await db.execute("SELECT COUNT(*) AS total FROM projects WHERE status='Pending'");
    const [[supervisors]] = await db.execute('SELECT COUNT(*) AS total FROM supervisors');
    res.render('admin/dashboard', { students: students.total, projects: projects.total, pending: pending.total, supervisors: supervisors.total });
});

router.get('/projects', async (req, res) => {
    const [projects] = await db.execute(
        `SELECT p.*, st.first_name, st.last_name, st.reg_number,
                su.first_name AS supervisor_first, su.last_name AS supervisor_last
         FROM projects p JOIN students st ON p.reg_number=st.reg_number
         LEFT JOIN supervisors su ON p.supervisor_id=su.supervisor_id
         ORDER BY p.created_at DESC`
    );
    const [supervisors] = await db.execute('SELECT supervisor_id, first_name, last_name FROM supervisors ORDER BY last_name, first_name');
    res.render('admin/projects', { projects, supervisors });
});

router.post('/projects/:id/status', async (req, res) => {
    const allowed = ['Pending', 'Approved', 'Rejected', 'Completed'];
    const { status, approval_comment } = req.body;
    if (!allowed.includes(status)) {
        setFlash(req, 'error', 'Invalid project status.');
        return res.redirect('/admin/projects');
    }
    await db.execute('UPDATE projects SET status=?, approval_comment=? WHERE project_id=?', [status, approval_comment || null, req.params.id]);
    setFlash(req, 'success', 'Project status updated.');
    res.redirect('/admin/projects');
});

router.get('/supervisors', async (req, res) => {
    const [supervisors] = await db.execute('SELECT * FROM supervisors ORDER BY last_name, first_name');
    res.render('admin/supervisors', { supervisors });
});

router.post('/supervisors', async (req, res) => {
    try {
        const { first_name, last_name, email, phone, password } = req.body;
        if (!first_name || !last_name || !email || !password || password.length < 8) {
            setFlash(req, 'error', 'Complete all fields. Supervisor password must contain at least 8 characters.');
            return res.redirect('/admin/supervisors');
        }
        const passwordHash = await bcrypt.hash(password, 12);
        await db.execute('INSERT INTO supervisors (first_name,last_name,email,phone,password_hash) VALUES (?,?,?,?,?)', [first_name.trim(), last_name.trim(), email.trim().toLowerCase(), phone || null, passwordHash]);
        setFlash(req, 'success', 'Supervisor added.');
    } catch (err) {
        console.error('ADD SUPERVISOR:', err);
        setFlash(req, 'error', 'Could not add supervisor. Check whether the email already exists.');
    }
    res.redirect('/admin/supervisors');
});

router.post('/projects/:id/assign', async (req, res) => {
    const supervisorId = req.body.supervisor_id || null;
    await db.execute('UPDATE projects SET supervisor_id=? WHERE project_id=?', [supervisorId, req.params.id]);
    setFlash(req, 'success', 'Supervisor assignment updated.');
    res.redirect('/admin/projects');
});

router.get('/students', async (req, res) => {
    const [students] = await db.execute(
        `SELECT st.reg_number, st.first_name, st.last_name, st.email, st.phone,
                ao.option_name
         FROM students st
         LEFT JOIN student_options so ON st.reg_number=so.reg_number
         LEFT JOIN academic_options ao ON so.option_code=ao.option_code
         ORDER BY st.created_at DESC`
    );
    res.render('admin/students', { students });
});

module.exports = router;
