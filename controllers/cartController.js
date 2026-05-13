const { Product, CartItem } = require('../models');

// ─── helpers ──────────────────────────────────────────────────────────────────

/** Build a plain cart-item object from a DB CartItem + its product */
function dbItemToSession(ci) {
  return {
    product_id: ci.product_id,
    name_en:    ci.product.name_en,
    name_ar:    ci.product.name_ar,
    price:      parseFloat(ci.product.price),
    image:      ci.product.image || null,
    quantity:   ci.quantity
  };
}

/** Load cart from DB into session (for logged-in users) */
async function syncFromDB(req) {
  if (!req.session.user) return;
  const rows = await CartItem.findAll({
    where: { user_id: req.session.user.id },
    include: [{ model: Product, as: 'product' }]
  });
  req.session.cart = rows.map(dbItemToSession);
}

/** Persist session cart to DB (for logged-in users) — full replace */
async function persistToDB(req) {
  if (!req.session.user) return;
  const userId = req.session.user.id;
  await CartItem.destroy({ where: { user_id: userId } });
  const cart = req.session.cart || [];
  for (const item of cart) {
    await CartItem.create({ user_id: userId, product_id: item.product_id, quantity: item.quantity });
  }
  // Allow next browser/session to re-load fresh from DB
  req.session.cartLoaded = true;
}

/** Recalculate totals for JSON responses */
function totals(cart) {
  const subtotal = cart.reduce((s, i) => s + parseFloat(i.price) * i.quantity, 0);
  const delivery = cart.length ? 2.99 : 0;
  return {
    subtotal:  subtotal.toFixed(2),
    delivery:  delivery.toFixed(2),
    total:     (subtotal + delivery).toFixed(2),
    cartCount: cart.reduce((s, i) => s + i.quantity, 0)
  };
}

// ─── controllers ──────────────────────────────────────────────────────────────

exports.getCart = async (req, res) => {
  if (req.session.user) await syncFromDB(req);
  const cart = req.session.cart || [];
  const t    = totals(cart);
  res.render('cart/index', {
    title: 'Cart', layout: 'layouts/main',
    cart, subtotal: t.subtotal, delivery: t.delivery, total: t.total
  });
};

exports.addToCart = async (req, res) => {
  const { product_id, quantity = 1 } = req.body;
  try {
    const product = await Product.findByPk(product_id);
    if (!product || !product.is_active)
      return res.status(404).json({ success: false, message: 'Product not found' });

    if (!req.session.cart) req.session.cart = [];

    const existing = req.session.cart.find(i => i.product_id === parseInt(product_id));
    if (existing) {
      existing.quantity += parseInt(quantity);
    } else {
      req.session.cart.push({
        product_id: product.id,
        name_en:    product.name_en,
        name_ar:    product.name_ar,
        price:      parseFloat(product.price),
        image:      product.image || null,
        quantity:   parseInt(quantity)
      });
    }

    await persistToDB(req);

    const t = totals(req.session.cart);
    res.json({
      success:   true,
      cartCount: t.cartCount,
      subtotal:  t.subtotal,
      delivery:  t.delivery,
      total:     t.total,
      cart:      req.session.cart,           // full cart for sidebar re-render
      item: {
        product_id: product.id,
        name_en:    product.name_en,
        name_ar:    product.name_ar,
        price:      parseFloat(product.price).toFixed(2),
        image:      product.image || null,
        quantity:   existing ? existing.quantity : parseInt(quantity)
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Error adding to cart' });
  }
};

exports.updateCart = async (req, res) => {
  const { product_id, quantity } = req.body;
  if (!req.session.cart) return res.json({ success: false });

  const item = req.session.cart.find(i => i.product_id === parseInt(product_id));
  if (item) {
    if (parseInt(quantity) <= 0) {
      req.session.cart = req.session.cart.filter(i => i.product_id !== parseInt(product_id));
    } else {
      item.quantity = parseInt(quantity);
    }
  }

  await persistToDB(req);

  const t = totals(req.session.cart);
  res.json({ success: true, ...t, cart: req.session.cart });
};

exports.removeFromCart = async (req, res) => {
  const { product_id } = req.body;
  if (req.session.cart)
    req.session.cart = req.session.cart.filter(i => i.product_id !== parseInt(product_id));

  await persistToDB(req);

  const t = totals(req.session.cart || []);
  res.json({ success: true, ...t, cart: req.session.cart || [] });
};

exports.clearCart = async (req, res) => {
  req.session.cart = [];
  if (req.session.user)
    await CartItem.destroy({ where: { user_id: req.session.user.id } });
  res.json({ success: true, cartCount: 0, subtotal: '0.00', delivery: '0.00', total: '0.00', cart: [] });
};

exports.syncCart = async (req, res) => {
  const { items } = req.body;
  if (Array.isArray(items)) req.session.cart = items;
  await persistToDB(req);
  res.json({ success: true });
};

/** Called by auth controller after login to merge guest cart + DB cart */
exports.mergeCartOnLogin = async (userId, sessionCart) => {
  const existing = await CartItem.findAll({
    where: { user_id: userId },
    include: [{ model: Product, as: 'product' }]
  });

  const merged = existing.map(dbItemToSession);

  // Add guest items on top (guest qty takes priority for new items)
  for (const gItem of (sessionCart || [])) {
    const found = merged.find(m => m.product_id === gItem.product_id);
    if (found) {
      found.quantity += gItem.quantity;
    } else {
      merged.push(gItem);
    }
  }

  // Persist merged cart
  await CartItem.destroy({ where: { user_id: userId } });
  for (const item of merged) {
    await CartItem.create({ user_id: userId, product_id: item.product_id, quantity: item.quantity });
  }

  return merged;
};
