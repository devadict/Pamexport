/// <reference types="vite/client" />

declare module 'vuetify/styles' {}

declare module 'virtual:pwa-register' {
  export function registerSW(options?: { immediate?: boolean }): void
}
