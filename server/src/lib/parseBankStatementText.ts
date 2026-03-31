/**
 * Extraction heuristique de lignes type relevé à partir du texte OCR.
 * Formats visés : date JJ/MM/AAAA (ou variantes), montant en fin de ligne (séparateur , ou .).
 */

export type ParsedStatementLine = {
  transactionDate: string
  description: string
  amount: number
  direction: 'ENTREE' | 'SORTIE'
  /** Indication grossière pour l’UI */
  confidence: 'low' | 'medium' | 'high'
  /** Banque Populaire Mauritanie (app) : catégorie = numéro existant en tête de libellé */
  categoryNum?: number | null
  recipientNumber?: string | null
  /** Ex. Trs id BPM — proposé comme numéro de transaction */
  transactionRef?: string | null
}

const DATE_DDMMYY = /(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/

/** Mots-clés crédit / entrée d’argent (insensible à la casse). */
const ENTREE_HINT = /crédit|credit|vir\s+re[cç]u|re[cç]u|salaire|remboursement|\+|dép[oô]t|depot/i

function toIsoDate(d: string, m: string, yRaw: string): string | null {
  const day = Number(d)
  const month = Number(m)
  let year = Number(yRaw)
  if (!Number.isInteger(day) || !Number.isInteger(month)) return null
  if (year < 100) year += 2000
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return null
  const iso = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  return /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso : null
}

function parseFrenchAmountToken(raw: string): number | null {
  const compact = raw.replace(/\s/g, '').replace(',', '.')
  const n = Number(compact)
  if (!Number.isFinite(n) || !(n > 0)) return null
  return n
}

/**
 * Cherche le dernier groupe ressemblant à un montant monétaire en fin de chaîne.
 */
function extractTrailingAmount(line: string): { value: number; negative: boolean; index: number } | null {
  const re =
    /(-?\s*)((?:\d{1,3}(?:\s\d{3})+|\d+)(?:[,.]\d{1,2})?)\s*$/u
  const m = line.match(re)
  if (!m || m.index === undefined) return null
  const neg = Boolean(m[1]?.trim().startsWith('-'))
  const n = parseFrenchAmountToken(m[2]!)
  if (n == null) return null
  return { value: n, negative: neg, index: m.index }
}

function guessDirection(line: string, amountNegative: boolean): 'ENTREE' | 'SORTIE' {
  if (ENTREE_HINT.test(line)) return 'ENTREE'
  if (amountNegative) return 'SORTIE'
  if (/débit|debit|paiement|prélèvement|prelevement|retrait|frais/i.test(line)) return 'SORTIE'
  return 'SORTIE'
}

function parseOneLine(line: string): ParsedStatementLine | null {
  const trimmed = line.trim()
  if (trimmed.length < 10) return null

  const dm = trimmed.match(DATE_DDMMYY)
  if (!dm) return null

  const iso = toIsoDate(dm[1]!, dm[2]!, dm[3]!)
  if (!iso) return null

  const amt = extractTrailingAmount(trimmed)
  if (!amt) return null

  let desc = trimmed.slice(0, amt.index).replace(DATE_DDMMYY, ' ').replace(/\s+/g, ' ').trim()
  if (desc.length < 2) desc = 'Opération relevé'

  const direction = guessDirection(trimmed, amt.negative)
  let confidence: ParsedStatementLine['confidence'] = 'medium'
  if (desc.length > 8 && amt.value >= 1 && amt.value < 1_000_000_000) confidence = 'high'
  if (trimmed.length > 120 || /[^\w\s\d,./+-]/u.test(trimmed)) confidence = 'low'

  return {
    transactionDate: iso,
    description: desc.slice(0, 2000),
    amount: amt.value,
    direction,
    confidence,
  }
}

/** Ignore les lignes type en-tête / solde sans montant final valide. */
function parseClassicStatementFromOcrText(text: string): ParsedStatementLine[] {
  const rawLines = text.split(/\r?\n/)
  const out: ParsedStatementLine[] = []
  const seen = new Set<string>()

  for (const raw of rawLines) {
    const line = raw.trim()
    if (!line) continue
    if (/^(date|solde|libellé|libelle|montant|débit|debit|crédit|credit)/i.test(line)) continue

    const p = parseOneLine(line)
    if (!p) continue

    const key = `${p.transactionDate}|${p.amount}|${p.description.slice(0, 80)}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push(p)
  }

  return out
}

/**
 * Relevé type appli BPM (Mauritanie) : blocs de 4 lignes se terminant par « Trs id: … ».
 * Ligne 1 : … Dr|Cr <montant> MRU · ligne 2 : <ignore> <destinataire> … DD-MM-YY [heure]
 * · ligne 3 : <catégorie> <description> · ligne 4 : Trs id: <id>
 */
function parseBpmMauritanieBlocksFromOcrText(text: string): ParsedStatementLine[] {
  const compact = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0)

  const trsRe = /Trs\s*id:\s*(\d+)/i
  const drCrMru = /\b(Dr|Cr)\s+(\d+(?:[.,]\d+)?)\s*MRU\b/i
  const dateDash = /(\d{1,2})-(\d{1,2})-(\d{2,4})/
  /** Deux groupes de chiffres (1er ignoré, 2e = destinataire) */
  const twoNums = /(\d{4,})\s+(\d{4,})/

  const out: ParsedStatementLine[] = []
  const seenRef = new Set<string>()

  for (let i = 3; i < compact.length; i++) {
    const trsLine = compact[i]!
    const trsM = trsLine.match(trsRe)
    if (!trsM) continue

    const transactionRef = trsM[1]!.trim()
    if (seenRef.has(transactionRef)) continue

    const amountLine = compact[i - 3]!
    const refDateLine = compact[i - 2]!
    const catDescLine = compact[i - 1]!

    const ac = amountLine.match(drCrMru)
    if (!ac) continue

    const drOrCr = ac[1]!.toLowerCase()
    const amount = parseFrenchAmountToken(ac[2]!.replace(/\s/g, ''))
    if (amount == null) continue

    const direction: ParsedStatementLine['direction'] = drOrCr === 'cr' ? 'ENTREE' : 'SORTIE'

    const dm = refDateLine.match(dateDash)
    if (!dm) continue
    const iso = toIsoDate(dm[1]!, dm[2]!, dm[3]!)
    if (!iso) continue

    const numsM = refDateLine.match(twoNums)
    const recipientNumber = numsM?.[2]?.trim() ?? null

    const catM = catDescLine.match(/^\s*(\d{1,4})\s+(.+)$/)
    if (!catM) continue
    const categoryNum = Number(catM[1])
    const description = catM[2]!.trim()
    if (!Number.isInteger(categoryNum) || categoryNum < 1 || description.length < 1) continue

    seenRef.add(transactionRef)
    out.push({
      transactionDate: iso,
      description: description.slice(0, 2000),
      amount,
      direction,
      confidence: 'high',
      categoryNum,
      recipientNumber,
      transactionRef,
    })
  }

  return out
}

export type StatementOcrParseMeta = { lines: ParsedStatementLine[]; format: 'bpm' | 'classic' }

/** OCR relevé : essaie d’abord le format BPM (MRU + Trs id), sinon une ligne = date + montant en fin. */
export function parseStatementFromOcrTextWithMeta(text: string): StatementOcrParseMeta {
  const bpm = parseBpmMauritanieBlocksFromOcrText(text)
  if (bpm.length > 0) return { lines: bpm, format: 'bpm' }
  return { lines: parseClassicStatementFromOcrText(text), format: 'classic' }
}

export function parseStatementFromOcrText(text: string): ParsedStatementLine[] {
  return parseStatementFromOcrTextWithMeta(text).lines
}
