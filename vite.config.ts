import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const titles = { curdle: 'Curdle', hurdle: 'Hurdle' }

// curdle and hurdle are separate builds of the same app: --mode hurdle makes
// hurdle, anything else makes curdle
// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const strategy = mode === 'hurdle' ? 'hurdle' : 'curdle'
  return {
    // relative, so a build works at any path that ends in a slash
    base: './',
    build: { outDir: `dist/${strategy}` },
    define: {
      'import.meta.env.VITE_STRATEGY': JSON.stringify(strategy),
      // used in index.html
      'import.meta.env.VITE_TITLE': JSON.stringify(titles[strategy]),
    },
    plugins: [react(), tailwindcss()],
  }
})
