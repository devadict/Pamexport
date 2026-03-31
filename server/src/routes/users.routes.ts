import { Router } from 'express'
import { createUserController } from '../controllers/userController.js'
import type { AppModels } from '../models/index.js'

export function createUserRoutes(models: AppModels) {
  const router = Router()
  const userController = createUserController(models)

  router.get('/', userController.list)
  router.post('/', userController.create)

  return router
}
