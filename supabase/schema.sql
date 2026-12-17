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

-- texto livre quando a categoria escolhida é "Outros"
alter table public.itens add column if not exists categoria_outro text;
-- texto livre quando o setor escolhido é "Outros"
alter table public.itens add column if not exists setor_outro text;
-- relatório (lista) a que o item pertence
alter table public.itens add column if not exists relatorio_id uuid not null
  default '00000000-0000-4000-8000-300000000001' references public.relatorios(id);
create index if not exists itens_relatorio_idx on public.itens(relatorio_id);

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
-- Contas de usuário: qualquer pessoa pode criar conta, mas só acessa os
-- dados depois de APROVADA por um administrador.
-- A primeira conta criada vira administradora automaticamente.
-- ---------------------------------------------------------------------
create table if not exists public.perfis (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  nome text,
  aprovado boolean not null default false,
  admin boolean not null default false,
  criado_em timestamptz not null default now()
);
alter table public.perfis enable row level security;

create or replace function public.aprovado() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select aprovado from public.perfis where id = auth.uid()), false)
$$;

create or replace function public.eh_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select admin and aprovado from public.perfis where id = auth.uid()), false)
$$;

create or replace function public.novo_usuario() returns trigger
language plpgsql security definer set search_path = public as $$
declare primeiro boolean;
begin
  perform pg_advisory_xact_lock(4242);
  primeiro := not exists (select 1 from public.perfis where admin);
  insert into public.perfis (id, email, nome, aprovado, admin)
  values (new.id, new.email, nullif(trim(new.raw_user_meta_data->>'nome'), ''), primeiro, primeiro)
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists ao_criar_usuario on auth.users;
create trigger ao_criar_usuario after insert on auth.users
  for each row execute function public.novo_usuario();

-- contas que já existiam antes deste script
insert into public.perfis (id, email, nome)
select u.id, u.email, u.raw_user_meta_data->>'nome' from auth.users u
on conflict (id) do nothing;
update public.perfis set aprovado = true, admin = true
where id = (select id from public.perfis order by criado_em limit 1)
  and not exists (select 1 from public.perfis where admin);

-- cada um vê o próprio perfil; o administrador vê e altera todos
drop policy if exists "perfis_ver" on public.perfis;
drop policy if exists "perfis_admin_alterar" on public.perfis;
drop policy if exists "perfis_admin_apagar" on public.perfis;
create policy "perfis_ver" on public.perfis for select to authenticated using (id = auth.uid() or public.eh_admin());
create policy "perfis_admin_alterar" on public.perfis for update to authenticated
  using (public.eh_admin()) with check (public.eh_admin());
create policy "perfis_admin_apagar" on public.perfis for delete to authenticated using (public.eh_admin() and id <> auth.uid());

-- ninguém pode tirar o próprio acesso de administrador (evita ficar sem nenhum)
create or replace function public.proteger_admin() returns trigger
language plpgsql as $$
begin
  if old.id = auth.uid() and (not new.admin or not new.aprovado) then
    raise exception 'Você não pode remover o seu próprio acesso.';
  end if;
  return new;
end $$;
drop trigger if exists proteger_admin on public.perfis;
create trigger proteger_admin before update on public.perfis
  for each row execute function public.proteger_admin();


-- ---------------------------------------------------------------------
-- Listas iniciais
-- ---------------------------------------------------------------------
-- (os códigos fixos são os mesmos usados pelo aplicativo)
insert into public.setores (id, nome, ordem) values
  ('00000000-0000-4000-8000-100000000001','Loja',1),
  ('00000000-0000-4000-8000-100000000002','Depósito',2),
  ('00000000-0000-4000-8000-100000000003','Caixa',3),
  ('00000000-0000-4000-8000-100000000004','Escritório',4),
  ('00000000-0000-4000-8000-100000000005','Outros',5)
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
-- Armazenamento das fotos: bucket PRIVADO, acesso só para contas aprovadas
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('fotos', 'fotos', false)
on conflict (id) do update set public = false;

-- =====================================================================
-- Níveis de acesso: administrador, conferente e auditor.
--   administrador: acesso geral
--   conferente:    faz o inventário (cadastra itens, fotos, situação, quantidade, setor...),
--                  mas não altera descrição nem valores de itens já salvos e não exclui
--   auditor:       só visualiza e emite relatórios
-- Pode ser rodado mais de uma vez.

alter table public.perfis add column if not exists papel text;
update public.perfis set papel = case when admin then 'admin' else 'conferente' end where papel is null;
alter table public.perfis alter column papel set default 'auditor';
alter table public.perfis alter column papel set not null;
alter table public.perfis drop constraint if exists perfis_papel_check;
alter table public.perfis add constraint perfis_papel_check check (papel in ('admin', 'conferente', 'auditor'));

-- nível da pessoa logada (nulo se não estiver aprovada)
create or replace function public.papel() returns text
language sql stable security definer set search_path = public as $$
  select papel from public.perfis where id = auth.uid() and aprovado
