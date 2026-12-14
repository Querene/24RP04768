function requireStudent(req, res, next) {
    if (req.session.user && req.session.user.role === 'student') return next();
    req.session.flash = { type: 'error', message: 'Please log in as a student first.' };
    return res.redirect('/login');
}
function requireAdmin(req, res, next) {
    if (req.session.user && req.session.user.role === 'admin') return next();
    req.session.flash = { type: 'error', message: 'Administrator login required.' };
    return res.redirect('/admin/login');
}
function requireSupervisor(req, res, next) {
    if (req.session.user && req.session.user.role === 'supervisor') return next();
    req.session.flash = { type: 'error', message: 'Please log in as a supervisor first.' };
    return res.redirect('/supervisor/login');
}
module.exports = { requireStudent, requireAdmin, requireSupervisor };
