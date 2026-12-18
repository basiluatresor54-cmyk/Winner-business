create or replace function public.livreur_contacted(p_shop uuid, p_move text, p_how text)
returns boolean language plpgsql security definer set search_path to '' as $$
declare v_liv text; v_ord text; v_now text := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'); v_how text := case when p_how = 'appel' then 'appel' else 'whatsapp' end;
begin
  if private.my_role(p_shop) is distinct from 'livreur' then raise exception 'Réservé aux livreurs'; end if;
  v_liv := private.my_livreur_id(p_shop);
  select coalesce(i.data->>'ord', i.id) into v_ord from public.items i
   where i.shop_id = p_shop and i.kind = 'move' and i.id = p_move and not i.deleted and i.data->>'liv' = v_liv;
  if v_ord is null then return false; end if;
  update public.items i set data = i.data || jsonb_build_object('ctLast', v_now, 'ctHow', v_how)
        || case when i.data ? 'ct' then '{}'::jsonb else jsonb_build_object('ct', v_now) end
   where i.shop_id = p_shop and i.kind = 'move' and not i.deleted and i.data->>'liv' = v_liv
     and i.data->>'type' = 'vente' and i.data->>'status' in ('attente', 'encours')
     and (i.id = p_move or i.data->>'ord' = v_ord);
  return found;
end; $$;
revoke all on function public.livreur_contacted(uuid, text, text) from public, anon;
grant execute on function public.livreur_contacted(uuid, text, text) to authenticated;
