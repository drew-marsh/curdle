import { useEffect, useState } from 'react'

export type Theme = 'light' | 'dark'

// index.html sets the starting theme before first paint, with the same rule:
// the player's saved pick, or else the system's
const storageKey = 'theme'

function systemQuery() {
  return matchMedia('(prefers-color-scheme: dark)')
}

function systemTheme(): Theme {
  return systemQuery().matches ? 'dark' : 'light'
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.classList.contains('dark') ? 'dark' : 'light'
  )

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  // with no pick saved, follow the system as it changes
  useEffect(() => {
    const query = systemQuery()
    function follow() {
      if (!localStorage.getItem(storageKey)) setTheme(systemTheme())
    }
    query.addEventListener('change', follow)
    return () => query.removeEventListener('change', follow)
  }, [])

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    // picking the system's theme goes back to following it
    if (next === systemTheme()) {
      localStorage.removeItem(storageKey)
    } else {
      localStorage.setItem(storageKey, next)
    }
    setTheme(next)
  }

  return { theme, toggleTheme }
}
