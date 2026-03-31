/**
 * Estime kg/carton à partir de la pesée initiale, puis le kg restant via les cartons restants.
 * Hypothèse : répartition uniforme du poids total sur les cartons du lot.
 */
export function derivedWeightFromFields(input: {
  weightKg: string | number
  cartonCount: number
  remainingCartonCount: number
}): { weightKgPerCarton: string; remainingWeightKg: string } {
  const raw =
    typeof input.weightKg === 'string'
      ? input.weightKg.trim().replace(',', '.')
      : String(input.weightKg)
  const total = Number(raw)
  const cc = input.cartonCount
  const rem = Math.max(0, Math.min(Math.floor(input.remainingCartonCount), cc))

  if (!Number.isFinite(total) || total < 0 || !Number.isInteger(cc) || cc < 1) {
    return { weightKgPerCarton: '0.000', remainingWeightKg: '0.000' }
  }

  const perCarton = total / cc
  const remaining = perCarton * rem
  const r3 = (x: number) => (Math.round(x * 1000) / 1000).toFixed(3)

  return {
    weightKgPerCarton: r3(perCarton),
    remainingWeightKg: r3(remaining),
  }
}

export function attachDerivedWeightsToPlainStorageEntry(
  entry: Record<string, unknown> | null | undefined,
): Record<string, unknown> | null | undefined {
  if (!entry || typeof entry !== 'object') return entry
  const w = entry.weightKg
  const cc = Number(entry.cartonCount)
  const rem = Number(entry.remainingCartonCount)
  if (w == null || !Number.isInteger(cc) || cc < 1 || !Number.isFinite(rem)) {
    return { ...entry, weightKgPerCarton: '0.000', remainingWeightKg: '0.000' }
  }
  const d = derivedWeightFromFields({
    weightKg: w as string | number,
    cartonCount: cc,
    remainingCartonCount: rem,
  })
  return { ...entry, ...d }
}

export function attachDerivedWeightsToInvoicePlain(
  inv: Record<string, unknown>,
): Record<string, unknown> {
  const lines = inv.lines
  if (!Array.isArray(lines)) return inv
  const newLines = lines.map((ln) => {
    if (ln && typeof ln === 'object' && 'storageEntry' in ln) {
      const o = ln as Record<string, unknown>
      const se = o.storageEntry
      if (se && typeof se === 'object') {
        return {
          ...o,
          storageEntry: attachDerivedWeightsToPlainStorageEntry(
            se as Record<string, unknown>,
          ),
        }
      }
    }
    return ln
  })
  return { ...inv, lines: newLines }
}
