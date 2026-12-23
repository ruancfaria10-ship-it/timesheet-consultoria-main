// src/hooks/use-theme.ts
// Hook global de alternância Light/Dark sincronizado entre todos os componentes
// (barra lateral externa do Timesheet e barra lateral da Central de Comando).

import { useCallback, useEffect, useState } from 'react'

type Theme = 'light' | 'dark'
const THEME_EVENT = 'ep-theme-change'

function applyThemeToDOM(theme: Theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark')
  document.documentElement.classList.toggle('light', theme === 'light')
  localStorage.setItem('theme', theme)
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>('dark')
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    const stored = localStorage.getItem('theme') as Theme | null
    const initial: Theme =
      stored === 'light' || stored === 'dark'
        ? stored
        : window.matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light'
    setTheme(initial)
    applyThemeToDOM(initial)
    setMounted(true)

    const onThemeChange = (ev: Event) => {
      const next = (ev as CustomEvent<Theme>).detail
      if (next === 'light' || next === 'dark') {
        setTheme(next)
      }
    }
    window.addEventListener(THEME_EVENT, onThemeChange)
    return () => window.removeEventListener(THEME_EVENT, onThemeChange)
  }, [])

  // Nunca dispara CustomEvent dentro de um updater `setTheme(prev => ...)`
  // para evitar o aviso do React de atualizar outro componente durante o render.
  const toggle = useCallback(() => {
    const current: Theme = document.documentElement.classList.contains('dark') ? 'dark' : 'light'
    const next: Theme = current === 'dark' ? 'light' : 'dark'
    applyThemeToDOM(next)
    setTheme(next)
    window.dispatchEvent(new CustomEvent<Theme>(THEME_EVENT, { detail: next }))
  }, [])

  return { theme, mounted, toggle }
}
