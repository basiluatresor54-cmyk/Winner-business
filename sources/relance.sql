create or replace function public.livreur_seen_relance(p_shop uuid, p_move text)
returns boolean language plpgsql security definer set search_path to '' as $$
declare v_liv text; v_ord text;
begin
  if private.my_role(p_shop) is distinct from 'livreur' then raise exception 'Réservé aux livreurs'; end if;
  v_liv := private.my_livreur_id(p_shop);
  select coalesce(i.data->>'ord', i.id) into v_ord from public.items i
   where i.shop_id = p_shop and i.kind = 'move' and i.id = p_move and not i.deleted and i.data->>'liv' = v_liv;
  if v_ord is null then return false; end if;
  update public.items i set data = i.data || jsonb_build_object('rlSeen', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'))
   where i.shop_id = p_shop and i.kind = 'move' and not i.deleted and i.data->>'liv' = v_liv and i.data ? 'rl'
     and (i.id = p_move or i.data->>'ord' = v_ord);
  return found;
end; $$;
revoke all on function public.livreur_seen_relance(uuid, text) from public, anon;
grant execute on function public.livreur_seen_relance(uuid, text) to authenticated;
