import type { Sequelize } from 'sequelize'
import { DataTypes, Model } from 'sequelize'

/** Chambre froide (ex. code CH-2). */
export class Chamber extends Model {
  declare id: number
  declare code: string
  declare readonly createdAt: Date
  declare readonly updatedAt: Date
}

export function initChamber(sequelize: Sequelize) {
  Chamber.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      code: {
        type: DataTypes.STRING(32),
        allowNull: false,
        unique: true,
      },
    },
    {
      sequelize,
      modelName: 'Chamber',
      tableName: 'chambers',
      timestamps: true,
    },
  )
}
