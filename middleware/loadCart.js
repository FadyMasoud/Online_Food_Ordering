const { CartItem, Product } = require('../models');

module.exports = async (req, res, next) => {
  // Only load once per session login; cart writes reset this flag via persistToDB
  if (req.session.user && !req.session.cartLoaded) {
    try {
      const rows = await CartItem.findAll({
        where: { user_id: req.session.user.id },
        include: [{ model: Product, as: 'product' }],
        order: [['created_at', 'ASC']]
      });
      req.session.cart = rows
        .filter(ci => ci.product)          // guard against deleted products
        .map(ci => ({
          product_id: ci.product_id,
          name_en:    ci.product.name_en,
          name_ar:    ci.product.name_ar,
          price:      parseFloat(ci.product.price),
          image:      ci.product.image || null,
          quantity:   ci.quantity
        }));
      req.session.cartLoaded = true;
    } catch (err) {
      console.error('loadCart error:', err.message);
    }
  }
  next();
};
