import { Router } from 'express'
import { createInvoiceController } from '../controllers/invoiceController.js'
import type { AppModels } from '../models/index.js'

export function createInvoiceRoutes(models: AppModels) {
  const router = Router()
  const c = createInvoiceController(models)

  router.get('/', c.list)
  router.post('/fifo-congelation/preview', c.previewFifoCongelation)
  router.post('/fifo-congelation', c.createFifoCongelation)
  router.get('/:id', c.getById)
  router.post('/', c.create)
  router.post('/:id/validate', c.validate)
  router.delete('/:id', c.remove)

  return router
}
