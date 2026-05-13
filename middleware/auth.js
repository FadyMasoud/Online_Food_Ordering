exports.isLoggedIn = (req, res, next) => {
  if (req.session.user) return next();
  req.flash('error', 'Please login to continue');
  req.session.returnTo = req.originalUrl;
  res.redirect('/auth/login');
};

exports.isAdmin = (req, res, next) => {
  if (req.session.user && req.session.user.role === 'admin') return next();
  req.flash('error', 'Admin access required');
  res.redirect('/');
};

exports.isGuest = (req, res, next) => {
  if (!req.session.user) return next();
  res.redirect('/');
};
