// src/components/admin/AdminContext.tsx
// Contexto compartilhado e 100% tipado da Central de Comando (/admin).
// Os tipos são inferidos automaticamente do retorno de `useAdminState()`,
// garantindo segurança de tipos em todas as 11 abas carregadas via React.lazy().

import { createContext, useContext } from 'react'
import type { useAdminState } from './useAdminState'

export type AdminContextValue = ReturnType<typeof useAdminState>

export const AdminContext = createContext<AdminContextValue | null>(null)

/**
 * Hook utilizado pelas abas em `src/components/admin/tabs/` para acessar
 * o estado e as funções compartilhadas do `AdminDashboard`.
 */
export function useAdmin(): AdminContextValue {
  const ctx = useContext(AdminContext)
  if (!ctx) {
    throw new Error('useAdmin deve ser usado dentro de <AdminContext.Provider>.')
  }
  return ctx
}
