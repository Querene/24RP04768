# RP Musanze College FYP Portal

A clean starter FYP Portal built with Node.js, Express, MySQL (`mysql2`), EJS and express-session. It deliberately uses direct SQL queries instead of Sequelize models to avoid model/schema mismatch problems.

## Included features
- Student registration and login
- First administrator setup and admin login
- Student dashboard
- Submit a project proposal
- My Projects list and edit pending proposals
- Search project titles and abstracts
- Admin dashboard
- Review projects and update status
- Add supervisors and assign supervisors to projects
- View registered students
- Session-based access control

## Requirements
- Node.js (LTS recommended)
- MySQL or MariaDB
- VS Code (recommended)

## Installation on Windows

1. Extract this ZIP.
2. Open the extracted `fyp_portal_from_scratch` folder in VS Code.
3. Open the VS Code terminal in that folder.
4. In phpMyAdmin, open the Import tab and import `database/schema.sql`, OR run the SQL file in MySQL Workbench.
5. Copy `.env.example` and rename the copy to `.env`.
6. Edit `.env` if your MySQL username/password differs.
7. Install packages:

   ```bash
   npm install
   ```

8. Start the server:

   ```bash
   npm run dev
   ```

9. Open `http://localhost:3000`.
10. Create the first administrator at `http://localhost:3000/admin/setup`.
11. Register a student at `http://localhost:3000/register`, then log in at `http://localhost:3000/login`.

## Important
- This project uses a NEW database named `fyp_portal`. It does not delete or modify your old `fyp` database.
- The first admin setup page automatically closes after an administrator account exists.
- Keep `.env` private and change `SESSION_SECRET` before deployment.
- The sample academic option is `IT`. More options can be inserted into `academic_options` and linked to departments.
- Project status starts as `Pending`.
- If submission fails, the browser displays the SQL error message in the flash alert and the terminal logs the full error.

## Main folders
- `config/` MySQL connection
- `database/` SQL schema
- `middleware/` authentication and flash messages
- `routes/` student, admin and authentication routes
- `views/` EJS pages
- `public/css/` stylesheet


## Supervisor accounts, project files and feedback (included in this version)

1. Install packages with `npm install` (Multer is included for secure file uploads).
2. If you already imported the earlier schema, run this SQL once in phpMyAdmin while `fyp_portal` is selected:
   import `database/update_existing_database.sql` in phpMyAdmin. Run it only once. If this is a brand-new database, import the complete updated `database/schema.sql` instead.
3. The administrator opens **Supervisors**, adds a supervisor and sets a temporary password (at least 8 characters). Give the supervisor their email and password securely.
4. Supervisor login: `http://localhost:3000/supervisor/login`.
5. The administrator assigns a supervisor to a project under **Admin → Projects**.
6. The supervisor opens an assigned project, uploads documents and sends feedback. Students open **My Projects → Supervisor & Files** to view the supervisor, download shared files, upload their own documents and read feedback.

Uploaded files are stored in the private `private_uploads` folder and served only after checking the signed-in user's project access. Maximum file size is 10 MB. Allowed formats: PDF, DOC/DOCX, PPT/PPTX, XLS/XLSX, TXT, ZIP, PNG, JPG and JPEG. Back up `private_uploads` along with the database.
