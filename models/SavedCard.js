const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const SavedCard = sequelize.define('SavedCard', {
  id:                       { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  user_id:                  { type: DataTypes.INTEGER, allowNull: false },
  stripe_customer_id:       { type: DataTypes.STRING(255), allowNull: false },
  stripe_payment_method_id: { type: DataTypes.STRING(255), allowNull: false },
  last4:                    { type: DataTypes.STRING(4), allowNull: false },
  brand:                    { type: DataTypes.STRING(50), allowNull: false },
  exp_month:                { type: DataTypes.INTEGER, allowNull: false },
  exp_year:                 { type: DataTypes.INTEGER, allowNull: false },
  is_default:               { type: DataTypes.BOOLEAN, defaultValue: false }
}, {
  tableName: 'saved_cards',
  timestamps: false
});

module.exports = SavedCard;