$$;

create or replace function public.eh_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.papel() = 'admin', false)
$$;

create or replace function public.pode_conferir() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.papel() in ('admin', 'conferente'), false)
$$;

-- primeira conta: administrador; as outras esperam liberação
create or replace function public.novo_usuario() returns trigger
language plpgsql security definer set search_path = public as $$
declare primeiro boolean;
begin
  perform pg_advisory_xact_lock(4242);
  primeiro := not exists (select 1 from public.perfis where papel = 'admin');
  insert into public.perfis (id, email, nome, aprovado, admin, papel)
  values (new.id, new.email, nullif(trim(new.raw_user_meta_data->>'nome'), ''), primeiro, primeiro,
          case when primeiro then 'admin' else 'auditor' end)
  on conflict (id) do nothing;
  return new;
end $$;

-- mantém a coluna antiga "admin" igual ao nível e impede tirar o próprio acesso
create or replace function public.proteger_admin() returns trigger
language plpgsql as $$
begin
  if tg_op = 'UPDATE' and new.papel is not distinct from old.papel and new.admin is distinct from old.admin then
    new.papel := case when new.admin then 'admin' else 'conferente' end; -- versão antiga do app
  end if;
  new.admin := (new.papel = 'admin');
  if tg_op = 'UPDATE' and old.id = auth.uid() and (new.papel <> 'admin' or not new.aprovado) then
    raise exception 'Você não pode remover o seu próprio acesso.';
  end if;
  return new;
end $$;
drop trigger if exists proteger_admin on public.perfis;
create trigger proteger_admin before insert or update on public.perfis
  for each row execute function public.proteger_admin();

-- ---------------------------------------------------------------------
-- Regras de acesso (RLS)
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['setores','categorias','relatorios','itens','fotos','inventarios','conferencias'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "logados_tudo" on public.%I', t);
    execute format('drop policy if exists "aprovados_tudo" on public.%I', t);
    execute format('drop policy if exists "ver" on public.%I', t);
    execute format('drop policy if exists "incluir" on public.%I', t);
    execute format('drop policy if exists "alterar" on public.%I', t);
    execute format('drop policy if exists "apagar" on public.%I', t);
    -- todos os aprovados veem tudo (inclusive o auditor)
    execute format('create policy "ver" on public.%I for select to authenticated using (public.aprovado())', t);
    -- apagar de verdade: só administrador
    execute format('create policy "apagar" on public.%I for delete to authenticated using (public.eh_admin())', t);
    if t in ('itens', 'fotos', 'conferencias') then
      -- inventário: administrador e conferente
      execute format('create policy "incluir" on public.%I for insert to authenticated with check (public.pode_conferir())', t);
      execute format('create policy "alterar" on public.%I for update to authenticated using (public.pode_conferir()) with check (public.pode_conferir())', t);
    else
      -- listas, relatórios e anos de inventário: só administrador
      execute format('create policy "incluir" on public.%I for insert to authenticated with check (public.eh_admin())', t);
      execute format('create policy "alterar" on public.%I for update to authenticated using (public.eh_admin()) with check (public.eh_admin())', t);
    end if;
  end loop;
end $$;

-- conferente não altera descrição, valores nem relatório de item já salvo, e não exclui item
create or replace function public.proteger_item() returns trigger
language plpgsql as $$
begin
  if auth.uid() is not null and not public.eh_admin() and (
       new.descricao is distinct from old.descricao
    or new.valor_contabil is distinct from old.valor_contabil
    or new.valor_mercado is distinct from old.valor_mercado
    or new.relatorio_id is distinct from old.relatorio_id
    or new.excluido_em is distinct from old.excluido_em) then
    raise exception 'Sem permissão: só o administrador altera descrição e valores ou exclui itens.' using errcode = '42501';
  end if;
  return new;
end $$;
drop trigger if exists proteger_item on public.itens;
create trigger proteger_item before update on public.itens
  for each row execute function public.proteger_item();

-- fotos: todos os aprovados veem; administrador e conferente enviam
drop policy if exists "fotos_logados_ler" on storage.objects;
drop policy if exists "fotos_logados_enviar" on storage.objects;
drop policy if exists "fotos_logados_alterar" on storage.objects;
drop policy if exists "fotos_logados_apagar" on storage.objects;
create policy "fotos_logados_ler" on storage.objects for select to authenticated using (bucket_id = 'fotos' and public.aprovado());
create policy "fotos_logados_enviar" on storage.objects for insert to authenticated with check (bucket_id = 'fotos' and public.pode_conferir());
create policy "fotos_logados_alterar" on storage.objects for update to authenticated using (bucket_id = 'fotos' and public.pode_conferir());
create policy "fotos_logados_apagar" on storage.objects for delete to authenticated using (bucket_id = 'fotos' and public.pode_conferir());

notify pgrst, 'reload schema';
