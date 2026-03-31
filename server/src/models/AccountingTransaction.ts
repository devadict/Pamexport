import type { Sequelize } from 'sequelize'
import { DataTypes, Model } from 'sequelize'
import type { AccountingCategory } from './AccountingCategory.js'
import type { AccountingDirection } from './enums.js'

export class AccountingTransaction extends Model {
  declare id: number
  declare transactionRef: string
  declare transactionDate: string
  declare description: string | null
  declare amount: string
  declare recipientNumber: string | null
  declare direction: AccountingDirection
  declare categoryNum: number
  /** Copie du libellé catégorie au moment de l’enregistrement. */
  declare categoryLabel: string
  declare weightKg: string | null
  declare unitPrice: string | null
  declare readonly createdAt: Date
  declare readonly updatedAt: Date

  declare category?: AccountingCategory
}

export function initAccountingTransaction(sequelize: Sequelize) {
  AccountingTransaction.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      transactionRef: {
        type: DataTypes.STRING(80),
        allowNull: false,
        unique: true,
      },
      transactionDate: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      amount: {
        type: DataTypes.DECIMAL(14, 2),
        allowNull: false,
      },
      recipientNumber: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      direction: {
        type: DataTypes.ENUM('ENTREE', 'SORTIE'),
        allowNull: false,
      },
      categoryNum: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: 'accounting_categories', key: 'num' },
      },
      categoryLabel: {
        type: DataTypes.STRING(500),
        allowNull: false,
      },
      weightKg: {
        type: DataTypes.DECIMAL(12, 3),
        allowNull: true,
      },
      unitPrice: {
        type: DataTypes.DECIMAL(14, 4),
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: 'AccountingTransaction',
      tableName: 'accounting_transactions',
      timestamps: true,
    },
  )
}
