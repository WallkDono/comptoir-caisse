-- Mode SANS CONNEXION (provisoire).
-- À lancer dans Supabase > SQL Editor APRÈS schema.sql, avec login: false dans app/config.js.
-- Attention : toute personne qui a l'adresse du projet et la clé publishable
-- (visibles dans le dépôt public) peut alors lire et modifier les données de la caisse.
-- Les tickets et clôtures restent impossibles à supprimer.
grant usage on schema public to anon;
grant select, insert, update, delete on public.docs to anon;
grant execute on function public.doc_merge(text,text,jsonb) to anon;
grant execute on function public.claim_print_job(text,text) to anon;

drop policy if exists "docs anon lecture" on public.docs;
create policy "docs anon lecture" on public.docs for select to anon using (true);
drop policy if exists "docs anon ajout" on public.docs;
create policy "docs anon ajout" on public.docs for insert to anon with check (true);
drop policy if exists "docs anon modif" on public.docs;
create policy "docs anon modif" on public.docs for update to anon using (true) with check (true);
drop policy if exists "docs anon suppression" on public.docs;
create policy "docs anon suppression" on public.docs for delete to anon
  using (col not in ('tickets','closures'));

-- Pour revenir aux comptes : mettre login: true dans app/config.js, puis lancer :
-- drop policy "docs anon lecture" on public.docs;
-- drop policy "docs anon ajout" on public.docs;
-- drop policy "docs anon modif" on public.docs;
-- drop policy "docs anon suppression" on public.docs;
-- revoke all on public.docs from anon;
