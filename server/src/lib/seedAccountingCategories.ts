import { ACCOUNTING_CATEGORIES_SEED } from '../data/accountingCategoriesSeed.js'
import type { AppModels } from '../models/index.js'

export async function seedAccountingCategoriesIfEmpty(models: AppModels): Promise<void> {
  const n = await models.AccountingCategory.count()
  if (n > 0) return
  await models.AccountingCategory.bulkCreate(ACCOUNTING_CATEGORIES_SEED)
}
