/// <reference types="vite/client" />

/** Commit et date de la version en ligne. */
declare const __VERSION__: string

interface ImportMetaEnv {
  readonly VITE_PEER_HOST?: string
  readonly VITE_PEER_PORT?: string
  readonly VITE_PEER_PATH?: string
  readonly VITE_PEER_SECURE?: string
}
