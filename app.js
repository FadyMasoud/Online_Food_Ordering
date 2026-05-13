require('dotenv').config();
const express        = require('express');
const http           = require('http');
const { Server }     = require('socket.io');
const path           = require('path');
const cookieParser   = require('cookie-parser');
const session        = require('express-session');
const flash          = require('connect-flash');
const morgan         = require('morgan');
const methodOverride = require('method-override');
const expressLayouts = require('express-ejs-layouts');

const { sequelize }  = require('./models');
const i18nMiddleware = require('./config/i18n');
const loadCart       = require('./middleware/loadCart');

const authRoutes    = require('./routes/auth');
const homeRoutes    = require('./routes/home');
const menuRoutes    = require('./routes/menu');
const cartRoutes    = require('./routes/cart');
const ordersRoutes  = require('./routes/orders');
const paymentRoutes = require('./routes/payment');
const adminRoutes   = require('./routes/admin');

const app    = express();
const server = http.createServer(app);
const io     = new Server(server);

app.set('io', io);

// View engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(expressLayouts);
app.set('layout', 'layouts/main');
app.set('layout extractScripts', true);
app.set('layout extractStyles', true);

// Static files
app.use(express.static(path.join(__dirname, 'public')));

// Core middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(methodOverride('_method'));
app.use(morgan('dev'));

// Session (must come after cookieParser)
app.use(session({
  secret: process.env.SESSION_SECRET || 'yumdash-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 24 * 7 }
}));

app.use(flash());

// i18n (after cookieParser so language cookie is readable)
app.use(i18nMiddleware);

// Load cart from DB for logged-in users (once per session)
app.use(loadCart);

// Global view locals
app.use((req, res, next) => {
  res.locals.success     = req.flash('success');
  res.locals.error       = req.flash('error');
  res.locals.user        = req.session.user || null;
  res.locals.cart        = req.session.cart || [];
  res.locals.cartCount   = (req.session.cart || []).reduce((s, i) => s + i.quantity, 0);
  res.locals.currentLang = req.language || 'en';
  res.locals.isRtl       = (req.language || 'en') === 'ar';
  res.locals.t           = req.t || ((k) => k);
  next();
});

// Language toggle
app.get('/lang/:lng', (req, res) => {
  res.cookie('i18next', req.params.lng, { maxAge: 365 * 24 * 60 * 60 * 1000 });
  res.redirect(req.headers.referer || '/');
});

// Routes
app.use('/',        homeRoutes);
app.use('/auth',    authRoutes);
app.use('/menu',    menuRoutes);
app.use('/cart',    cartRoutes);
app.use('/orders',  ordersRoutes);
app.use('/payment', paymentRoutes);
app.use('/admin',   adminRoutes);

// 404
app.use((req, res) => {
  res.status(404).render('404', { title: '404 - Not Found', layout: 'layouts/main' });
});

// Socket.io rooms
io.on('connection', (socket) => {
  socket.on('joinOrder', (orderId) => socket.join(`order_${orderId}`));
});

// Boot
const PORT = process.env.PORT || 3000;
sequelize.sync({ alter: true }).then(() => {
  console.log('✅ Database synced');
  server.listen(PORT, () => console.log(`🚀 YumDash → http://localhost:${PORT}`));
}).catch(err => {
  console.error('❌ DB error:', err.message);
  process.exit(1);
});
