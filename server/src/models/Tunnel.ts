import type { Sequelize } from 'sequelize'
import { DataTypes, Model } from 'sequelize'
import type { Chamber } from './Chamber.js'

/** Tunnel physique dans une chambre (ex. T-2). */
export class Tunnel extends Model {
  declare id: number
  declare chamberId: number
  declare code: string
  declare readonly createdAt: Date
  declare readonly updatedAt: Date

  declare chamber?: Chamber
}

export function initTunnel(sequelize: Sequelize) {
  Tunnel.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      chamberId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: 'chambers', key: 'id' },
      },
      code: {
        type: DataTypes.STRING(32),
        allowNull: false,
      },
    },
    {
      sequelize,
      modelName: 'Tunnel',
      tableName: 'tunnels',
      timestamps: true,
      indexes: [{ unique: true, fields: ['chamberId', 'code'] }],
    },
  )
}
