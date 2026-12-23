-- ============================================================================
-- Etapa 5: Chat Flutuante Privado (1-a-1) + Presença Online ("Última vez on")
-- Projeto Supabase: Timesheet Consultor (Engeprice)
-- Seguro para o Plano Free do Supabase (texto <= 500 chars, presença em memória)
-- ============================================================================

-- 1) Adiciona coluna de "última vez online" na tabela de consultores
alter table public.consultores
  add column if not exists last_seen_at timestamptz;

-- 2) Função segura (RPC) para o próprio usuário atualizar seu last_seen_at
create or replace function public.touch_last_seen()
returns void
language sql
security definer
set search_path = public
as $$
  update public.consultores
  set last_seen_at = now()
  where id = auth.uid();
$$;

revoke all on function public.touch_last_seen() from public;
grant execute on function public.touch_last_seen() to authenticated;

-- 3) Tabela leve de mensagens diretas (1-a-1, somente texto)
create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.consultores(id) on delete cascade,
  recipient_id uuid not null references public.consultores(id) on delete cascade,
  content text not null check (char_length(trim(content)) between 1 and 500),
  read_at timestamptz,
  created_at timestamptz not null default now()
);

-- Índices para consultas rápidas de conversa e não lidas
create index if not exists idx_chat_messages_pair_created
  on public.chat_messages (sender_id, recipient_id, created_at desc);

create index if not exists idx_chat_messages_recipient_unread
  on public.chat_messages (recipient_id, read_at)
  where read_at is null;

-- 4) Segurança (Row Level Security — RLS)
alter table public.chat_messages enable row level security;

drop policy if exists "chat_select_own" on public.chat_messages;
create policy "chat_select_own"
  on public.chat_messages
  for select
  to authenticated
  using (auth.uid() = sender_id or auth.uid() = recipient_id);

-- Regra de negócio:
-- - Admins podem enviar mensagem para qualquer consultor/usuário.
-- - Consultores SÓ podem responder para um Admin que já iniciou conversa com eles.
drop policy if exists "chat_insert_admin_or_reply" on public.chat_messages;
create policy "chat_insert_admin_or_reply"
  on public.chat_messages
  for insert
  to authenticated
  with check (
    auth.uid() = sender_id
    and (
      exists (
        select 1
        from public.consultores c
        where c.id = auth.uid()
          and c.perfil = 'admin'
      )
      or exists (
        select 1
        from public.chat_messages m
        join public.consultores a on a.id = m.sender_id
        where a.perfil = 'admin'
          and m.sender_id = recipient_id
          and m.recipient_id = auth.uid()
      )
    )
  );

-- Apenas o destinatário pode marcar a mensagem como lida (read_at)
drop policy if exists "chat_update_read_at" on public.chat_messages;
create policy "chat_update_read_at"
  on public.chat_messages
  for update
  to authenticated
  using (auth.uid() = recipient_id)
  with check (auth.uid() = recipient_id);

-- Permite ao usuário (ex.: Admin Ruan) apagar apenas mensagens de auto-teste
-- enviadas por ele mesmo para ele mesmo, preservando todo o histórico real.
drop policy if exists "chat_delete_self_test" on public.chat_messages;
create policy "chat_delete_self_test"
  on public.chat_messages
  for delete
  to authenticated
  using (auth.uid() = sender_id and auth.uid() = recipient_id);

-- 5) Função segura (RPC) para envio de Bug Report direto à caixa do Ruan (Admin).
-- Permite que qualquer consultor autenticado envie o relato sem abrir o chat geral.
-- Quando o Ruan responder como Admin, a política "chat_insert_admin_or_reply"
-- automaticamente libera o consultor para responder na conversa privada 1-a-1.
create or replace function public.send_bug_report(p_content text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_clean text := trim(coalesce(p_content, ''));
  v_ruan_id constant uuid := '0c8d05f4-79b2-431e-94e4-411968b8d7b2';
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'Usuário não autenticado.';
  end if;

  if char_length(v_clean) < 1 or char_length(v_clean) > 460 then
    raise exception 'A descrição do bug deve ter entre 1 e 460 caracteres.';
  end if;

  insert into public.chat_messages (sender_id, recipient_id, content)
  values (v_uid, v_ruan_id, '🐛 [BUG REPORT] ' || v_clean)
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.send_bug_report(text) from public;
grant execute on function public.send_bug_report(text) to authenticated;

-- 6) Habilita Realtime para entrega instantânea das mensagens (idempotente)
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'chat_messages'
  ) then
    alter publication supabase_realtime add table public.chat_messages;
  end if;
end $$;
