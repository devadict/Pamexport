import { Router } from 'express'
import { createClientController } from '../controllers/clientController.js'
import type { AppModels } from '../models/index.js'

export function createClientRoutes(models: AppModels) {
  const router = Router()
  const c = createClientController(models)
  router.get('/', c.list)
  router.post('/', c.create)
  return router
}
