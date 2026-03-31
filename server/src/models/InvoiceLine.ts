import type { Sequelize } from 'sequelize'
import { DataTypes, Model } from 'sequelize'
import type { StorageEntry } from './StorageEntry.js'
import type { Invoice } from './Invoice.js'
import type { StorageChargeBreakdown } from '../lib/billing.js'

export class InvoiceLine extends Model {
  declare id: number
  declare invoiceId: number
  declare storageEntryId: number
  declare cartonCountOut: number
  declare billedWeightKg: string
  /** Rempli à la validation. */
  declare totalMru: string | null
  declare chargeBreakdown: StorageChargeBreakdown | null
  declare readonly createdAt: Date
  declare readonly updatedAt: Date

  declare invoice?: Invoice
  declare storageEntry?: StorageEntry
}

export function initInvoiceLine(sequelize: Sequelize) {
  InvoiceLine.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      invoiceId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: 'invoices', key: 'id' },
        onDelete: 'CASCADE',
      },
      storageEntryId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: 'storage_entries', key: 'id' },
        onDelete: 'RESTRICT',
      },
      cartonCountOut: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: { min: 1 },
      },
      billedWeightKg: {
        type: DataTypes.DECIMAL(12, 3),
        allowNull: false,
      },
      totalMru: {
        type: DataTypes.DECIMAL(14, 2),
        allowNull: true,
      },
      chargeBreakdown: {
        type: DataTypes.JSON,
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: 'InvoiceLine',
      tableName: 'invoice_lines',
      timestamps: true,
    },
  )
}
