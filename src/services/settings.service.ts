import { getSettings, respond, updateSettings } from '@/services/db'
import type { AppSettings } from '@/types'

export const settingsService = {
  get(): Promise<AppSettings> {
    return respond({ ...getSettings() }, 60)
  },

  update(patch: Partial<AppSettings>): Promise<void> {
    updateSettings(patch)
    return respond(undefined)
  },
}
