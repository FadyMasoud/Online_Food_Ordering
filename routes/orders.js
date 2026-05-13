const router = require('express').Router();
const ctrl = require('../controllers/ordersController');
const { isLoggedIn } = require('../middleware/auth');

router.get('/',                       isLoggedIn, ctrl.getMyOrders);
router.get('/checkout',              isLoggedIn, ctrl.getCheckout);
router.post('/checkout/cash',        isLoggedIn, ctrl.placeCashOrder);
router.post('/checkout/save-data',   isLoggedIn, (req, res) => {
  req.session.checkoutData = { address: req.body.address, notes: req.body.notes };
  res.json({ success: true });
});
router.get('/:id/success',   isLoggedIn, ctrl.getSuccess);
router.get('/:id/track',     isLoggedIn, ctrl.getTracking);
router.post('/:id/cancel',   isLoggedIn, ctrl.cancelOrder);

module.exports = router;
