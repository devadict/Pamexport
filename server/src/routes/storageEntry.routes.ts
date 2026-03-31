import { Router } from 'express'
import { createStorageEntryController } from '../controllers/storageEntryController.js'
import type { AppModels } from '../models/index.js'

export function createStorageEntryRoutes(models: AppModels) {
  const router = Router()
  const c = createStorageEntryController(models)

  router.get('/', c.list)
  router.post('/quote', c.quote)
  router.post('/', c.create)
  router.delete('/:id', c.remove)

  return router
}
