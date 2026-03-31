import type { Request, Response, NextFunction } from 'express'
import { Op } from 'sequelize'
import {
  insertAccountingTransaction,
  generateAccountingTransactionRef,
} from '../lib/accountingInsert.js'
import { runBankStatementOcr } from '../lib/bankStatementOcr.js'
import { parseStatementFromOcrTextWithMeta } from '../lib/parseBankStatementText.js'
import type { AppModels } from '../models/index.js'

export function createAccountingController(models: AppModels) {
  return {
    listCategories: async (_req: Request, res: Response, next: NextFunction) => {
      try {
        const rows = await models.AccountingCategory.findAll({
          order: [['num', 'ASC']],
        })
        res.json(rows)
      } catch (e) {
        next(e)
      }
    },

    listTransactions: async (req: Request, res: Response, next: NextFunction) => {
      try {
        const from = req.query.from
        const to = req.query.to
        const fromOk = typeof from === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(from)
        const toOk = typeof to === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(to)
        let dateCond: { [Op.between]?: [string, string]; [Op.gte]?: string; [Op.lte]?: string } | undefined
        if (fromOk && toOk) {
          dateCond = { [Op.between]: [from, to] }
        } else if (fromOk) {
          dateCond = { [Op.gte]: from }
        } else if (toOk) {
          dateCond = { [Op.lte]: to }
        }
        const rows = await models.AccountingTransaction.findAll({
          where: dateCond ? { transactionDate: dateCond } : undefined,
          order: [
            ['transactionDate', 'DESC'],
            ['id', 'DESC'],
          ],
        })
        res.json(rows)
      } catch (e) {
        next(e)
      }
    },

    createTransaction: async (req: Request, res: Response, next: NextFunction) => {
      try {
        const b = req.body ?? {}
        const result = await insertAccountingTransaction(models, {
          transactionRef: b.transactionRef,
          transactionDate: b.transactionDate,
          description: b.description,
          amount: b.amount,
          recipientNumber: b.recipientNumber,
          direction: b.direction,
          categoryNum: b.categoryNum,
          weightKg: b.weightKg,
          unitPrice: b.unitPrice,
        })
        if (!result.ok) {
          const msg = result.error
          if (msg.includes('déjà utilisé')) {
            res.status(409).json({ error: msg })
            return
          }
          res.status(400).json({ error: msg })
          return
        }
        res.status(201).json(result.row)
      } catch (e) {
        next(e)
      }
    },

    /**
     * POST multipart : champ `file` = capture JPEG/PNG/WebP du relevé.
     * Réponse : lignes proposées (à relire avant enregistrement).
     */
    ocrPreview: async (req: Request, res: Response, next: NextFunction) => {
      try {
        const file = req.file
        if (!file?.buffer?.length) {
          res.status(400).json({ error: 'Fichier image requis (JPEG, PNG ou WebP, max 12 Mo)' })
          return
        }
        const { text } = await runBankStatementOcr(file.buffer)
        const { lines, format } = parseStatementFromOcrTextWithMeta(text)
        const hintNone =
          'Aucune ligne reconnue : nettoyez la photo, évitez le flou, ou saisissez à la main. Pour une capture type Banque Populaire (MRU), chaque opération doit afficher « Trs id: … ». Sinon, utilisez une ligne par écriture : date JJ/MM/AAAA … montant en fin de ligne.'
        res.json({
          lines,
          format,
          rawTextPreview: text.length > 2500 ? `${text.slice(0, 2500)}…` : text,
          hint:
            lines.length === 0
              ? hintNone
              : format === 'bpm'
                ? 'Format relevé BPM (MRU) détecté : montant Dr/Cr, date, catégorie, Trs id. Vérifiez chaque ligne avant enregistrement.'
                : undefined,
        })
      } catch (e) {
        next(e)
      }
    },

    /**
     * Body : { lines: CreateAccountingInput[] }
     */
    batchCreateTransactions: async (req: Request, res: Response, next: NextFunction) => {
      try {
        const raw = req.body?.lines
        if (!Array.isArray(raw) || raw.length === 0) {
          res.status(400).json({ error: 'lines doit être un tableau non vide' })
          return
        }
        if (raw.length > 200) {
          res.status(400).json({ error: 'Maximum 200 lignes par import' })
          return
        }

        const created: unknown[] = []
        const errors: { index: number; error: string }[] = []

        for (let i = 0; i < raw.length; i++) {
          const ln = raw[i]
          if (ln == null || typeof ln !== 'object') {
            errors.push({ index: i, error: 'Ligne invalide' })
            continue
          }
          const o = ln as Record<string, unknown>
          const ref =
            typeof o.transactionRef === 'string' && o.transactionRef.trim()
              ? o.transactionRef.trim()
              : generateAccountingTransactionRef()

          const result = await insertAccountingTransaction(models, {
            transactionRef: ref,
            transactionDate: o.transactionDate as string,
            description: o.description as string | null | undefined,
            amount: o.amount as number | string,
            recipientNumber: o.recipientNumber as string | null | undefined,
            direction: String(o.direction ?? ''),
            categoryNum: Number(o.categoryNum),
            weightKg: o.weightKg as string | number | null | undefined,
            unitPrice: o.unitPrice as string | number | null | undefined,
          })

          if (!result.ok) {
            errors.push({ index: i, error: result.error })
            continue
          }
          created.push(result.row)
        }

        res.status(errors.length === 0 ? 201 : 207).json({
          createdCount: created.length,
          errorCount: errors.length,
          created,
          errors,
        })
      } catch (e) {
        next(e)
      }
    },
  }
}
