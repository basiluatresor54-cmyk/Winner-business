-- Mot de passe oublié : code de secours du patron + demandes des membres au patron
create table if not exists private.pw_codes(
  user_id uuid primary key references auth.users(id) on delete cascade,
  code_hash text not null, created_at timestamptz not null default now(), tries int not null default 0, locked_until timestamptz);
create table if not exists private.pw_requests(
  id bigserial primary key, shop_id uuid not null, user_id uuid not null,
  created_at timestamptz not null default now(), done_at timestamptz);
create index if not exists pw_requests_open on private.pw_requests(shop_id) where done_at is null;
create table if not exists private.pw_tries(k text not null, at timestamptz not null default now());
create index if not exists pw_tries_k on private.pw_tries(k, at);

-- Le patron crée (ou remplace) son code de secours : montré une seule fois, gardé chiffré
create or replace function public.owner_new_recovery_code() returns text
language plpgsql security definer set search_path = '' as $$
declare u uuid := (select auth.uid()); a text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; b bytea := extensions.gen_random_bytes(10); c text := ''; i int;
begin
  if u is null then raise exception 'Connectez-vous'; end if;
  if not exists (select 1 from public.members m where m.user_id = u and m.role = 'proprietaire') then raise exception 'Réservé au patron'; end if;
  for i in 0..9 loop c := c || substr(a, (get_byte(b, i) % 32) + 1, 1); end loop;
  insert into private.pw_codes(user_id, code_hash) values (u, extensions.crypt(c, extensions.gen_salt('bf')))
    on conflict (user_id) do update set code_hash = excluded.code_hash, created_at = now(), tries = 0, locked_until = null;
  return substr(c, 1, 5) || '-' || substr(c, 6, 5);
end $$;

create or replace function public.owner_recovery_code_date() returns timestamptz
language sql stable security definer set search_path = '' as $$
  select created_at from private.pw_codes where user_id = (select auth.uid()) $$;

-- Sans connexion : le patron change son mot de passe avec son numéro + son code de secours
create or replace function public.pw_recover(p_phone text, p_code text, p_password text) returns text
language plpgsql security definer set search_path = '' as $$
declare d text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'); c text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  u uuid; r private.pw_codes%rowtype;
begin
  delete from private.pw_tries where at < now() - interval '1 day';
  if (select count(*) from private.pw_tries where k = 'c:' || d and at > now() - interval '10 minutes') >= 8
     or (select count(*) from private.pw_tries where k like 'c:%' and at > now() - interval '1 minute') >= 60 then
    return 'many'; end if;
  if char_length(coalesce(p_password, '')) < 6 or char_length(p_password) > 72 then return 'short'; end if;
  -- (pas d'exception ci-dessous : les essais ratés doivent rester comptés)
  insert into private.pw_tries(k) values ('c:' || d);
  select id into u from auth.users where email = d || '@tel.stock-livreurs.app';
  if u is null then return 'bad'; end if;
  select * into r from private.pw_codes where user_id = u for update;
  if not found then return 'bad'; end if;
  if r.locked_until > now() then return 'locked'; end if;
  if extensions.crypt(c, r.code_hash) <> r.code_hash then
    update private.pw_codes set tries = tries + 1, locked_until = case when tries + 1 >= 5 then now() + interval '1 hour' end where user_id = u;
    return 'bad'; end if;
  update auth.users set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf')), updated_at = now() where id = u;
  delete from private.pw_codes where user_id = u; -- un code ne sert qu'une fois
  return 'ok';
end $$;

-- Sans connexion : un membre (gérant, vendeur, livreur) demande un nouveau mot de passe à son patron
create or replace function public.pw_request(p_phone text) returns void
language plpgsql security definer set search_path = '' as $$
declare d text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'); u uuid;
begin
  delete from private.pw_tries where at < now() - interval '1 day';
  if char_length(d) < 8 or (select count(*) from private.pw_tries where k = 'r:' || d and at > now() - interval '10 minutes') >= 3
     or (select count(*) from private.pw_tries where k like 'r:%' and at > now() - interval '1 hour') >= 300 then return; end if;
  insert into private.pw_tries(k) values ('r:' || d);
  select id into u from auth.users where email = d || '@tel.stock-livreurs.app';
  if u is null then return; end if;
  insert into private.pw_requests(shop_id, user_id)
    select m.shop_id, m.user_id from public.members m
     where m.user_id = u and m.role in ('gerant', 'vendeur', 'livreur')
       and not exists (select 1 from private.pw_requests q where q.shop_id = m.shop_id and q.user_id = u and q.done_at is null and q.created_at > now() - interval '3 days');
end $$;

-- Le patron voit les demandes de son équipe
create or replace function public.owner_pw_requests(p_shop uuid)
returns table(user_id uuid, display_name text, phone text, role text, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if private.my_role(p_shop) is distinct from 'proprietaire' then return; end if;
  return query select distinct on (q.user_id) q.user_id, m.display_name, m.phone, m.role, q.created_at
    from private.pw_requests q join public.members m on m.shop_id = q.shop_id and m.user_id = q.user_id
   where q.shop_id = p_shop and q.done_at is null and q.created_at > now() - interval '3 days'
   order by q.user_id, q.created_at desc;
end $$;

create or replace function public.owner_pw_request_done(p_shop uuid, p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if private.my_role(p_shop) is distinct from 'proprietaire' then raise exception 'Réservé au propriétaire'; end if;
  update private.pw_requests set done_at = now() where shop_id = p_shop and user_id = p_user and done_at is null;
end $$;

revoke all on function public.owner_new_recovery_code(), public.owner_recovery_code_date(), public.pw_recover(text, text, text), public.pw_request(text),
  public.owner_pw_requests(uuid), public.owner_pw_request_done(uuid, uuid) from public, anon;
grant execute on function public.pw_recover(text, text, text), public.pw_request(text) to anon, authenticated;
grant execute on function public.owner_new_recovery_code(), public.owner_recovery_code_date(), public.owner_pw_requests(uuid), public.owner_pw_request_done(uuid, uuid) to authenticated;
