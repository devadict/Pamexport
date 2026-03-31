import type { Request, Response, NextFunction } from 'express'
import { Op } from 'sequelize'
import { computeStorageCharge } from '../lib/billing.js'
import { attachDerivedWeightsToPlainStorageEntry } from '../lib/storageEntryWeightDerived.js'
import type { AppModels } from '../models/index.js'
import {
  FROZEN_SPECIES,
  SERVICE_TYPES,
  type FrozenSpecies,
  type ServiceType,
} from '../models/enums.js'

function isServiceType(v: unknown): v is ServiceType {
  return typeof v === 'string' && (SERVICE_TYPES as readonly string[]).includes(v)
}

function isFrozenSpecies(v: unknown): v is FrozenSpecies {
  return typeof v === 'string' && (FROZEN_SPECIES as readonly string[]).includes(v)
}

function normalizeEntryTime(v: unknown): string | null {
  if (typeof v !== 'string' || !v.trim()) return null
  const t = v.trim()
  if (/^\d{2}:\d{2}:\d{2}$/.test(t)) return t
  if (/^\d{2}:\d{2}$/.test(t)) return `${t}:00`
  return null
}

export function createStorageEntryController(models: AppModels) {
  return {
    /**
     * GET / — liste des entrées (stock / historique).
     * Query : clientId, active=true (encore en chambre, exitDate null), active=false (sorties), serviceType
     */
    list: async (req: Request, res: Response, next: NextFunction) => {
      try {
        const where: Record<string, unknown> = {}

        const clientIdRaw = req.query.clientId
        if (clientIdRaw != null && clientIdRaw !== '') {
          const clientId = Number(clientIdRaw)
          if (!Number.isInteger(clientId) || clientId < 1) {
            res.status(400).json({ error: 'clientId must be a positive integer' })
            return
          }
          where.clientId = clientId
        }

        const pickable = req.query.pickable === 'true' || req.query.pickable === '1'
        if (pickable) {
          where.exitDate = null
          where.remainingCartonCount = { [Op.gt]: 0 }
        } else {
          const active = req.query.active
          if (active === 'true' || active === '1') {
            where.exitDate = null
          } else if (active === 'false' || active === '0') {
            where.exitDate = { [Op.ne]: null }
          }
        }

        const st = req.query.serviceType
        if (st != null && st !== '') {
          if (!isServiceType(st)) {
            res.status(400).json({ error: 'serviceType must be CONGELATION or STOCKAGE' })
            return
          }
          where.serviceType = st
        }

        const rows = await models.StorageEntry.findAll({
          where,
          include: [
            { model: models.Client, as: 'client', attributes: ['id', 'name', 'email', 'phone'] },
            {
              model: models.Tunnel,
              as: 'tunnel',
              attributes: ['id', 'code', 'chamberId'],
              include: [
                {
                  model: models.Chamber,
                  as: 'chamber',
                  attributes: ['id', 'code'],
                },
              ],
            },
          ],
          order: [
            ['entryDate', 'DESC'],
            ['id', 'DESC'],
          ],
        })

        res.json(
          rows.map((r) =>
            attachDerivedWeightsToPlainStorageEntry(r.get({ plain: true }) as Record<string, unknown>),
          ),
        )
      } catch (e) {
        next(e)
      }
    },

    /** POST /quote — simulation tarif (sans enregistrement). */
    quote: async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { serviceType, frozenSpecies, weightKg, entryDate, exitDate } = req.body ?? {}

        if (!isServiceType(serviceType)) {
          res.status(400).json({ error: 'serviceType must be CONGELATION or STOCKAGE' })
          return
        }

        let species: FrozenSpecies | null =
          frozenSpecies == null || frozenSpecies === '' ? null : isFrozenSpecies(frozenSpecies)
            ? frozenSpecies
            : null

        if (serviceType === 'CONGELATION') {
          if (species == null) {
            res.status(400).json({ error: 'frozenSpecies is required for CONGELATION' })
            return
          }
        } else {
          species = null
        }

        const w = typeof weightKg === 'string' ? Number(weightKg) : weightKg
        if (typeof entryDate !== 'string' || typeof exitDate !== 'string') {
          res.status(400).json({ error: 'entryDate and exitDate are required (YYYY-MM-DD)' })
          return
        }

        const breakdown = computeStorageCharge({
          serviceType,
          frozenSpecies: species,
          weightKg: w,
          entryDate,
          exitDate,
        })
        res.json(breakdown)
      } catch (e) {
        if (e instanceof Error) {
          res.status(400).json({ error: e.message })
          return
        }
        next(e)
      }
    },

    /** POST / — création d'une entrée de stock. */
    create: async (req: Request, res: Response, next: NextFunction) => {
      try {
        const b = req.body ?? {}

        if (!isServiceType(b.serviceType)) {
          res.status(400).json({ error: 'serviceType must be CONGELATION or STOCKAGE' })
          return
        }

        const clientId = Number(b.clientId)
        const tunnelId = Number(b.tunnelId)
        if (!Number.isInteger(clientId) || clientId < 1) {
          res.status(400).json({ error: 'clientId must be a positive integer' })
          return
        }
        if (!Number.isInteger(tunnelId) || tunnelId < 1) {
          res.status(400).json({ error: 'tunnelId must be a positive integer' })
          return
        }

        const [client, tunnel] = await Promise.all([
          models.Client.findByPk(clientId),
          models.Tunnel.findByPk(tunnelId),
        ])
        if (!client) {
          res.status(404).json({ error: 'Client not found' })
          return
        }
        if (!tunnel) {
          res.status(404).json({ error: 'Tunnel not found' })
          return
        }

        let frozenSpecies: FrozenSpecies | null =
          b.frozenSpecies == null || b.frozenSpecies === '' ? null : isFrozenSpecies(b.frozenSpecies)
            ? b.frozenSpecies
            : null

        if (b.serviceType === 'CONGELATION') {
          if (frozenSpecies == null) {
            res.status(400).json({ error: 'frozenSpecies is required for CONGELATION' })
            return
          }
        } else {
          frozenSpecies = null
        }

        const entryTime = normalizeEntryTime(b.entryTime)
        if (!entryTime) {
          res.status(400).json({ error: 'entryTime must be HH:mm or HH:mm:ss' })
          return
        }

        if (typeof b.entryDate !== 'string' || typeof b.productName !== 'string' || !b.productName.trim()) {
          res.status(400).json({ error: 'entryDate and productName are required' })
          return
        }

        const pointerName = typeof b.pointerName === 'string' ? b.pointerName.trim() : ''
        if (!pointerName) {
          res.status(400).json({ error: 'pointerName is required' })
          return
        }

        const cartonCount = Number(b.cartonCount)
        if (!Number.isInteger(cartonCount) || cartonCount < 1) {
          res.status(400).json({ error: 'cartonCount must be an integer >= 1' })
          return
        }

        const weightKg = String(b.weightKg ?? '')
        if (!weightKg) {
          res.status(400).json({ error: 'weightKg is required' })
          return
        }

        let exitDate: string | null = null
        if (b.exitDate != null && b.exitDate !== '') {
          if (typeof b.exitDate !== 'string') {
            res.status(400).json({ error: 'exitDate must be YYYY-MM-DD or empty' })
            return
          }
          exitDate = b.exitDate
        }

        const remainingCartonCount = exitDate != null ? 0 : cartonCount

        const row = await models.StorageEntry.create({
          clientId,
          tunnelId,
          serviceType: b.serviceType,
          frozenSpecies,
          entryDate: b.entryDate,
          entryTime,
          exitDate,
          productName: b.productName.trim(),
          weightKg,
          cartonCount,
          remainingCartonCount,
          pointerName,
        })

        res.status(201).json(
          attachDerivedWeightsToPlainStorageEntry(row.get({ plain: true }) as Record<string, unknown>),
        )
      } catch (e) {
        next(e)
      }
    },

    /** DELETE /:id — supprime une entrée de stock. */
    remove: async (req: Request, res: Response, next: NextFunction) => {
      try {
        const id = Number(req.params.id)
        if (!Number.isInteger(id) || id < 1) {
          res.status(400).json({ error: 'Invalid id' })
          return
        }
        const row = await models.StorageEntry.findByPk(id)
        if (!row) {
          res.status(404).json({ error: 'Entry not found' })
          return
        }
        const lineCount = await models.InvoiceLine.count({ where: { storageEntryId: id } })
        if (lineCount > 0) {
          res.status(409).json({
            error:
              'Impossible de supprimer : ce lot est lié à au moins une ligne de facture. Annulez ou modifiez la facture brouillon concernée.',
          })
          return
        }
        await row.destroy()
        res.status(204).send()
      } catch (e) {
        next(e)
      }
    },
  }
}
