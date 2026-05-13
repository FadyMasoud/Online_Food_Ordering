const router = require('express').Router();
const ctrl = require('../controllers/adminController');
const { isAdmin } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.use(isAdmin);

router.get('/',                    ctrl.getDashboard);
router.get('/products',            ctrl.getProducts);
router.get('/products/new',        ctrl.getProductForm);
router.get('/products/:id/edit',   ctrl.getProductForm);
router.post('/products',           upload.single('image'), ctrl.saveProduct);
router.post('/products/:id',       upload.single('image'), ctrl.saveProduct);
router.delete('/products/:id',     ctrl.deleteProduct);
router.post('/products/:id/toggle', ctrl.toggleProduct);

router.get('/orders',              ctrl.getOrders);
router.get('/orders/:id',          ctrl.getOrder);
router.post('/orders/:id/status',  ctrl.updateOrderStatus);

module.exports = router;
