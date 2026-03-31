import type { Request, Response, NextFunction } from 'express'
import type { AppModels } from '../models/index.js'

export function createUserController(models: AppModels) {
  return {
    list: async (_req: Request, res: Response, next: NextFunction) => {
      try {
        const users = await models.User.findAll()
        res.json(users)
      } catch (e) {
        next(e)
      }
    },

    create: async (req: Request, res: Response, next: NextFunction) => {
      try {
        const name = typeof req.body?.name === 'string' ? req.body.name : ''
        if (!name.trim()) {
          res.status(400).json({ error: 'name is required' })
          return
        }
        const user = await models.User.create({ name: name.trim() })
        res.status(201).json(user)
      } catch (e) {
        next(e)
      }
    },
  }
}
