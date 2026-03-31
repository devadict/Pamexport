import type { Sequelize } from 'sequelize'
import { DataTypes, Model } from 'sequelize'

/** Entreprise qui dépose du stock chez vous. */
export class Client extends Model {
  declare id: number
  declare name: string
  declare email: string | null
  declare phone: string | null
  declare readonly createdAt: Date
  declare readonly updatedAt: Date
}

export function initClient(sequelize: Sequelize) {
  Client.init(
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
      email: DataTypes.STRING(255),
      phone: DataTypes.STRING(64),
    },
    {
      sequelize,
      modelName: 'Client',
      tableName: 'clients',
      timestamps: true,
    },
  )
}
