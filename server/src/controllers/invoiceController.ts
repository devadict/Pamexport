import type { Request, Response, NextFunction } from 'express'
import type { Transaction } from 'sequelize'
import { computeStorageCharge } from '../lib/billing.js'
import { resolveFifoCongelationLines } from '../lib/fifoCongelation.js'
import { attachDerivedWeightsToInvoicePlain } from '../lib/storageEntryWeightDerived.js'
import type { AppModels } from '../models/index.js'
import type { Invoice } from '../models/Invoice.js'
import { FROZEN_SPECIES, type FrozenSpecies } from '../models/enums.js'

type LineInput = {
  storageEntryId: number
  cartonCountOut: number
  billedWeightKg: number | string
}

function isFrozenSpecies(v: unknown): v is FrozenSpecies {
  return typeof v === 'string' && (FROZEN_SPECIES as readonly string[]).includes(v)
}

function invoiceToResponse(invoice: Invoice) {
  const plain = invoice.get({ plain: true }) as Record<string, unknown>
  return attachDerivedWeightsToInvoicePlain(plain)
}

async function loadInvoiceFull(models: AppModels, id: number) {
  return models.Invoice.findByPk(id, {
    include: [
      { model: models.Client, as: 'client', attributes: ['id', 'name', 'email', 'phone'] },
      {
        model: models.InvoiceLine,
        as: 'lines',
        include: [
          {
            model: models.StorageEntry,
            as: 'storageEntry',
            attributes: [
              'id',
              'productName',
              'frozenSpecies',
              'serviceType',
              'entryDate',
              'weightKg',
              'cartonCount',
              'remainingCartonCount',
              'exitDate',
            ],
          },
        ],
      },
    ],
  })
}

async function persistDraftInvoice(
  models: AppModels,
  clientId: number,
  invoiceDate: string,
  lines: LineInput[],
): Promise<NonNullable<Awaited<ReturnType<typeof loadInvoiceFull>>>> {
  const invoice = await models.Invoice.create({
    clientId,
    invoiceDate,
    status: 'DRAFT',
  })
  await models.InvoiceLine.bulkCreate(
    lines.map((ln) => ({
      invoiceId: invoice.id,
      storageEntryId: ln.storageEntryId,
      cartonCountOut: ln.cartonCountOut,
      billedWeightKg: typeof ln.billedWeightKg === 'string' ? ln.billedWeightKg : String(ln.billedWeightKg),
    })),
  )
  const full = await loadInvoiceFull(models, invoice.id)
  if (!full) {
    throw new Error('Facture créée mais introuvable')
  }
  return full
}

function parseLines(body: unknown): LineInput[] | null {
  const b = body as { lines?: unknown }
  if (!Array.isArray(b.lines) || b.lines.length === 0) {
    return null
  }
  const out: LineInput[] = []
  for (const raw of b.lines) {
    if (raw == null || typeof raw !== 'object') return null
    const o = raw as Record<string, unknown>
    const storageEntryId = Number(o.storageEntryId)
    const cartonCountOut = Number(o.cartonCountOut)
    if (!Number.isInteger(storageEntryId) || storageEntryId < 1) return null
    if (!Number.isInteger(cartonCountOut) || cartonCountOut < 1) return null
    const billedWeightKg = o.billedWeightKg
    if (billedWeightKg == null || billedWeightKg === '') return null
    out.push({ storageEntryId, cartonCountOut, billedWeightKg: billedWeightKg as number | string })
  }
  return out
}

