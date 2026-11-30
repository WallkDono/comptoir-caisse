-- Comptoir caisse : schéma Supabase
-- À coller une seule fois dans Supabase > SQL Editor > New query, puis "Run".
-- Le premier compte créé devient administrateur. Les suivants sont "en attente"
-- jusqu'à ce qu'un administrateur leur donne un rôle dans l'app (Réglages > Équipe).

-- 1. Profils et rôles -------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  email text,
  role text not null default 'pending' check (role in ('pending','serveur','admin')),
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name, email, role)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'name',''), split_part(new.email,'@',1)),
    new.email,
    case when exists (select 1 from public.profiles) then 'pending' else 'admin' end
  );
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Comptes créés avant l'installation du schéma : on leur crée un profil.
-- Le plus ancien devient administrateur s'il n'y en a encore aucun.
insert into public.profiles (id, name, email, role)
select u.id,
       coalesce(nullif(u.raw_user_meta_data->>'name',''), split_part(u.email,'@',1)),
       u.email,
       case when not exists (select 1 from public.profiles where role = 'admin')
             and u.id = (select id from auth.users order by created_at limit 1)
            then 'admin' else 'pending' end
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id);

create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;
create or replace function public.is_member() returns boolean
language sql stable as $$ select coalesce(public.my_role() in ('serveur','admin'), false) $$;
create or replace function public.is_admin() returns boolean
language sql stable as $$ select coalesce(public.my_role() = 'admin', false) $$;

alter table public.profiles enable row level security;
drop policy if exists "profiles lecture" on public.profiles;
create policy "profiles lecture" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_member());
drop policy if exists "profiles admin" on public.profiles;
create policy "profiles admin" on public.profiles for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "profiles suppression" on public.profiles;
create policy "profiles suppression" on public.profiles for delete to authenticated
  using (public.is_admin() and id <> auth.uid());

-- 2. Documents de la caisse --------------------------------------------------
-- Une seule table clé/valeur : col = collection (orders, tickets, bons, stock,
-- closures, printq, session, config, admin), id = identifiant, data = JSON.
create table if not exists public.docs (
  col text not null,
  id text not null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (col, id)
);
create index if not exists docs_ticket_no on public.docs (((data->>'no')::bigint)) where col = 'tickets';

alter table public.docs enable row level security;
-- Lecture : tous les membres.
drop policy if exists "docs lecture" on public.docs;
create policy "docs lecture" on public.docs for select to authenticated
  using (public.is_member());
-- Écriture : membres, sauf la carte (config) et les imprimantes (admin),
-- réservées aux administrateurs.
drop policy if exists "docs ajout" on public.docs;
create policy "docs ajout" on public.docs for insert to authenticated
  with check (public.is_member() and (col not in ('admin','config') or public.is_admin()));
drop policy if exists "docs modif" on public.docs;
create policy "docs modif" on public.docs for update to authenticated
  using (public.is_member() and (col not in ('admin','config') or public.is_admin()))
  with check (public.is_member() and (col not in ('admin','config') or public.is_admin()));
-- Les tickets et clôtures ne s'effacent jamais.
drop policy if exists "docs suppression" on public.docs;
create policy "docs suppression" on public.docs for delete to authenticated
  using (public.is_member() and col not in ('tickets','closures','admin','config'));

-- Fusion partielle d'un document (data = data || patch).
create or replace function public.doc_merge(p_col text, p_id text, patch jsonb) returns void
language plpgsql security invoker set search_path = public as $$
begin
  update public.docs set data = data || patch, updated_at = now() where col = p_col and id = p_id;
  if not found then raise exception 'document introuvable %/%', p_col, p_id using errcode = 'P0002'; end if;
end $$;

-- Un seul poste imprime chaque bon, même avec plusieurs PC allumés.
create or replace function public.claim_print_job(job_id text, device text) returns boolean
language plpgsql security invoker set search_path = public as $$
declare n int;
begin
  update public.docs
     set data = data || jsonb_build_object('status','printing','device',device,'claimedAt',now()),
         updated_at = now()
   where col = 'printq' and id = job_id
     and (data->>'status' = 'pending'
          or (data->>'status' = 'printing' and (data->>'claimedAt')::timestamptz < now() - interval '1 minute'));
  get diagnostics n = row_count;
  return n > 0;
end $$;

grant execute on function public.doc_merge(text,text,jsonb) to authenticated;
grant execute on function public.claim_print_job(text,text) to authenticated;

-- Droits d'accès pour l'API (certains projets Supabase récents ne les donnent plus d'office).
grant usage on schema public to authenticated;
grant select, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.docs to authenticated;
grant execute on function public.my_role() to authenticated;
grant execute on function public.is_member() to authenticated;
grant execute on function public.is_admin() to authenticated;

-- 3. Temps réel ---------------------------------------------------------------
alter table public.docs replica identity full;
do $$ begin
  alter publication supabase_realtime add table public.docs;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.profiles;
exception when duplicate_object then null; end $$;
