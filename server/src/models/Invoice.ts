import type { Sequelize } from 'sequelize'
import { DataTypes, Model } from 'sequelize'
import type { InvoiceStatus } from './enums.js'
import type { Client } from './Client.js'

export class Invoice extends Model {
  declare id: number
  declare clientId: number
  declare status: InvoiceStatus
  declare invoiceDate: string
  declare invoiceNumber: string | null
  /** Total MRU après validation ; null en brouillon. */
  declare totalMru: string | null
  declare readonly createdAt: Date
  declare readonly updatedAt: Date

  declare client?: Client
}

export function initInvoice(sequelize: Sequelize) {
  Invoice.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      clientId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: 'clients', key: 'id' },
      },
      status: {
        type: DataTypes.ENUM('DRAFT', 'VALIDATED'),
        allowNull: false,
        defaultValue: 'DRAFT',
      },
      invoiceDate: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      invoiceNumber: {
        type: DataTypes.STRING(40),
        allowNull: true,
        unique: true,
      },
      totalMru: {
        type: DataTypes.DECIMAL(14, 2),
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: 'Invoice',
      tableName: 'invoices',
      timestamps: true,
    },
  )
}
