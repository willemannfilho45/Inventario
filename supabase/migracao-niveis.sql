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
