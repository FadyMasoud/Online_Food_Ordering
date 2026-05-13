const router = require('express').Router();
const ctrl   = require('../controllers/cartController');

router.get('/',         ctrl.getCart);
router.post('/add',     ctrl.addToCart);
router.post('/update',  ctrl.updateCart);
router.post('/remove',  ctrl.removeFromCart);
router.post('/clear',   ctrl.clearCart);
router.post('/sync',    ctrl.syncCart);

// Returns full current cart as JSON (used for sidebar refresh)
router.get('/data', (req, res) => {
  const cart  = req.session.cart || [];
  const sub   = cart.reduce((s, i) => s + parseFloat(i.price) * i.quantity, 0);
  const del   = cart.length ? 2.99 : 0;
  res.json({
    cart,
    subtotal:  sub.toFixed(2),
    delivery:  del.toFixed(2),
    total:     (sub + del).toFixed(2),
    cartCount: cart.reduce((s, i) => s + i.quantity, 0)
  });
});

module.exports = router;
