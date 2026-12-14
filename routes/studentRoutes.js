const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../config/db');
const { requireStudent } = require('../middleware/auth');
const { setFlash } = require('../utils/flash');
const router = express.Router();

router.use(requireStudent);

router.get('/dashboard', async (req, res) => {
    const [counts] = await db.execute('SELECT COUNT(*) AS total FROM projects WHERE reg_number = ?', [req.session.user.regNumber]);
    const [pending] = await db.execute("SELECT COUNT(*) AS total FROM projects WHERE reg_number = ? AND status = 'Pending'", [req.session.user.regNumber]);
    res.render('student/dashboard', { total: counts[0].total, pending: pending[0].total });
});

router.get('/projects/submit', async (req, res) => {
    const [options] = await db.execute('SELECT option_code, option_name FROM academic_options ORDER BY option_name');
    res.render('student/submit-project', { options });
});

router.post('/projects/submit', async (req, res) => {
    try {
        const { project_name, project_problems, project_solutions, project_abstract, option_code } = req.body;
        if (!project_name?.trim() || !project_problems?.trim() || !project_solutions?.trim()) {
            setFlash(req, 'error', 'Project name, problems and solutions are required.');
            return res.redirect('/student/projects/submit');
        }
        let selectedOption = option_code || null;
        if (!selectedOption) {
            const [optionRows] = await db.execute('SELECT option_code FROM student_options WHERE reg_number = ?', [req.session.user.regNumber]);
            selectedOption = optionRows[0]?.option_code || null;
        }
        const [result] = await db.execute(
            `INSERT INTO projects (project_name, project_problems, project_solutions, project_abstract, option_code, reg_number, status)
             VALUES (?, ?, ?, ?, ?, ?, 'Pending')`,
            [project_name.trim(), project_problems.trim(), project_solutions.trim(), project_abstract?.trim() || null, selectedOption, req.session.user.regNumber]
        );
        console.log('Project inserted. ID:', result.insertId, 'Student:', req.session.user.regNumber);
        setFlash(req, 'success', 'Your project proposal was submitted successfully.');
        res.redirect('/student/projects/my-projects');
    } catch (err) {
        console.error('PROJECT SUBMISSION ERROR:', err);
        setFlash(req, 'error', `Project was not saved: ${err.sqlMessage || err.message}`);
        res.redirect('/student/projects/submit');
    }
});

router.get('/projects/my-projects', async (req, res) => {
    try {
        const [projects] = await db.execute(
            `SELECT p.*, s.first_name AS supervisor_first, s.last_name AS supervisor_last
             FROM projects p LEFT JOIN supervisors s ON p.supervisor_id = s.supervisor_id
             WHERE p.reg_number = ? ORDER BY p.project_id DESC`,
            [req.session.user.regNumber]
        );
        res.render('student/my-projects', { projects });
    } catch (err) {
        console.error('MY PROJECTS:', err);
        res.status(500).send('Could not load projects: ' + err.message);
    }
});

router.get('/projects/search', async (req, res) => {
    const search = (req.query.search || '').trim();
    let projects = [];
    if (search) {
        const like = `%${search}%`;
        [projects] = await db.execute(
            `SELECT p.project_id, p.project_name, p.project_abstract, p.status,
                    s.first_name, s.last_name
             FROM projects p JOIN students s ON p.reg_number = s.reg_number
             WHERE p.project_name LIKE ? OR p.project_abstract LIKE ?
             ORDER BY p.project_name`,
            [like, like]
        );
    }
    res.render('student/search', { projects, search });
});

router.get('/projects/:id/edit', async (req, res) => {
    const [rows] = await db.execute('SELECT * FROM projects WHERE project_id = ? AND reg_number = ?', [req.params.id, req.session.user.regNumber]);
    if (!rows.length) return res.status(404).send('Project not found.');
    if (rows[0].status !== 'Pending') {
        setFlash(req, 'error', 'Only pending projects can be edited.');
        return res.redirect('/student/projects/my-projects');
    }
    res.render('student/edit-project', { project: rows[0] });
});

