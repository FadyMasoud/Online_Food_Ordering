const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Product = sequelize.define('Product', {
  id:             { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  category_id:    { type: DataTypes.INTEGER, allowNull: false },
  name_en:        { type: DataTypes.STRING(150), allowNull: false },
  name_ar:        { type: DataTypes.STRING(150), allowNull: false },
  description_en: { type: DataTypes.TEXT, allowNull: true },
  description_ar: { type: DataTypes.TEXT, allowNull: true },
  price:          { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  stock:          { type: DataTypes.INTEGER, defaultValue: 100 },
  image:          { type: DataTypes.STRING(255), allowNull: true },
  is_featured:    { type: DataTypes.BOOLEAN, defaultValue: false },
  is_active:      { type: DataTypes.BOOLEAN, defaultValue: true }
}, {
  tableName: 'products',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});

module.exports = Product;