async function runValidate(models: AppModels, invoiceId: number, transaction: Transaction): Promise<void> {
  const invoice = await models.Invoice.findByPk(invoiceId, {
    transaction,
    lock: transaction.LOCK.UPDATE,
  })
  if (!invoice) {
    throw new Error('Facture introuvable')
  }
  if (invoice.status !== 'DRAFT') {
    throw new Error('La facture est déjà validée ou annulée')
  }

  const lines = await models.InvoiceLine.findAll({
    where: { invoiceId },
    transaction,
    order: [['id', 'ASC']],
  })

  if (lines.length === 0) {
    throw new Error('La facture ne contient aucune ligne')
  }

  let sumMru = 0

  for (const line of lines) {
    const entry = await models.StorageEntry.findByPk(line.storageEntryId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    })
    if (!entry) {
      throw new Error(`Lot n°${line.storageEntryId} introuvable`)
    }
    if (entry.clientId !== invoice.clientId) {
      throw new Error(`Le lot n°${entry.id} n’appartient pas au client de la facture`)
    }
    if (entry.exitDate != null) {
      throw new Error(`Le lot n°${entry.id} est déjà sorti`)
    }
    if (entry.remainingCartonCount < line.cartonCountOut) {
      throw new Error(
        `Cartons insuffisants sur le lot n°${entry.id} (restant ${entry.remainingCartonCount}, demandé ${line.cartonCountOut})`,
      )
    }

    const w = typeof line.billedWeightKg === 'string' ? Number(line.billedWeightKg) : Number(line.billedWeightKg)
    if (!(w > 0) || !Number.isFinite(w)) {
      throw new Error(`Poids facturé invalide pour le lot n°${entry.id}`)
    }

    const breakdown = computeStorageCharge({
      serviceType: entry.serviceType,
      frozenSpecies: entry.serviceType === 'CONGELATION' ? entry.frozenSpecies : null,
      weightKg: w,
      entryDate: entry.entryDate,
      exitDate: invoice.invoiceDate,
    })

    line.totalMru = String(breakdown.totalMru)
    line.chargeBreakdown = breakdown
    await line.save({ transaction })

    const nextRemaining = entry.remainingCartonCount - line.cartonCountOut
    entry.remainingCartonCount = nextRemaining
    if (nextRemaining === 0) {
      entry.exitDate = invoice.invoiceDate
    }
    await entry.save({ transaction })

    sumMru += breakdown.totalMru
  }

  const roundedTotal = Math.round(sumMru * 100) / 100
  invoice.status = 'VALIDATED'
  invoice.totalMru = String(roundedTotal)
  invoice.invoiceNumber = `FAC-${invoice.invoiceDate.slice(0, 4)}-${String(invoice.id).padStart(5, '0')}`
  await invoice.save({ transaction })
}

