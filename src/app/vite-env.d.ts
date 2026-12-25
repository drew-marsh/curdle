/// <reference types="vite/client" />

interface ImportMetaEnv {
  // which game this build is, set in vite.config.ts
  readonly VITE_STRATEGY: 'curdle' | 'hurdle'
  // where each game is hosted, so they can link to each other. optional: set
  // them when building
  readonly VITE_CURDLE_URL?: string
  readonly VITE_HURDLE_URL?: string
}
