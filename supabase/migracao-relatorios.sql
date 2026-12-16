-- Relatórios: listas separadas de itens, cada uma com nome próprio.
-- Os itens que já existem ficam no relatório "Inventário principal".
create table if not exists public.relatorios (
  id uuid primary key,
  nome text not null check (length(trim(nome)) > 0),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  excluido_em timestamptz
);
insert into public.relatorios (id, nome)
values ('00000000-0000-4000-8000-300000000001', 'Inventário principal')
on conflict (id) do nothing;

alter table public.itens add column if not exists relatorio_id uuid not null
  default '00000000-0000-4000-8000-300000000001' references public.relatorios(id);
create index if not exists itens_relatorio_idx on public.itens(relatorio_id);

alter table public.relatorios enable row level security;
drop policy if exists "aprovados_tudo" on public.relatorios;
create policy "aprovados_tudo" on public.relatorios for all to authenticated
  using (public.aprovado()) with check (public.aprovado());

notify pgrst, 'reload schema';