export function createInvoiceController(models: AppModels) {
  return {
    list: async (req: Request, res: Response, next: NextFunction) => {
      try {
        const rows = await models.Invoice.findAll({
          include: [{ model: models.Client, as: 'client', attributes: ['id', 'name', 'email', 'phone'] }],
          order: [['id', 'DESC']],
        })
        res.json(rows)
      } catch (e) {
        next(e)
      }
    },

    getById: async (req: Request, res: Response, next: NextFunction) => {
      try {
        const id = Number(req.params.id)
        if (!Number.isInteger(id) || id < 1) {
          res.status(400).json({ error: 'Invalid id' })
          return
        }
        const row = await loadInvoiceFull(models, id)
        if (!row) {
          res.status(404).json({ error: 'Invoice not found' })
          return
        }
        res.json(invoiceToResponse(row))
      } catch (e) {
        next(e)
      }
    },

    previewFifoCongelation: async (req: Request, res: Response, next: NextFunction) => {
      try {
        const b = req.body ?? {}
        const clientId = Number(b.clientId)
        if (!Number.isInteger(clientId) || clientId < 1) {
          res.status(400).json({ error: 'clientId must be a positive integer' })
          return
        }
        if (!isFrozenSpecies(b.frozenSpecies)) {
          res.status(400).json({ error: 'frozenSpecies must be POULPE, CALAMAR, or AUTRES' })
          return
        }
        const cartonCountOut = Number(b.cartonCountOut)
        if (!Number.isInteger(cartonCountOut) || cartonCountOut < 1) {
          res.status(400).json({ error: 'cartonCountOut must be an integer >= 1' })
          return
        }
        if (typeof b.invoiceDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(b.invoiceDate)) {
          res.status(400).json({ error: 'invoiceDate is required (YYYY-MM-DD)' })
          return
        }
        const rawW = b.billedWeightKg
        const totalKg = typeof rawW === 'string' ? Number(rawW.replace(',', '.')) : Number(rawW)
        if (!(totalKg > 0) || !Number.isFinite(totalKg)) {
          res.status(400).json({ error: 'billedWeightKg (total) must be a positive number' })
          return
        }

        const resolved = await resolveFifoCongelationLines(
          models,
          clientId,
          b.frozenSpecies,
          cartonCountOut,
          totalKg,
        )
        if (!resolved.ok) {
          res.status(400).json({ error: resolved.error })
          return
        }

        const entryIds = resolved.lines.map((l) => l.storageEntryId)
        const entries = await models.StorageEntry.findAll({ where: { id: entryIds } })
        const byId = new Map(entries.map((e) => [e.id, e]))

        let sumMru = 0
        const linesOut: {
          storageEntryId: number
          cartonCountOut: number
          billedWeightKg: string
          productName: string
          entryDate: string
          breakdown: ReturnType<typeof computeStorageCharge>
        }[] = []

        for (const ln of resolved.lines) {
          const entry = byId.get(ln.storageEntryId)
          if (!entry) {
            res.status(500).json({ error: 'Internal: entry missing after allocation' })
            return
          }
          const w = Number(ln.billedWeightKg)
          const breakdown = computeStorageCharge({
            serviceType: 'CONGELATION',
            frozenSpecies: entry.frozenSpecies,
            weightKg: w,
            entryDate: entry.entryDate,
            exitDate: b.invoiceDate,
          })
          sumMru += breakdown.totalMru
          linesOut.push({
            storageEntryId: ln.storageEntryId,
            cartonCountOut: ln.cartonCountOut,
            billedWeightKg: ln.billedWeightKg,
            productName: entry.productName,
            entryDate: entry.entryDate,
            breakdown,
          })
        }

        res.json({
          lines: linesOut,
          totalMru: Math.round(sumMru * 100) / 100,
        })
      } catch (e) {
        next(e)
      }
    },

    createFifoCongelation: async (req: Request, res: Response, next: NextFunction) => {
      try {
        const b = req.body ?? {}
        const clientId = Number(b.clientId)
        if (!Number.isInteger(clientId) || clientId < 1) {
          res.status(400).json({ error: 'clientId must be a positive integer' })
          return
        }
        if (!isFrozenSpecies(b.frozenSpecies)) {
          res.status(400).json({ error: 'frozenSpecies must be POULPE, CALAMAR, or AUTRES' })
          return
        }
        const cartonCountOut = Number(b.cartonCountOut)
        if (!Number.isInteger(cartonCountOut) || cartonCountOut < 1) {
          res.status(400).json({ error: 'cartonCountOut must be an integer >= 1' })
          return
        }
        if (typeof b.invoiceDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(b.invoiceDate)) {
          res.status(400).json({ error: 'invoiceDate is required (YYYY-MM-DD)' })
          return
        }
        const rawW = b.billedWeightKg
        const totalKg = typeof rawW === 'string' ? Number(rawW.replace(',', '.')) : Number(rawW)
        if (!(totalKg > 0) || !Number.isFinite(totalKg)) {
          res.status(400).json({ error: 'billedWeightKg (total) must be a positive number' })
          return
        }

        const client = await models.Client.findByPk(clientId)
        if (!client) {
          res.status(404).json({ error: 'Client not found' })
          return
        }

        const resolved = await resolveFifoCongelationLines(
          models,
          clientId,
          b.frozenSpecies,
          cartonCountOut,
          totalKg,
        )
        if (!resolved.ok) {
          res.status(400).json({ error: resolved.error })
          return
        }

        for (const ln of resolved.lines) {
          const entry = await models.StorageEntry.findByPk(ln.storageEntryId)
          if (!entry) {
            res.status(400).json({ error: `Storage entry ${ln.storageEntryId} not found` })
            return
          }
          if (entry.clientId !== clientId) {
            res.status(400).json({ error: `Entry ${ln.storageEntryId} does not belong to this client` })
            return
          }
          if (entry.exitDate != null) {
            res.status(400).json({ error: `Entry ${ln.storageEntryId} is already exited` })
            return
          }
          if (entry.serviceType !== 'CONGELATION' || entry.frozenSpecies !== b.frozenSpecies) {
            res.status(400).json({ error: `Entry ${ln.storageEntryId} does not match FIFO congélation` })
            return
          }
          if (entry.remainingCartonCount < ln.cartonCountOut) {
            res.status(400).json({
              error: `Entry ${ln.storageEntryId}: only ${entry.remainingCartonCount} carton(s) remaining`,
            })
            return
          }
          const w = Number(ln.billedWeightKg)
          if (!(w > 0) || !Number.isFinite(w)) {
            res.status(400).json({ error: `billedWeightKg must be positive for entry ${ln.storageEntryId}` })
            return
          }
        }

        const full = await persistDraftInvoice(models, clientId, b.invoiceDate, resolved.lines)
        res.status(201).json(invoiceToResponse(full))
      } catch (e) {
        next(e)
      }
    },

    create: async (req: Request, res: Response, next: NextFunction) => {
      try {
        const b = req.body ?? {}
        const clientId = Number(b.clientId)
        if (!Number.isInteger(clientId) || clientId < 1) {
          res.status(400).json({ error: 'clientId must be a positive integer' })
          return
        }

        if (typeof b.invoiceDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(b.invoiceDate)) {
          res.status(400).json({ error: 'invoiceDate is required (YYYY-MM-DD)' })
          return
        }

        const lines = parseLines(b)
        if (!lines) {
          res.status(400).json({ error: 'lines must be a non-empty array of { storageEntryId, cartonCountOut, billedWeightKg }' })
          return
        }

        const client = await models.Client.findByPk(clientId)
        if (!client) {
          res.status(404).json({ error: 'Client not found' })
          return
        }

        const seen = new Set<number>()
        for (const ln of lines) {
          if (seen.has(ln.storageEntryId)) {
            res.status(400).json({ error: `Duplicate storageEntryId ${ln.storageEntryId} in lines` })
            return
          }
          seen.add(ln.storageEntryId)
        }

        for (const ln of lines) {
          const entry = await models.StorageEntry.findByPk(ln.storageEntryId)
          if (!entry) {
            res.status(400).json({ error: `Storage entry ${ln.storageEntryId} not found` })
            return
          }
          if (entry.clientId !== clientId) {
            res.status(400).json({ error: `Entry ${ln.storageEntryId} does not belong to this client` })
            return
          }
          if (entry.exitDate != null) {
            res.status(400).json({ error: `Entry ${ln.storageEntryId} is already exited` })
            return
          }
          if (entry.remainingCartonCount < ln.cartonCountOut) {
            res.status(400).json({
              error: `Entry ${ln.storageEntryId}: only ${entry.remainingCartonCount} carton(s) remaining`,
            })
            return
          }
          const w = typeof ln.billedWeightKg === 'string' ? Number(ln.billedWeightKg) : ln.billedWeightKg
          if (!(w > 0) || !Number.isFinite(w)) {
            res.status(400).json({ error: `billedWeightKg must be positive for entry ${ln.storageEntryId}` })
            return
          }
        }

        const full = await persistDraftInvoice(models, clientId, b.invoiceDate, lines)
        res.status(201).json(invoiceToResponse(full))
      } catch (e) {
        next(e)
      }
    },

    validate: async (req: Request, res: Response, next: NextFunction) => {
      try {
        const id = Number(req.params.id)
        if (!Number.isInteger(id) || id < 1) {
          res.status(400).json({ error: 'Invalid id' })
          return
        }

        const t = await models.Invoice.sequelize!.transaction()
        try {
          await runValidate(models, id, t)
          await t.commit()
        } catch (err) {
          await t.rollback()
          throw err
        }

        const full = await loadInvoiceFull(models, id)
        if (!full) {
          res.status(404).json({ error: 'Invoice not found' })
          return
        }
        res.json(invoiceToResponse(full))
      } catch (e) {
        if (e instanceof Error) {
          res.status(400).json({ error: e.message })
          return
        }
        next(e)
      }
    },

    remove: async (req: Request, res: Response, next: NextFunction) => {
      try {
        const id = Number(req.params.id)
        if (!Number.isInteger(id) || id < 1) {
          res.status(400).json({ error: 'Invalid id' })
          return
        }
        const inv = await models.Invoice.findByPk(id)
        if (!inv) {
          res.status(404).json({ error: 'Invoice not found' })
          return
        }
        if (inv.status !== 'DRAFT') {
          res.status(400).json({ error: 'Only draft invoices can be deleted' })
          return
        }
        await inv.destroy()
        res.status(204).send()
      } catch (e) {
        next(e)
      }
    },
  }
}
