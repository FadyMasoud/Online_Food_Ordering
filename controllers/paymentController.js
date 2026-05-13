const stripe = require('../config/stripe');
const { Order, OrderItem, SavedCard, CartItem } = require('../models');

exports.getPaymentOptions = (req, res) => {
  const cart = req.session.cart || [];
  if (!cart.length) return res.redirect('/cart');
  const { address, notes } = req.session.checkoutData || {};
  if (!address) return res.redirect('/orders/checkout');
  const subtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  res.render('payment/options', {
    title: 'Payment',
    layout: 'layouts/main',
    cart,
    subtotal: subtotal.toFixed(2),
    delivery: '2.99',
    total: (subtotal + 2.99).toFixed(2)
  });
};

exports.getStripeForm = async (req, res) => {
  const cart = req.session.cart || [];
  if (!cart.length) return res.redirect('/cart');
  const subtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  const total = Math.round((subtotal + 2.99) * 100);
  try {
    const paymentIntent = await stripe.paymentIntents.create({
      amount: total,
      currency: 'usd',
      metadata: { user_id: req.session.user.id }
    });
    req.session.paymentIntentId = paymentIntent.id;
    res.render('payment/stripe', {
      title: 'Pay Online',
      layout: 'layouts/main',
      clientSecret: paymentIntent.client_secret,
      stripePublicKey: process.env.STRIPE_PUBLIC_KEY,
      total: (total / 100).toFixed(2)
    });
  } catch (err) {
    console.error(err);
    req.flash('error', 'Payment setup failed');
    res.redirect('/payment/options');
  }
};

exports.confirmStripePayment = async (req, res) => {
  const { paymentIntentId, saveCard, paymentMethodId, address, notes } = req.body;
  const cart = req.session.cart || [];
  if (!cart.length) return res.status(400).json({ success: false, message: 'Cart empty' });
  try {
    const intent = await stripe.paymentIntents.retrieve(paymentIntentId);
    if (intent.status !== 'succeeded') {
      return res.status(400).json({ success: false, message: 'Payment not completed' });
    }
    const subtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
    const total = (subtotal + 2.99).toFixed(2);
    const order = await Order.create({
      user_id: req.session.user.id,
      status: 'confirmed',
      payment_method: 'stripe',
      payment_status: 'paid',
      total_amount: total,
      address: address || req.session.checkoutData?.address || 'N/A',
      notes: notes || null,
      stripe_payment_intent_id: paymentIntentId
    });
    for (const item of cart) {
      await OrderItem.create({ order_id: order.id, product_id: item.product_id, quantity: item.quantity, unit_price: item.price });
    }

    if (saveCard === 'true' && paymentMethodId) {
      await _saveCard(req.session.user.id, paymentMethodId);
    }

    req.session.cart = [];
    req.session.paymentIntentId = null;
    await CartItem.destroy({ where: { user_id: req.session.user.id } });
    res.json({ success: true, orderId: order.id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Order creation failed' });
  }
};

exports.paySavedCard = async (req, res) => {
  const { card_id, address, notes } = req.body;
  const cart = req.session.cart || [];
  if (!cart.length) return res.redirect('/cart');
  try {
    const savedCard = await SavedCard.findOne({ where: { id: card_id, user_id: req.session.user.id } });
    if (!savedCard) throw new Error('Card not found');
    const subtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
    const total = Math.round((subtotal + 2.99) * 100);

    const paymentIntent = await stripe.paymentIntents.create({
      amount: total,
      currency: 'usd',
      customer: savedCard.stripe_customer_id,
      payment_method: savedCard.stripe_payment_method_id,
      confirm: true,
      off_session: true
    });

    const order = await Order.create({
      user_id: req.session.user.id,
      status: 'confirmed',
      payment_method: 'saved_card',
      payment_status: 'paid',
      total_amount: (total / 100).toFixed(2),
      address: address || 'N/A',
      notes: notes || null,
      stripe_payment_intent_id: paymentIntent.id
    });
    for (const item of cart) {
      await OrderItem.create({ order_id: order.id, product_id: item.product_id, quantity: item.quantity, unit_price: item.price });
    }
    req.session.cart = [];
    await CartItem.destroy({ where: { user_id: req.session.user.id } });
    res.redirect(`/orders/${order.id}/success`);
  } catch (err) {
    console.error(err);
    req.flash('error', 'Payment failed');
    res.redirect('/payment/options');
  }
};

async function _saveCard(userId, paymentMethodId) {
  try {
    const pm = await stripe.paymentMethods.retrieve(paymentMethodId);
    let customerId;
    const existing = await SavedCard.findOne({ where: { user_id: userId } });
    if (existing) {
      customerId = existing.stripe_customer_id;
    } else {
      const customer = await stripe.customers.create({ metadata: { user_id: userId } });
      customerId = customer.id;
    }
    await stripe.paymentMethods.attach(paymentMethodId, { customer: customerId });
    await SavedCard.create({
      user_id: userId,
      stripe_customer_id: customerId,
      stripe_payment_method_id: paymentMethodId,
      last4: pm.card.last4,
      brand: pm.card.brand,
      exp_month: pm.card.exp_month,
      exp_year: pm.card.exp_year,
      is_default: true
    });
  } catch (err) {
    console.error('Save card error:', err);
  }
}

exports.getSavedCards = async (req, res) => {
  try {
    const cards = await SavedCard.findAll({ where: { user_id: req.session.user.id } });
    res.json({ success: true, cards });
  } catch (err) {
    res.status(500).json({ success: false });
  }
};
