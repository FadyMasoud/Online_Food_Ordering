const router = require('express').Router();
const ctrl = require('../controllers/paymentController');
const { isLoggedIn } = require('../middleware/auth');

router.get('/options',             isLoggedIn, ctrl.getPaymentOptions);
router.get('/stripe',              isLoggedIn, ctrl.getStripeForm);
router.post('/stripe/confirm',     isLoggedIn, ctrl.confirmStripePayment);
router.post('/saved-card',         isLoggedIn, ctrl.paySavedCard);
router.get('/saved-cards',         isLoggedIn, ctrl.getSavedCards);

module.exports = router;
