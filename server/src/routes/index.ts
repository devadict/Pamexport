import type { Express } from 'express'
import type { AppModels } from '../models/index.js'
import healthRoutes from './health.routes.js'
import { createClientRoutes } from './clients.routes.js'
import { createInvoiceRoutes } from './invoices.routes.js'
import { createStorageEntryRoutes } from './storageEntry.routes.js'
import { createTunnelRoutes } from './tunnels.routes.js'
import { createUserRoutes } from './users.routes.js'
import { createAccountingRoutes } from './accounting.routes.js'

/** Registers all API routes on the Express app */
export function registerRoutes(app: Express, models: AppModels) {
  app.use('/api/health', healthRoutes)
  app.use('/api/users', createUserRoutes(models))
  app.use('/api/clients', createClientRoutes(models))
  app.use('/api/tunnels', createTunnelRoutes(models))
  app.use('/api/storage-entries', createStorageEntryRoutes(models))
  app.use('/api/invoices', createInvoiceRoutes(models))
  app.use('/api/accounting', createAccountingRoutes(models))
}
