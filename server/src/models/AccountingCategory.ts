import type { Sequelize } from 'sequelize'
import { DataTypes, Model } from 'sequelize'

/** Catégorie comptable : numéro métier (1–54) + libellé. */
export class AccountingCategory extends Model {
  declare num: number
  declare name: string
}

export function initAccountingCategory(sequelize: Sequelize) {
  AccountingCategory.init(
    {
      num: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        allowNull: false,
      },
      name: {
        type: DataTypes.STRING(500),
        allowNull: false,
      },
    },
    {
      sequelize,
      modelName: 'AccountingCategory',
      tableName: 'accounting_categories',
      timestamps: false,
    },
  )
}
