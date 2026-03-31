import { onMounted, ref } from 'vue'
import { listStorageEntries } from '../api/storageEntries.js'
import type { StorageEntryRow } from '../types/models.js'

export function useStorageEntries(initial?: { active?: boolean }) {
  const entries = ref<StorageEntryRow[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)
  const onlyActive = ref(initial?.active ?? true)

  async function load() {
    loading.value = true
    error.value = null
    try {
      entries.value = await listStorageEntries({
        active: onlyActive.value ? true : undefined,
      })
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Erreur de chargement'
      entries.value = []
    } finally {
      loading.value = false
    }
  }

  onMounted(load)

  return { entries, loading, error, onlyActive, load }
}
