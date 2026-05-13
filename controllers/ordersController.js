const { Order, OrderItem, Product, User, CartItem } = require('../models');
const stripe = require('../config/stripe');

exports.getMyOrders = async (req, res) => {
  try {
    const orders = await Order.findAll({
      where: { user_id: req.session.user.id },
      include: [{ model: OrderItem, as: 'items', include: [{ model: Product, as: 'product' }] }],
      order: [['created_at', 'DESC']]
    });
    res.render('orders/index', { title: 'My Orders', layout: 'layouts/main', orders });
  } catch (err) {
    console.error(err);
    res.redirect('/');
  }
};

exports.getCheckout = (req, res) => {
  const cart = req.session.cart || [];
  if (!cart.length) {
    req.flash('error', 'Your cart is empty');
    return res.redirect('/cart');
  }
  const subtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  res.render('orders/checkout', {
    title: 'Checkout',
    layout: 'layouts/main',
    cart,
    subtotal: subtotal.toFixed(2),
    delivery: '2.99',
    total: (subtotal + 2.99).toFixed(2),
    user: req.session.user
  });
};

exports.getSuccess = async (req, res) => {
  try {
    const order = await Order.findByPk(req.params.id, {
      include: [{ model: OrderItem, as: 'items', include: [{ model: Product, as: 'product' }] }]
    });
    if (!order || order.user_id !== req.session.user.id) return res.redirect('/');
    res.render('orders/success', { title: 'Order Placed!', layout: 'layouts/main', order });
  } catch (err) {
    console.error(err);
    res.redirect('/');
  }
};

exports.getTracking = async (req, res) => {
  try {
    const order = await Order.findByPk(req.params.id, {
      include: [
        { model: OrderItem, as: 'items', include: [{ model: Product, as: 'product' }] },
        { model: User, as: 'user' }
      ]
    });
    if (!order || order.user_id !== req.session.user.id) {
      req.flash('error', 'Order not found');
      return res.redirect('/');
    }
    res.render('orders/tracking', { title: 'Track Order', layout: 'layouts/main', order });
  } catch (err) {
    console.error(err);
    res.redirect('/');
  }
};

exports.cancelOrder = async (req, res) => {
  try {
    const order = await Order.findByPk(req.params.id);
    if (!order || order.user_id !== req.session.user.id || order.status !== 'pending') {
      return res.json({ success: false, message: 'Cannot cancel this order' });
    }
    await order.update({ status: 'cancelled' });
    const io = req.app.get('io');
    io.to(`order_${order.id}`).emit('statusUpdate', { status: 'cancelled' });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false });
  }
};

exports.placeCashOrder = async (req, res) => {
  const cart = req.session.cart || [];
  if (!cart.length) return res.redirect('/cart');
  const { address, notes } = req.body;
  try {
    const subtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
    const total = (subtotal + 2.99).toFixed(2);
    const order = await Order.create({
      user_id: req.session.user.id,
      status: 'pending',
      payment_method: 'cash_on_delivery',
      payment_status: 'unpaid',
      total_amount: total,
      address,
      notes: notes || null
    });
    for (const item of cart) {
      await OrderItem.create({
        order_id: order.id,
        product_id: item.product_id,
        quantity: item.quantity,
        unit_price: item.price
      });
    }
    req.session.cart = [];
    await CartItem.destroy({ where: { user_id: req.session.user.id } });
    res.redirect(`/orders/${order.id}/success`);
  } catch (err) {
    console.error(err);
    req.flash('error', 'Failed to place order');
    res.redirect('/orders/checkout');
  }
};
