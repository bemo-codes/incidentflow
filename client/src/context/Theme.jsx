import { createContext, useEffect, useState } from 'react'
export const Theme = createContext()
function initialTheme() {
  try {
    return window.localStorage?.getItem('appearance') || 'dark'
  } catch {
    return 'dark'
  }
}

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(initialTheme)
  useEffect(() => {
    const light = window.matchMedia?.('(prefers-color-scheme: light)')
    function apply() {
      document.documentElement.dataset.theme = theme === 'system' ? light?.matches ? 'light' : 'dark' : theme
    }
    apply()
    try {
      window.localStorage?.setItem('appearance', theme)
    } catch {
      // Keep the selected theme in React state when persistence is blocked.
    }
    light?.addEventListener('change', apply)
    return () => light?.removeEventListener('change', apply)
  }, [theme])
  return <Theme.Provider value={{ theme, setTheme }}>{children}</Theme.Provider>
}
