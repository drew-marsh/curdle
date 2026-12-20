/// <reference types="vite/client" />

interface ImportMetaEnv {
  // validated in vite.config.ts
  readonly VITE_DEFAULT_STRATEGY?: 'curdle' | 'hurdle'
}
