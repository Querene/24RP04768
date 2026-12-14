const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../config/db');
const { requireSupervisor } = require('../middleware/auth');
const { setFlash } = require('../utils/flash');
const router = express.Router();
const uploadDir = path.join(__dirname, '..', 'private_uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
const storage = multer.diskStorage({ destination: uploadDir, filename: (req,file,cb) => cb(null, `${Date.now()}-${Math.round(Math.random()*1e9)}${path.extname(file.originalname).toLowerCase()}`) });
const allowedExt = new Set(['.pdf','.doc','.docx','.ppt','.pptx','.xls','.xlsx','.txt','.zip','.png','.jpg','.jpeg']);
const upload = multer({ storage, limits: { fileSize: 10*1024*1024 }, fileFilter: (req,file,cb) => allowedExt.has(path.extname(file.originalname).toLowerCase()) ? cb(null,true) : cb(new Error('File type not allowed.')) });
router.use(requireSupervisor);
router.get('/dashboard', async (req,res) => {
  const [projects] = await db.execute(`SELECT p.*, st.first_name AS student_first, st.last_name AS student_last, st.reg_number FROM projects p JOIN students st ON st.reg_number=p.reg_number WHERE p.supervisor_id=? ORDER BY p.created_at DESC`, [req.session.user.id]);
  res.render('supervisor/dashboard',{projects});
});
router.get('/projects/:id', async (req,res) => {
  const [rows] = await db.execute(`SELECT p.*, st.first_name AS student_first, st.last_name AS student_last, st.reg_number FROM projects p JOIN students st ON st.reg_number=p.reg_number WHERE p.project_id=? AND p.supervisor_id=?`,[req.params.id,req.session.user.id]);
  if(!rows.length) return res.status(404).send('Project not found or not assigned to you.');
  const [files] = await db.execute('SELECT * FROM project_files WHERE project_id=? ORDER BY created_at DESC',[req.params.id]);
  const [feedback] = await db.execute('SELECT * FROM project_feedback WHERE project_id=? ORDER BY created_at DESC',[req.params.id]);
  res.render('supervisor/project',{project:rows[0],files,feedback});
});
router.post('/projects/:id/files/upload',(req,res,next)=>upload.single('project_file')(req,res,err=>{ if(err){setFlash(req,'error',err.message);return res.redirect(`/supervisor/projects/${req.params.id}`);} next(); }),async(req,res)=>{
 try {
  const [[project]] = await db.execute('SELECT project_id FROM projects WHERE project_id=? AND supervisor_id=?',[req.params.id,req.session.user.id]);
  if(!project){if(req.file)fs.unlinkSync(req.file.path);return res.status(404).send('Project not assigned to you.');}
  if(!req.file){setFlash(req,'error','Choose a file to upload.');return res.redirect(`/supervisor/projects/${req.params.id}`);}
  await db.execute(`INSERT INTO project_files (project_id,uploaded_by_role,uploaded_by_id,original_name,stored_name,description,mime_type,file_size) VALUES (?, 'supervisor', ?, ?, ?, ?, ?, ?)`,[req.params.id,String(req.session.user.id),req.file.originalname,req.file.filename,req.body.description||null,req.file.mimetype,req.file.size]);
  setFlash(req,'success','File uploaded. The student can now access it.');
 } catch(err){console.error('SUPERVISOR UPLOAD:',err);setFlash(req,'error','Could not upload file.');}
 res.redirect(`/supervisor/projects/${req.params.id}`);
});
router.post('/projects/:id/feedback',async(req,res)=>{
 try{
  const text=String(req.body.feedback_text||'').trim();
  const [[project]]=await db.execute('SELECT project_id FROM projects WHERE project_id=? AND supervisor_id=?',[req.params.id,req.session.user.id]);
  if(!project)return res.status(404).send('Project not assigned to you.');
  if(!text){setFlash(req,'error','Feedback cannot be empty.');return res.redirect(`/supervisor/projects/${req.params.id}`);}
  await db.execute('INSERT INTO project_feedback (project_id,supervisor_id,feedback_text) VALUES (?,?,?)',[req.params.id,req.session.user.id,text]);
  setFlash(req,'success','Feedback sent to the student.');
 }catch(err){console.error('FEEDBACK:',err);setFlash(req,'error','Could not save feedback.');}
 res.redirect(`/supervisor/projects/${req.params.id}`);
});
router.get('/files/:id/download',async(req,res)=>{
 const [rows]=await db.execute(`SELECT pf.* FROM project_files pf JOIN projects p ON p.project_id=pf.project_id WHERE pf.file_id=? AND p.supervisor_id=?`,[req.params.id,req.session.user.id]);
 if(!rows.length)return res.status(404).send('File not found.');
 const filePath=path.join(uploadDir,path.basename(rows[0].stored_name));
 if(!fs.existsSync(filePath))return res.status(404).send('File missing on server.');
 res.download(filePath,rows[0].original_name);
});
module.exports=router;
