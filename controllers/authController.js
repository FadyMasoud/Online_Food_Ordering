const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const { User } = require('../models');
const { mergeCartOnLogin } = require('./cartController');

exports.getLogin = (req, res) => {
  res.render('auth/login', { title: 'Login', layout: 'layouts/main' });
};

exports.postLogin = async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ where: { email } });
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      req.flash('error', 'Invalid email or password');
      return res.redirect('/auth/login');
    }

    req.session.user = { id: user.id, name: user.name, email: user.email, role: user.role };

    // Merge any guest cart with the user's DB cart
    const merged = await mergeCartOnLogin(user.id, req.session.cart || []);
    req.session.cart = merged;

    req.flash('success', `Welcome back, ${user.name}!`);
    if (user.role === 'admin') return res.redirect('/admin');
    const returnTo = req.session.returnTo || '/';
    delete req.session.returnTo;
    res.redirect(returnTo);
  } catch (err) {
    console.error(err);
    req.flash('error', 'Something went wrong');
    res.redirect('/auth/login');
  }
};

exports.getRegister = (req, res) => {
  res.render('auth/register', { title: 'Register', layout: 'layouts/main', errors: [], old: {} });
};

exports.postRegister = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.render('auth/register', {
      title: 'Register', layout: 'layouts/main',
      errors: errors.array(), old: req.body
    });
  }
  const { name, email, password, phone } = req.body;
  try {
    const exists = await User.findOne({ where: { email } });
    if (exists) {
      return res.render('auth/register', {
        title: 'Register', layout: 'layouts/main',
        errors: [{ msg: 'Email already registered' }], old: req.body
      });
    }
    const password_hash = await bcrypt.hash(password, 12);
    await User.create({ name, email, password_hash, phone: phone || null });
    req.flash('success', 'Account created! Please login.');
    res.redirect('/auth/login');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Registration failed');
    res.redirect('/auth/register');
  }
};

exports.logout = (req, res) => {
  req.session.destroy(() => res.redirect('/'));
};

exports.registerValidation = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Valid email required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('confirm_password').custom((val, { req }) => {
    if (val !== req.body.password) throw new Error('Passwords do not match');
    return true;
  })
];