router.post('/projects/:id/edit', async (req, res) => {
    try {
        const { project_name, project_problems, project_solutions, project_abstract } = req.body;
        if (!project_name?.trim() || !project_problems?.trim() || !project_solutions?.trim()) {
            setFlash(req, 'error', 'Complete all required fields.');
            return res.redirect(`/student/projects/${req.params.id}/edit`);
        }
        const [result] = await db.execute(
            `UPDATE projects SET project_name=?, project_problems=?, project_solutions=?, project_abstract=?
             WHERE project_id=? AND reg_number=? AND status='Pending'`,
            [project_name.trim(), project_problems.trim(), project_solutions.trim(), project_abstract?.trim() || null, req.params.id, req.session.user.regNumber]
        );
        if (!result.affectedRows) setFlash(req, 'error', 'Project not found or is no longer pending.');
        else setFlash(req, 'success', 'Project updated.');
        res.redirect('/student/projects/my-projects');
    } catch (err) {
        console.error('UPDATE PROJECT:', err);
        setFlash(req, 'error', 'Could not update project: ' + err.message);
        res.redirect('/student/projects/my-projects');
    }
});


const uploadDir = path.join(__dirname, '..', 'private_uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => cb(null, `${Date.now()}-${Math.round(Math.random()*1e9)}${path.extname(file.originalname).toLowerCase()}`)
});
const allowedExt = new Set(['.pdf','.doc','.docx','.ppt','.pptx','.xls','.xlsx','.txt','.zip','.png','.jpg','.jpeg']);
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 }, fileFilter: (req,file,cb) => {
    if (allowedExt.has(path.extname(file.originalname).toLowerCase())) return cb(null, true);
    cb(new Error('File type not allowed. Use PDF, Office documents, ZIP, TXT or images.'));
}});

router.get('/projects/:id/files', async (req, res) => {
    const [projects] = await db.execute('SELECT * FROM projects WHERE project_id=? AND reg_number=?', [req.params.id, req.session.user.regNumber]);
    if (!projects.length) return res.status(404).send('Project not found.');
    const [files] = await db.execute('SELECT * FROM project_files WHERE project_id=? ORDER BY created_at DESC', [req.params.id]);
    const [feedback] = await db.execute(`SELECT f.*, s.first_name, s.last_name FROM project_feedback f JOIN supervisors s ON s.supervisor_id=f.supervisor_id WHERE f.project_id=? ORDER BY f.created_at DESC`, [req.params.id]);
    const [[supervisor]] = await db.execute('SELECT first_name,last_name,email,phone FROM supervisors WHERE supervisor_id=?', [projects[0].supervisor_id || 0]);
    res.render('student/project-files', { project: projects[0], files, feedback, supervisor });
});

router.get('/files/:id/download', async (req, res) => {
    const [rows] = await db.execute(`SELECT pf.* FROM project_files pf JOIN projects p ON p.project_id=pf.project_id WHERE pf.file_id=? AND p.reg_number=?`, [req.params.id, req.session.user.regNumber]);
    if (!rows.length) return res.status(404).send('File not found.');
    const filePath = path.join(uploadDir, path.basename(rows[0].stored_name));
    if (!fs.existsSync(filePath)) return res.status(404).send('The file is no longer available on the server.');
    res.download(filePath, rows[0].original_name);
});

router.post('/projects/:id/files/upload', (req,res,next) => upload.single('project_file')(req,res,err => {
    if (err) { setFlash(req,'error',err.message); return res.redirect(`/student/projects/${req.params.id}/files`); }
    next();
}), async (req,res) => {
    try {
        const [[project]] = await db.execute('SELECT project_id FROM projects WHERE project_id=? AND reg_number=?', [req.params.id, req.session.user.regNumber]);
        if (!project) { if(req.file) fs.unlinkSync(req.file.path); return res.status(404).send('Project not found.'); }
        if (!req.file) { setFlash(req,'error','Choose a file to upload.'); return res.redirect(`/student/projects/${req.params.id}/files`); }
        await db.execute(`INSERT INTO project_files (project_id,uploaded_by_role,uploaded_by_id,original_name,stored_name,description,mime_type,file_size) VALUES (?, 'student', ?, ?, ?, ?, ?, ?)`, [req.params.id, req.session.user.regNumber, req.file.originalname, req.file.filename, req.body.description || null, req.file.mimetype, req.file.size]);
        setFlash(req,'success','Your document was uploaded.');
    } catch(err) { console.error('STUDENT FILE UPLOAD:',err); setFlash(req,'error','Could not upload file.'); }
    res.redirect(`/student/projects/${req.params.id}/files`);
});


module.exports = router;
