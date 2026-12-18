-- Le gérant peut aussi ranger les photos (comme le propriétaire)
drop policy if exists vitrine_insert on storage.objects;
create policy vitrine_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'vitrine' and (select private.my_role(private.path_shop(name))) in ('proprietaire','gerant') and (select private.shop_active(private.path_shop(name))));
drop policy if exists vitrine_select on storage.objects;
create policy vitrine_select on storage.objects for select to authenticated using (
  bucket_id = 'vitrine' and (select private.my_role(private.path_shop(name))) in ('proprietaire','gerant'));
