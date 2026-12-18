-- Relances des clients + messages + annonces dans l'application (BASILUA TECH)
create table if not exists private.admin_relances(
  id bigserial primary key, shop_id uuid not null, at timestamptz not null default now(), kind text not null default '', note text not null default '');
create index if not exists admin_relances_shop on private.admin_relances(shop_id, at desc);

-- Utilisation réelle de chaque boutique (pour savoir qui relancer et pourquoi)
create or replace function public.admin_shop_usage()
returns table(shop_id uuid, n_products bigint, n_livreurs bigint, n_ventes bigint, last_sale text, last_move timestamptz, moves_7d bigint,
              owner_last_login timestamptz, last_relance timestamptz, n_relances bigint, owner_is_admin boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'Accès réservé à BASILUA TECH'; end if;
  return query
  select s.id,
    (select count(*) from public.items i where i.shop_id = s.id and i.kind = 'product' and not i.deleted),
    (select count(*) from public.items i where i.shop_id = s.id and i.kind = 'livreur' and not i.deleted),
    (select count(*) from public.items i where i.shop_id = s.id and i.kind = 'move' and not i.deleted and i.data->>'type' in ('vente', 'cmd')),
    (select max(i.data->>'date') from public.items i where i.shop_id = s.id and i.kind = 'move' and not i.deleted and i.data->>'type' in ('vente', 'cmd')),
    (select max(i.updated_at) from public.items i where i.shop_id = s.id and i.kind = 'move'),
    (select count(*) from public.items i where i.shop_id = s.id and i.kind = 'move' and i.updated_at > now() - interval '7 days'),
    (select u.last_sign_in_at from public.members m join auth.users u on u.id = m.user_id where m.shop_id = s.id and m.role = 'proprietaire' order by m.created_at limit 1),
    (select max(r.at) from private.admin_relances r where r.shop_id = s.id),
    (select count(*) from private.admin_relances r where r.shop_id = s.id),
    exists (select 1 from public.members m join public.admins a on a.user_id = m.user_id where m.shop_id = s.id and m.role = 'proprietaire')
  from public.shops s;
end $$;

create or replace function public.admin_mark_relance(p_shop uuid, p_kind text, p_note text default '') returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'Accès réservé à BASILUA TECH'; end if;
  insert into private.admin_relances(shop_id, kind, note) values (p_shop, left(coalesce(p_kind, ''), 40), left(coalesce(p_note, ''), 300));
end $$;

-- Annonces affichées dans l'application
create table if not exists public.app_announcements(
  id uuid primary key default gen_random_uuid(), title text not null, body text not null default '',
  btn_label text not null default '', btn_url text not null default '', target text not null default 'tous',
  starts_at timestamptz not null default now(), ends_at timestamptz, active boolean not null default true, created_at timestamptz not null default now());
alter table public.app_announcements enable row level security;
drop policy if exists ann_read on public.app_announcements;
create policy ann_read on public.app_announcements for select to authenticated
  using (active and starts_at <= now() and (ends_at is null or ends_at > now()));
revoke insert, update, delete on public.app_announcements from anon, authenticated;

create or replace function public.admin_save_announcement(p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare i uuid;
begin
  if not private.is_admin() then raise exception 'Accès réservé à BASILUA TECH'; end if;
  if coalesce(trim(p->>'title'), '') = '' then raise exception 'Titre obligatoire'; end if;
  if coalesce(p->>'btn_url', '') <> '' and p->>'btn_url' !~ '^https://' then raise exception 'Le lien doit commencer par https://'; end if;
  insert into public.app_announcements(title, body, btn_label, btn_url, target, ends_at)
    values (left(p->>'title', 80), left(coalesce(p->>'body', ''), 400), left(coalesce(p->>'btn_label', ''), 30), left(coalesce(p->>'btn_url', ''), 300),
            case when p->>'target' in ('tous', 'essai', 'actif') then p->>'target' else 'tous' end,
            case when coalesce(p->>'days', '') ~ '^\d+$' then now() + make_interval(days => least((p->>'days')::int, 90)) end)
    returning id into i;
  return i;
end $$;

create or replace function public.admin_list_announcements()
returns setof public.app_announcements language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'Accès réservé à BASILUA TECH'; end if;
  return query select * from public.app_announcements order by created_at desc limit 30;
end $$;

create or replace function public.admin_end_announcement(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'Accès réservé à BASILUA TECH'; end if;
  update public.app_announcements set active = false where id = p_id;
end $$;

revoke all on function public.admin_shop_usage(), public.admin_mark_relance(uuid, text, text), public.admin_save_announcement(jsonb),
  public.admin_list_announcements(), public.admin_end_announcement(uuid) from public, anon;
grant execute on function public.admin_shop_usage(), public.admin_mark_relance(uuid, text, text), public.admin_save_announcement(jsonb),
  public.admin_list_announcements(), public.admin_end_announcement(uuid) to authenticated;
grant select on public.app_announcements to authenticated;
