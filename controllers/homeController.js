const { Product, Category } = require('../models');

exports.getHome = async (req, res) => {
  try {
    const [categories, featured] = await Promise.all([
      Category.findAll({ order: [['sort_order', 'ASC']] }),
      Product.findAll({ where: { is_featured: true, is_active: true }, limit: 8 })
    ]);
    res.render('home/index', { title: 'YumDash - Order Food Online', layout: 'layouts/main', categories, featured });
  } catch (err) {
    console.error(err);
    res.render('home/index', { title: 'YumDash', layout: 'layouts/main', categories: [], featured: [] });
  }
};
