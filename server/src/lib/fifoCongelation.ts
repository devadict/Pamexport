import { Op } from 'sequelize'
import type { AppModels } from '../models/index.js'
import type { FrozenSpecies } from '../models/enums.js'

export type FifoCongelationLine = {
  storageEntryId: number
  cartonCountOut: number
  billedWeightKg: string
}

/** Répartit le poids total (kg) au prorata du nombre de cartons par ligne ; dernière ligne absorbe l’écart d’arrondi. */
export function prorateBilledWeightKg(totalKg: number, cartonPerLine: number[]): string[] {
  const n = cartonPerLine.length
  if (n === 0) return []
  const sumC = cartonPerLine.reduce((a, b) => a + b, 0)
  if (sumC <= 0) return []

  const out: string[] = []
  let sumAllocated = 0
  for (let i = 0; i < n; i++) {
    if (i === n - 1) {
      const last = Math.round((totalKg - sumAllocated) * 1000) / 1000
      out.push(String(last))
    } else {
      const raw = (totalKg * cartonPerLine[i]!) / sumC
      const rounded = Math.round(raw * 1000) / 1000
      out.push(String(rounded))
      sumAllocated += rounded
    }
  }
  return out
}

export async function resolveFifoCongelationLines(
  models: AppModels,
  clientId: number,
  frozenSpecies: FrozenSpecies,
  cartonCountOut: number,
  totalBilledKg: number,
): Promise<{ ok: true; lines: FifoCongelationLine[] } | { ok: false; error: string }> {
  if (!(totalBilledKg > 0) || !Number.isFinite(totalBilledKg)) {
    return { ok: false, error: 'billedWeightKg (total) must be a positive number' }
  }

  const entries = await models.StorageEntry.findAll({
    where: {
      clientId,
      serviceType: 'CONGELATION',
      frozenSpecies,
      exitDate: null,
      remainingCartonCount: { [Op.gt]: 0 },
    },
    order: [
      ['entryDate', 'ASC'],
      ['id', 'ASC'],
    ],
  })

  let need = cartonCountOut
  const chunks: { storageEntryId: number; cartonCountOut: number }[] = []

  for (const e of entries) {
    if (need <= 0) break
    const take = Math.min(e.remainingCartonCount, need)
    if (take > 0) {
      chunks.push({ storageEntryId: e.id, cartonCountOut: take })
      need -= take
    }
  }

  if (need > 0) {
    const available = cartonCountOut - need
    return {
      ok: false,
      error: `Stock congélation insuffisant pour cette espèce : ${available} carton(s) disponible(s), ${cartonCountOut} demandé(s).`,
    }
  }

  const cartonsPerLine = chunks.map((c) => c.cartonCountOut)
  const weights = prorateBilledWeightKg(totalBilledKg, cartonsPerLine)
  const lines: FifoCongelationLine[] = chunks.map((c, i) => ({
    storageEntryId: c.storageEntryId,
    cartonCountOut: c.cartonCountOut,
    billedWeightKg: weights[i]!,
  }))

  return { ok: true, lines }
}
