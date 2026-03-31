import { Router } from 'express'
import multer from 'multer'
import { createAccountingController } from '../controllers/accountingController.js'
import type { AppModels } from '../models/index.js'

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 12 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)
    cb(null, ok)
  },
})

export function createAccountingRoutes(models: AppModels) {
  const router = Router()
  const c = createAccountingController(models)
  router.get('/categories', c.listCategories)
  router.get('/transactions', c.listTransactions)
  router.post('/transactions', c.createTransaction)
  router.post('/transactions/batch', c.batchCreateTransactions)
  router.post('/import/ocr-preview', upload.single('file'), c.ocrPreview)
  return router
}
