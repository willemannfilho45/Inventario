-- =====================================================================
-- Inventário de Imobilizado - estrutura do banco (Supabase / Postgres)
-- Cole este arquivo inteiro no Supabase: SQL Editor > New query > Run.
-- Pode rodar mais de uma vez sem problema.
-- =====================================================================

create table if not exists public.setores (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  ordem int not null default 0,
  ativo boolean not null default true,
  atualizado_em timestamptz not null default now()
);

create table if not exists public.categorias (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  ordem int not null default 0,
  ativo boolean not null default true,
  atualizado_em timestamptz not null default now()
);

create table if not exists public.itens (
  id uuid primary key,                       -- gerado no celular (permite cadastro sem internet)
  quantidade int not null default 1 check (quantidade >= 1),
  descricao text not null check (length(trim(descricao)) > 0),
  ano_compra int check (ano_compra between 1900 and 2100),
  categoria_id uuid references public.categorias(id),
  setor_id uuid references public.setores(id),
  valor_contabil numeric(14,2),              -- vazio (null) é diferente de 0,00
  valor_mercado numeric(14,2),
  valor_total numeric(16,2) generated always as (quantidade * valor_mercado) stored,
  observacoes text,
  origem text,
  criado_por uuid default auth.uid() references auth.users(id),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  excluido_em timestamptz
);

create table if not exists public.fotos (
  id uuid primary key,
  item_id uuid not null references public.itens(id) on delete cascade,
  caminho text not null,                     -- caminho dentro do bucket "fotos"
  ordem int not null default 0,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  excluido_em timestamptz
);
create index if not exists fotos_item_idx on public.fotos(item_id);

create table if not exists public.inventarios (
  id uuid primary key,
  ano int not null unique check (ano between 1900 and 2100),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table if not exists public.conferencias (
  inventario_id uuid not null references public.inventarios(id) on delete cascade,
  item_id uuid not null references public.itens(id) on delete cascade,
  situacao text not null check (situacao in ('conferido','pendente','nao_encontrado')),
  conferido_por uuid default auth.uid() references auth.users(id),
  atualizado_em timestamptz not null default now(),
  primary key (inventario_id, item_id)
);

-- ---------------------------------------------------------------------
-- Regras de acesso (RLS): somente usuários logados veem e alteram dados
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['setores','categorias','itens','fotos','inventarios','conferencias'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "logados_tudo" on public.%I', t);
    execute format('create policy "logados_tudo" on public.%I for all to authenticated using (true) with check (true)', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- Listas iniciais
-- ---------------------------------------------------------------------
-- (os códigos fixos são os mesmos usados pelo aplicativo)
insert into public.setores (id, nome, ordem) values
  ('00000000-0000-4000-8000-100000000001','Loja',1),
  ('00000000-0000-4000-8000-100000000002','Depósito',2),
  ('00000000-0000-4000-8000-100000000003','Caixa',3),
  ('00000000-0000-4000-8000-100000000004','Escritório',4)
on conflict (id) do nothing;

insert into public.categorias (id, nome, ordem) values
  ('00000000-0000-4000-8000-200000000001','Móveis',1),
  ('00000000-0000-4000-8000-200000000002','Veículos',2),
  ('00000000-0000-4000-8000-200000000003','Informática',3),
  ('00000000-0000-4000-8000-200000000004','Máquinas e equipamentos',4),
  ('00000000-0000-4000-8000-200000000005','Climatização',5),
  ('00000000-0000-4000-8000-200000000006','Outros',6)
on conflict (id) do nothing;

-- O código de cada inventário é derivado do ano (igual em todos os aparelhos)
insert into public.inventarios (id, ano) values
  ('00000000-0000-4000-8000-000000002023', 2023),
  ('00000000-0000-4000-8000-000000002026', 2026)
on conflict (ano) do nothing;

-- ---------------------------------------------------------------------
-- Armazenamento das fotos: bucket PRIVADO, acesso só para logados
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('fotos', 'fotos', false)
on conflict (id) do update set public = false;

drop policy if exists "fotos_logados_ler" on storage.objects;
drop policy if exists "fotos_logados_enviar" on storage.objects;
drop policy if exists "fotos_logados_alterar" on storage.objects;
drop policy if exists "fotos_logados_apagar" on storage.objects;
create policy "fotos_logados_ler" on storage.objects for select to authenticated using (bucket_id = 'fotos');
create policy "fotos_logados_enviar" on storage.objects for insert to authenticated with check (bucket_id = 'fotos');
create policy "fotos_logados_alterar" on storage.objects for update to authenticated using (bucket_id = 'fotos');
create policy "fotos_logados_apagar" on storage.objects for delete to authenticated using (bucket_id = 'fotos');
