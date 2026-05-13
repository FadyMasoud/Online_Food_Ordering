const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Order = sequelize.define('Order', {
  id:                      { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  user_id:                 { type: DataTypes.INTEGER, allowNull: false },
  status:                  { type: DataTypes.ENUM('pending','confirmed','preparing','out_for_delivery','delivered','cancelled'), defaultValue: 'pending' },
  payment_method:          { type: DataTypes.ENUM('stripe','cash_on_delivery','saved_card'), allowNull: false },
  payment_status:          { type: DataTypes.ENUM('unpaid','paid'), defaultValue: 'unpaid' },
  total_amount:            { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  address:                 { type: DataTypes.TEXT, allowNull: false },
  notes:                   { type: DataTypes.TEXT, allowNull: true },
  stripe_payment_intent_id:{ type: DataTypes.STRING(255), allowNull: true }
}, {
  tableName: 'orders',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});

module.exports = Order;
