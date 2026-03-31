import type { Request, Response, NextFunction } from 'express'
import type { AppModels } from '../models/index.js'

export function createTunnelController(models: AppModels) {
  return {
    list: async (_req: Request, res: Response, next: NextFunction) => {
      try {
        const rows = await models.Tunnel.findAll({
          include: [{ model: models.Chamber, as: 'chamber', attributes: ['id', 'code'] }],
          order: [
            ['chamberId', 'ASC'],
            ['code', 'ASC'],
          ],
        })
        res.json(rows)
      } catch (e) {
        next(e)
      }
    },
  }
}
