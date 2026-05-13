const sequelize = require('../config/db');
const User      = require('./User');
const Category  = require('./Category');
const Product   = require('./Product');
const Order     = require('./Order');
const OrderItem = require('./OrderItem');
const SavedCard = require('./SavedCard');
const CartItem  = require('./CartItem');

// User associations
User.hasMany(Order,     { foreignKey: 'user_id', as: 'orders' });
Order.belongsTo(User,   { foreignKey: 'user_id', as: 'user' });

User.hasMany(SavedCard, { foreignKey: 'user_id', as: 'savedCards' });
SavedCard.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

User.hasMany(CartItem,  { foreignKey: 'user_id', as: 'cartItems' });
CartItem.belongsTo(User,{ foreignKey: 'user_id', as: 'user' });

// Product associations
Category.hasMany(Product,    { foreignKey: 'category_id', as: 'products' });
Product.belongsTo(Category,  { foreignKey: 'category_id', as: 'category' });

Product.hasMany(OrderItem,   { foreignKey: 'product_id', as: 'orderItems' });
OrderItem.belongsTo(Product, { foreignKey: 'product_id', as: 'product' });

Product.hasMany(CartItem,    { foreignKey: 'product_id', as: 'cartEntries' });
CartItem.belongsTo(Product,  { foreignKey: 'product_id', as: 'product' });

// Order associations
Order.hasMany(OrderItem,   { foreignKey: 'order_id', as: 'items' });
OrderItem.belongsTo(Order, { foreignKey: 'order_id', as: 'order' });

module.exports = { sequelize, User, Category, Product, Order, OrderItem, SavedCard, CartItem };
