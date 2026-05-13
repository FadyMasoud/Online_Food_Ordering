const { Product, Category } = require('../models');
const { Op } = require('sequelize');

exports.getMenu = async (req, res) => {
  try {
    const { category, search, minPrice, maxPrice } = req.query;
    const where = { is_active: true };
    if (category) where.category_id = category;
    if (search) {
      where[Op.or] = [
        { name_en: { [Op.like]: `%${search}%` } },
        { name_ar: { [Op.like]: `%${search}%` } }
      ];
    }
    if (minPrice) where.price = { ...where.price, [Op.gte]: parseFloat(minPrice) };
    if (maxPrice) where.price = { ...where.price, [Op.lte]: parseFloat(maxPrice) };

    const [products, categories] = await Promise.all([
      Product.findAll({ where, include: [{ model: Category, as: 'category' }], order: [['created_at', 'DESC']] }),
      Category.findAll({ order: [['sort_order', 'ASC']] })
    ]);

    res.render('menu/index', {
      title: 'Menu',
      layout: 'layouts/main',
      products,
      categories,
      query: req.query
    });
  } catch (err) {
    console.error(err);
    req.flash('error', 'Failed to load menu');
    res.redirect('/');
  }
};

exports.showProduct = async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id, {
      include: [{ model: Category, as: 'category' }]
    });
    if (!product || !product.is_active) {
      req.flash('error', 'Product not found');
      return res.redirect('/menu');
    }
    const related = await Product.findAll({
      where: { category_id: product.category_id, is_active: true, id: { [Op.ne]: product.id } },
      limit: 4
    });
    res.render('menu/show', { title: product.name_en, layout: 'layouts/main', product, related });
  } catch (err) {
    console.error(err);
    res.redirect('/menu');
  }
};
