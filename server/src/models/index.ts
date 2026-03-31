import type { Sequelize } from 'sequelize'
import { AccountingCategory, initAccountingCategory } from './AccountingCategory.js'
import { AccountingTransaction, initAccountingTransaction } from './AccountingTransaction.js'
import { Chamber, initChamber } from './Chamber.js'
import { Client, initClient } from './Client.js'
import { Invoice, initInvoice } from './Invoice.js'
import { InvoiceLine, initInvoiceLine } from './InvoiceLine.js'
import { StorageEntry, initStorageEntry } from './StorageEntry.js'
import { Tunnel, initTunnel } from './Tunnel.js'
import { User, initUser } from './User.js'

export function initModels(sequelize: Sequelize) {
  initUser(sequelize)
  initClient(sequelize)
  initChamber(sequelize)
  initTunnel(sequelize)
  initStorageEntry(sequelize)
  initInvoice(sequelize)
  initInvoiceLine(sequelize)
  initAccountingCategory(sequelize)
  initAccountingTransaction(sequelize)

  Chamber.hasMany(Tunnel, { foreignKey: 'chamberId', as: 'tunnels' })
  Tunnel.belongsTo(Chamber, { foreignKey: 'chamberId', as: 'chamber' })

  Client.hasMany(StorageEntry, { foreignKey: 'clientId', as: 'entries' })
  StorageEntry.belongsTo(Client, { foreignKey: 'clientId', as: 'client' })

  Tunnel.hasMany(StorageEntry, { foreignKey: 'tunnelId', as: 'entries' })
  StorageEntry.belongsTo(Tunnel, { foreignKey: 'tunnelId', as: 'tunnel' })

  Client.hasMany(Invoice, { foreignKey: 'clientId', as: 'invoices' })
  Invoice.belongsTo(Client, { foreignKey: 'clientId', as: 'client' })

  Invoice.hasMany(InvoiceLine, { foreignKey: 'invoiceId', as: 'lines' })
  InvoiceLine.belongsTo(Invoice, { foreignKey: 'invoiceId', as: 'invoice' })

  StorageEntry.hasMany(InvoiceLine, { foreignKey: 'storageEntryId', as: 'invoiceLines' })
  InvoiceLine.belongsTo(StorageEntry, { foreignKey: 'storageEntryId', as: 'storageEntry' })

  AccountingCategory.hasMany(AccountingTransaction, {
    foreignKey: 'categoryNum',
    sourceKey: 'num',
    as: 'transactions',
  })
  AccountingTransaction.belongsTo(AccountingCategory, {
    foreignKey: 'categoryNum',
    targetKey: 'num',
    as: 'category',
  })

  return {
    User,
    Client,
    Chamber,
    Tunnel,
    StorageEntry,
    Invoice,
    InvoiceLine,
    AccountingCategory,
    AccountingTransaction,
  }
}

export type AppModels = ReturnType<typeof initModels>

export { FROZEN_SPECIES, FROZEN_SPECIES_LABELS, SERVICE_TYPES } from './enums.js'
export type { FrozenSpecies, ServiceType } from './enums.js'
export { Chamber } from './Chamber.js'
export { Client } from './Client.js'
export { StorageEntry } from './StorageEntry.js'
export { Tunnel } from './Tunnel.js'
export { User } from './User.js'
export { Invoice } from './Invoice.js'
export { InvoiceLine } from './InvoiceLine.js'
export { AccountingCategory } from './AccountingCategory.js'
export { AccountingTransaction } from './AccountingTransaction.js'
