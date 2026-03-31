import { createWorker } from 'tesseract.js'

/**
 * OCR relevé bancaire (FR + chiffres). Peut être lent (10–60 s selon image).
 */
export async function runBankStatementOcr(imageBuffer: Buffer): Promise<{ text: string }> {
  const worker = await createWorker(['fra', 'eng'], 1, {
    logger: () => {
      /* silencieux en prod */
    },
  })
  try {
    const {
      data: { text },
    } = await worker.recognize(imageBuffer)
    return { text: text ?? '' }
  } finally {
    await worker.terminate()
  }
}
