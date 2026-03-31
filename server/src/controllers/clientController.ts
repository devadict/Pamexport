import type { Request, Response, NextFunction } from 'express'
import type { AppModels } from '../models/index.js'

export function createClientController(models: AppModels) {
  return {
    list: async (_req: Request, res: Response, next: NextFunction) => {
      try {
        const rows = await models.Client.findAll({ order: [['name', 'ASC']] })
        res.json(rows)
      } catch (e) {
        next(e)
      }
    },

    create: async (req: Request, res: Response, next: NextFunction) => {
      try {
        const name = typeof req.body?.name === 'string' ? req.body.name.trim() : ''
        if (!name) {
          res.status(400).json({ error: 'name is required' })
          return
        }
        const email =
          typeof req.body?.email === 'string' && req.body.email.trim()
            ? req.body.email.trim()
            : null
        const phone =
          typeof req.body?.phone === 'string' && req.body.phone.trim()
            ? req.body.phone.trim()
            : null
        const row = await models.Client.create({ name, email, phone })
        res.status(201).json(row)
      } catch (e) {
        next(e)
      }
    },
  }
}
