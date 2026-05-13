const { Op, fn, col, literal } = require('sequelize');
const { Order, OrderItem, Product, Category, User, SavedCard } = require('../models');
const upload = require('../middleware/upload');

exports.getDashboard = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [totalOrders, revenueToday, pendingOrders, totalProducts, recentOrders, topProducts] = await Promise.all([
      Order.count(),
      Order.sum('total_amount', { where: { payment_status: 'paid', created_at: { [Op.gte]: today } } }),
      Order.count({ where: { status: 'pending' } }),
      Product.count({ where: { is_active: true } }),
      Order.findAll({
        limit: 10,
        order: [['created_at', 'DESC']],
        include: [{ model: User, as: 'user', attributes: ['name', 'email'] }]
      }),
      OrderItem.findAll({
        attributes: ['product_id', [fn('SUM', col('quantity')), 'total_qty']],
        group: ['product_id'],
        order: [[literal('total_qty'), 'DESC']],
        limit: 5,
        include: [{ model: Product, as: 'product', attributes: ['name_en', 'name_ar', 'image'] }]
      })
    ]);

    res.render('admin/dashboard', {
      title: 'Dashboard',
      layout: 'layouts/admin',
      totalOrders,
      revenueToday: (revenueToday || 0).toFixed(2),
      pendingOrders,
      totalProducts,
      recentOrders,
      topProducts
    });
  } catch (err) {
    console.error(err);
    req.flash('error', 'Dashboard load failed');
    res.redirect('/');
  }
};

// ---- Products ----
exports.getProducts = async (req, res) => {
  const products = await Product.findAll({
    include: [{ model: Category, as: 'category' }],
    order: [['created_at', 'DESC']]
  });
  res.render('admin/products/index', { title: 'Products', layout: 'layouts/admin', products });
};

exports.getProductForm = async (req, res) => {
  const categories = await Category.findAll({ order: [['sort_order', 'ASC']] });
  const product = req.params.id ? await Product.findByPk(req.params.id) : null;
  res.render('admin/products/form', {
    title: product ? 'Edit Product' : 'New Product',
    layout: 'layouts/admin',
    categories,
    product,
    errors: []
  });
};

exports.saveProduct = async (req, res) => {
  const { name_en, name_ar, description_en, description_ar, price, stock, category_id, is_featured, is_active } = req.body;
  const image = req.file ? '/uploads/' + req.file.filename : req.body.existing_image || null;
  const data = {
    name_en, name_ar, description_en, description_ar,
    price: parseFloat(price),
    stock: parseInt(stock),
    category_id: parseInt(category_id),
    is_featured: is_featured === 'on',
    is_active: is_active === 'on',
    image
  };
  try {
    if (req.params.id) {
      await Product.update(data, { where: { id: req.params.id } });
      req.flash('success', 'Product updated');
    } else {
      await Product.create(data);
      req.flash('success', 'Product created');
    }
    res.redirect('/admin/products');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Save failed');
    res.redirect('/admin/products');
  }
};

exports.deleteProduct = async (req, res) => {
  await Product.destroy({ where: { id: req.params.id } });
  req.flash('success', 'Product deleted');
  res.redirect('/admin/products');
};

exports.toggleProduct = async (req, res) => {
  const product = await Product.findByPk(req.params.id);
  if (product) await product.update({ is_active: !product.is_active });
  res.json({ success: true, is_active: product.is_active });
};

// ---- Orders ----
exports.getOrders = async (req, res) => {
  const orders = await Order.findAll({
    include: [{ model: User, as: 'user', attributes: ['name', 'email'] }],
    order: [['created_at', 'DESC']]
  });
  res.render('admin/orders/index', { title: 'Orders', layout: 'layouts/admin', orders });
};

exports.getOrder = async (req, res) => {
  const order = await Order.findByPk(req.params.id, {
    include: [
      { model: User, as: 'user' },
      { model: OrderItem, as: 'items', include: [{ model: Product, as: 'product' }] }
    ]
  });
  if (!order) { req.flash('error', 'Order not found'); return res.redirect('/admin/orders'); }
  res.render('admin/orders/show', { title: `Order #${order.id}`, layout: 'layouts/admin', order });
};

exports.updateOrderStatus = async (req, res) => {
  const { status } = req.body;
  const order = await Order.findByPk(req.params.id);
  if (!order) return res.json({ success: false });
  await order.update({ status });
  const io = req.app.get('io');
  io.to(`order_${order.id}`).emit('statusUpdate', { status });
  req.flash('success', 'Order status updated');
  res.redirect(`/admin/orders/${order.id}`);
};
