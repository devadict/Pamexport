import { Router } from 'express'
import { createTunnelController } from '../controllers/tunnelController.js'
import type { AppModels } from '../models/index.js'

export function createTunnelRoutes(models: AppModels) {
  const router = Router()
  const c = createTunnelController(models)
  router.get('/', c.list)
  return router
}
