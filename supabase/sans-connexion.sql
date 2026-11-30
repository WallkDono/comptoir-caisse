-- Mode SANS CONNEXION (provisoire).
-- À lancer dans Supabase > SQL Editor APRÈS schema.sql, avec login: false dans app/config.js.
-- Attention : toute personne qui a l'adresse du projet et la clé publishable
-- (visibles dans le dépôt public) peut alors lire et modifier les données de la caisse.
-- Les tickets et clôtures restent impossibles à supprimer.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.docs to anon, authenticated;
grant select, update, delete on public.profiles to authenticated;
grant execute on all functions in schema public to anon, authenticated;

drop policy if exists "docs ouvert" on public.docs;
create policy "docs ouvert" on public.docs for all to anon, authenticated
  using (true) with check (true);
drop policy if exists "docs pas de suppression" on public.docs;
create policy "docs pas de suppression" on public.docs as restrictive for delete
  to anon, authenticated using (col not in ('tickets','closures'));

-- Pour revenir aux comptes : mettre login: true dans app/config.js, puis lancer :
-- drop policy "docs ouvert" on public.docs;
-- drop policy "docs pas de suppression" on public.docs;
-- revoke all on public.docs from anon;
