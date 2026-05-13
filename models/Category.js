const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Category = sequelize.define('Category', {
  id:         { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  name_en:    { type: DataTypes.STRING(100), allowNull: false },
  name_ar:    { type: DataTypes.STRING(100), allowNull: false },
  image:      { type: DataTypes.STRING(255), allowNull: true },
  sort_order: { type: DataTypes.INTEGER, defaultValue: 0 }
}, {
  tableName: 'categories',
  timestamps: false
});

module.exports = Category;
