begin;
create table public.salon_settings(id int primary key check(id=1), version bigint not null default 0, rev int not null default 0, config jsonb);
insert into public.salon_settings(id) values (1);
create table public.salon_bookings(ref text primary key, record jsonb not null);
create table public.salon_limits(k text primary key, hits int, until_ms bigint);
alter table public.salon_settings enable row level security;
alter table public.salon_bookings enable row level security;
alter table public.salon_limits enable row level security;
revoke all on public.salon_settings, public.salon_bookings, public.salon_limits from anon, authenticated, public;
grant select, insert, update, delete on public.salon_settings, public.salon_bookings, public.salon_limits to service_role;
create function public.salon_read() returns jsonb language sql stable security invoker set search_path='' as $$
 select to_jsonb(s)||jsonb_build_object('bookings',coalesce((select jsonb_agg(record order by (record->>'created')::bigint desc) from public.salon_bookings),'[]'::jsonb)) from public.salon_settings s where id=1;
$$;
-- The version update locks the calendar. Concurrent writers must re-read and re-evaluate capacity.
create function public.salon_write(expected bigint,payload jsonb) returns boolean language plpgsql security invoker set search_path='' as $$
begin
 update public.salon_settings set version=version+1, rev=(payload->>'rev')::int,config=payload->'config' where id=1 and version=expected;
 if not found then return false; end if;
 insert into public.salon_bookings as b(ref,record) select v->>'ref',v from jsonb_array_elements(payload->'bookings') v
 on conflict(ref) do update set record=excluded.record where b.record is distinct from excluded.record;
 return true;
end;
$$;
create function public.salon_rate(bucket text,expires bigint) returns int language plpgsql security invoker set search_path='' as $$
declare total int;
begin
 delete from public.salon_limits where until_ms<extract(epoch from now())*1000;
 insert into public.salon_limits as l values(bucket,1,expires) on conflict(k) do update set hits=l.hits+1 returning hits into total;
 return total;
end;
$$;
revoke execute on function public.salon_read(), public.salon_write(bigint,jsonb), public.salon_rate(text,bigint) from public,anon,authenticated;
grant execute on function public.salon_read(), public.salon_write(bigint,jsonb), public.salon_rate(text,bigint) to service_role;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('salon-images','salon-images',false,4000000,array['image/webp']);
commit;
