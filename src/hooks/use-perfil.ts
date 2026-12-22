// src/hooks/use-perfil.ts
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export function usePerfil() {
  const [perfil, setPerfil] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function carregarPerfil(userId: string | undefined) {
      if (!userId) {
        if (mounted) {
          setPerfil(null);
          setIsAuthenticated(false);
          setLoading(false);
        }
        return;
      }

      if (mounted) setIsAuthenticated(true);

      const { data, error } = await supabase
        .from('consultores')
        .select('perfil, status_ativo')
        .eq('id', userId)
        .maybeSingle();

      if (mounted) {
        if (!error && data && data.status_ativo !== false) {
          setPerfil(data.perfil || 'consultor');
        } else {
          setPerfil('consultor');
        }
        setLoading(false);
      }
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      carregarPerfil(session?.user?.id);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      carregarPerfil(session?.user?.id);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Em modo DEV local, permite testar a visão exata de consultor via `/?preview=consultor`
  // sem alterar nada no Supabase. Eliminado automaticamente no build de produção.
  const isDevConsultorPreview =
    import.meta.env.DEV &&
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('preview') === 'consultor';

  const effectivePerfil = isDevConsultorPreview ? 'consultor' : perfil;
  const isAdmin = effectivePerfil === 'admin';
  const isFinanceiro = effectivePerfil === 'financeiro';
  const canAccessAdmin = isAdmin || isFinanceiro;

  return {
    perfil: effectivePerfil,
    isAdmin,
    isFinanceiro,
    canAccessAdmin,
    isAuthenticated,
    loading,
  };
}