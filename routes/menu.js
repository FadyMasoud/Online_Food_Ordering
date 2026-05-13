const router = require('express').Router();
const ctrl = require('../controllers/productsController');

router.get('/',     ctrl.getMenu);
router.get('/:id',  ctrl.showProduct);

module.exports = router;
