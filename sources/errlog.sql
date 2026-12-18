-- Journal des erreurs de l'application (aucune donnée de client : seulement le message technique)
create table if not exists private.app_errors(
  id bigserial primary key, at timestamptz not null default now(), user_id uuid, shop_id uuid,
  msg text, stack text, view text, build text, ua text);
create index if not exists app_errors_at on private.app_errors(at desc);
create index if not exists app_errors_user on private.app_errors(user_id, at);

create or replace function public.log_client_error(p_shop uuid, p_msg text, p_stack text, p_view text, p_build text, p_ua text) returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := (select auth.uid()); s uuid;
begin
  if u is null or coalesce(p_msg, '') = '' then return; end if;
  if (select count(*) from private.app_errors where user_id = u and at > now() - interval '1 hour') >= 30 then return; end if;
  select m.shop_id into s from public.members m where m.user_id = u and m.shop_id = p_shop;
  insert into private.app_errors(user_id, shop_id, msg, stack, view, build, ua)
    values (u, s, left(p_msg, 300), left(coalesce(p_stack, ''), 1500), left(coalesce(p_view, ''), 40), left(coalesce(p_build, ''), 20), left(coalesce(p_ua, ''), 200));
  delete from private.app_errors where at < now() - interval '30 days';
end $$;

create or replace function public.admin_list_errors()
returns table(at timestamptz, msg text, view text, build text, shop_name text, n bigint, stack text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'Accès réservé à BASILUA TECH'; end if;
  return query select max(e.at), e.msg, e.view, e.build, max(s.name), count(*), max(e.stack)
    from private.app_errors e left join public.shops s on s.id = e.shop_id
   where e.at > now() - interval '14 days'
   group by e.msg, e.view, e.build, e.shop_id order by 1 desc limit 200;
end $$;

revoke all on function public.log_client_error(uuid, text, text, text, text, text), public.admin_list_errors() from public, anon;
grant execute on function public.log_client_error(uuid, text, text, text, text, text), public.admin_list_errors() to authenticated;
