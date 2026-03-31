import type { Sequelize } from 'sequelize'
import { DataTypes, Model } from 'sequelize'

export class User extends Model {
  declare id: number
  declare name: string
  declare readonly createdAt: Date
  declare readonly updatedAt: Date
}

export function initUser(sequelize: Sequelize) {
  User.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      name: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
    },
    {
      sequelize,
      modelName: 'User',
      tableName: 'users',
      timestamps: true,
    },
  )
}
