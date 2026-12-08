-- HelloPx — commercial demo booking domain.
-- All privileged writes go through RPCs, which serialize calendar changes with
-- one transaction-scoped advisory lock. This keeps availability, bookings,
-- blocks and settings consistent without coupling them to medical appointments.

begin;

create table public.commercial_demo_bookings (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (length(btrim(full_name)) between 1 and 200),
  specialty text not null check (length(btrim(specialty)) between 1 and 160),
  city_state text not null check (length(btrim(city_state)) between 1 and 240),
  whatsapp text not null check (length(btrim(whatsapp)) between 7 and 32),
  email text not null check (
    length(btrim(email)) between 3 and 320 and
    email ~* '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
  ),
  start_at timestamptz not null,
  end_at timestamptz not null,
  status text not null default 'PENDING' check (status in (
    'PENDING', 'CONFIRMED', 'COMPLETED', 'CONVERTED',
    'NOT_CONVERTED', 'CANCELLED', 'NO_SHOW'
  )),
  google_meet_url text check (
    google_meet_url is null or
    google_meet_url ~ '^https://meet[.]google[.]com/[a-z]{3}-[a-z]{4}-[a-z]{3}([?][A-Za-z0-9._~!$&''()*+,;=:@%/?-]*)?$'
  ),
  internal_notes text,
  privacy_accepted_at timestamptz not null,
  privacy_notice_version text not null check (length(btrim(privacy_notice_version)) between 1 and 40),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint commercial_demo_bookings_valid_range check (start_at < end_at),
  constraint commercial_demo_bookings_confirmed_requires_meet check (status <> 'CONFIRMED' or google_meet_url is not null),
  constraint commercial_demo_bookings_no_active_overlap
    exclude using gist (tstzrange(start_at, end_at, '[)') with &&)
    where (status in ('PENDING', 'CONFIRMED'))
);

create index commercial_demo_bookings_start_idx
  on public.commercial_demo_bookings (start_at desc);
create index commercial_demo_bookings_status_start_idx
  on public.commercial_demo_bookings (status, start_at);

create table public.commercial_demo_availability (
  id uuid primary key default gen_random_uuid(),
  weekday smallint not null check (weekday between 1 and 7),
  start_local time not null,
  end_local time not null,
  is_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint commercial_demo_availability_valid_range check (
    start_local < end_local
    and extract(second from start_local) = 0
    and extract(second from end_local) = 0
  ),
  constraint commercial_demo_availability_unique_window unique (weekday, start_local, end_local)
);
create index commercial_demo_availability_weekday_idx
  on public.commercial_demo_availability (weekday, start_local) where is_enabled;

create table public.commercial_demo_settings (
  singleton boolean primary key default true check (singleton),
  timezone text not null default 'America/Mazatlan',
  duration_minutes integer not null default 30 check (duration_minutes between 5 and 480),
  buffer_minutes integer not null default 0 check (buffer_minutes between 0 and 480),
  minimum_notice_hours integer not null default 24 check (minimum_notice_hours between 0 and 8760),
  maximum_notice_days integer not null default 14 check (maximum_notice_days between 1 and 365),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.commercial_demo_blocks (
  id uuid primary key default gen_random_uuid(),
  start_at timestamptz not null,
  end_at timestamptz not null,
  reason text,
  created_at timestamptz not null default now(),
  constraint commercial_demo_blocks_valid_range check (start_at < end_at)
);
create index commercial_demo_blocks_time_idx
  on public.commercial_demo_blocks (start_at, end_at);

create table public.commercial_demo_email_deliveries (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.commercial_demo_bookings(id) on delete restrict,
  email_type text not null check (email_type in ('BOOKING_RECEIVED', 'BOOKING_CONFIRMED', 'BOOKING_CANCELLED', 'BOOKING_RESCHEDULED', 'BOOKING_ADMIN_NOTIFICATION', 'REMINDER')),
  idempotency_key text not null check (idempotency_key ~ '^[A-Za-z0-9][A-Za-z0-9._:/-]{0,199}$'),
  resend_idempotency_key text not null check (resend_idempotency_key ~ '^commercial-demo/[A-Za-z0-9][A-Za-z0-9._:/-]{0,199}$'),
  attempt_number integer not null check (attempt_number > 0),
  attempt_token uuid not null default gen_random_uuid() unique,
  status text not null default 'PENDING' check (status in ('PENDING', 'SENDING', 'SENT', 'FAILED')),
  provider_message_id text,
  sent_at timestamptz,
  last_error text check (last_error is null or length(last_error) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint commercial_demo_email_deliveries_idempotency_attempt_key unique (idempotency_key, attempt_number)
);
create index commercial_demo_email_deliveries_booking_idx
  on public.commercial_demo_email_deliveries (booking_id, created_at desc);
create unique index commercial_demo_email_deliveries_one_sending_attempt_idx
  on public.commercial_demo_email_deliveries (idempotency_key) where status = 'SENDING';

insert into public.commercial_demo_settings (singleton) values (true);
insert into public.commercial_demo_availability (weekday, start_local, end_local, is_enabled)
select weekday, time '15:00', time '18:00', true from generate_series(1, 5) as weekday;

create or replace function public.commercial_demo_set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger commercial_demo_bookings_updated_at before update on public.commercial_demo_bookings
for each row execute function public.commercial_demo_set_updated_at();
create trigger commercial_demo_availability_updated_at before update on public.commercial_demo_availability
for each row execute function public.commercial_demo_set_updated_at();
create trigger commercial_demo_settings_updated_at before update on public.commercial_demo_settings
for each row execute function public.commercial_demo_set_updated_at();
create trigger commercial_demo_email_deliveries_updated_at before update on public.commercial_demo_email_deliveries
for each row execute function public.commercial_demo_set_updated_at();

alter table public.commercial_demo_bookings enable row level security;
alter table public.commercial_demo_availability enable row level security;
alter table public.commercial_demo_settings enable row level security;
alter table public.commercial_demo_blocks enable row level security;
alter table public.commercial_demo_email_deliveries enable row level security;

revoke all on table public.commercial_demo_bookings,
  public.commercial_demo_availability, public.commercial_demo_settings,
  public.commercial_demo_blocks, public.commercial_demo_email_deliveries
  from public, anon, authenticated, service_role;
grant select on table public.commercial_demo_bookings,
  public.commercial_demo_availability, public.commercial_demo_settings,
  public.commercial_demo_blocks, public.commercial_demo_email_deliveries
  to service_role;

-- Internal helper: caller must hold the shared lock before invoking any write.
create or replace function public.commercial_demo_assert_slot(
  p_start_at timestamptz,
  p_exclude_booking_id uuid default null
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_settings public.commercial_demo_settings%rowtype;
  v_local_start timestamp without time zone;
  v_local_end timestamp without time zone;
  v_local_now timestamp without time zone;
  v_end_at timestamptz;
  v_weekday integer;
begin
  select * into strict v_settings from public.commercial_demo_settings where singleton;
  if p_start_at is null then return jsonb_build_object('ok', false, 'code', 'START_REQUIRED'); end if;
  if not isfinite(p_start_at) then return jsonb_build_object('ok', false, 'code', 'INVALID_START'); end if;
  v_end_at := p_start_at + make_interval(mins => v_settings.duration_minutes);
  v_local_start := p_start_at at time zone v_settings.timezone;
  v_local_end := v_end_at at time zone v_settings.timezone;
  v_local_now := now() at time zone v_settings.timezone;
  v_weekday := extract(isodow from v_local_start)::integer;

  if p_start_at < now() + make_interval(hours => v_settings.minimum_notice_hours) then
    return jsonb_build_object('ok', false, 'code', 'MINIMUM_NOTICE');
  end if;
  if v_local_start::date > v_local_now::date + v_settings.maximum_notice_days then
    return jsonb_build_object('ok', false, 'code', 'MAXIMUM_NOTICE');
  end if;
  if v_local_start::date <> v_local_end::date then
    return jsonb_build_object('ok', false, 'code', 'CROSSES_LOCAL_DAY');
  end if;
  if v_local_start <> date_trunc('minute', v_local_start) then
    return jsonb_build_object('ok', false, 'code', 'INVALID_SLOT_ALIGNMENT');
  end if;
  if not exists (
    select 1 from public.commercial_demo_availability a
    where a.weekday = v_weekday and a.is_enabled
      and v_local_start::time >= a.start_local
      and v_local_end::time <= a.end_local
  ) then return jsonb_build_object('ok', false, 'code', 'OUTSIDE_AVAILABILITY'); end if;
  if not exists (
    select 1 from public.commercial_demo_availability a
    where a.weekday = v_weekday and a.is_enabled
      and v_local_start::time >= a.start_local
      and v_local_end::time <= a.end_local
      and mod(
        floor(extract(epoch from (v_local_start - (v_local_start::date + a.start_local))) / 60)::integer,
        v_settings.duration_minutes + v_settings.buffer_minutes
      ) = 0
  ) then return jsonb_build_object('ok', false, 'code', 'INVALID_SLOT_ALIGNMENT'); end if;
  if exists (
    select 1 from public.commercial_demo_blocks b
    where tstzrange(b.start_at, b.end_at, '[)') &&
      tstzrange(p_start_at, v_end_at, '[)')
  ) then return jsonb_build_object('ok', false, 'code', 'BLOCKED'); end if;
  if exists (
    select 1 from public.commercial_demo_bookings b
    where b.id is distinct from p_exclude_booking_id
      and b.status in ('PENDING', 'CONFIRMED')
      and tstzrange(b.start_at, b.end_at, '[)') &&
        tstzrange(p_start_at - make_interval(mins => v_settings.buffer_minutes),
          v_end_at + make_interval(mins => v_settings.buffer_minutes), '[)')
  ) then return jsonb_build_object('ok', false, 'code', 'SLOT_TAKEN'); end if;

  return jsonb_build_object('ok', true, 'end_at', v_end_at, 'duration_minutes', v_settings.duration_minutes,
    'timezone', v_settings.timezone);
exception when invalid_parameter_value then
  return jsonb_build_object('ok', false, 'code', 'INVALID_TIMEZONE');
end;
$$;

create or replace function public.commercial_demo_create_booking(
  p_full_name text, p_specialty text, p_city_state text,
  p_whatsapp text, p_email text, p_start_at timestamptz,
  p_privacy_accepted_at timestamptz, p_privacy_notice_version text
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_slot jsonb;
  v_booking public.commercial_demo_bookings%rowtype;
begin
  perform pg_advisory_xact_lock(918227, 1);
  if p_full_name is null or length(btrim(p_full_name)) not between 1 and 200
     or p_specialty is null or length(btrim(p_specialty)) not between 1 and 160
     or p_city_state is null or length(btrim(p_city_state)) not between 1 and 240
     or p_whatsapp is null or length(btrim(p_whatsapp)) not between 7 and 32
     or p_email is null or length(btrim(p_email)) not between 3 and 320
     or btrim(p_email) !~* '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
     or p_privacy_notice_version is null or length(btrim(p_privacy_notice_version)) not between 1 and 40 then
    return jsonb_build_object('ok', false, 'code', 'INVALID_BOOKING_DETAILS');
  end if;
  if p_privacy_accepted_at is null or not isfinite(p_privacy_accepted_at) or p_privacy_accepted_at > now() then
    return jsonb_build_object('ok', false, 'code', 'PRIVACY_ACCEPTANCE_REQUIRED');
  end if;
  v_slot := public.commercial_demo_assert_slot(p_start_at);
  if not coalesce((v_slot->>'ok')::boolean, false) then return v_slot; end if;
  insert into public.commercial_demo_bookings (
    full_name, specialty, city_state, whatsapp, email, start_at, end_at,
    status, privacy_accepted_at, privacy_notice_version
  ) values (
    btrim(p_full_name), btrim(p_specialty), btrim(p_city_state),
    btrim(p_whatsapp), lower(btrim(p_email)), p_start_at, (v_slot->>'end_at')::timestamptz,
    'PENDING', p_privacy_accepted_at, btrim(p_privacy_notice_version)
  ) returning * into v_booking;
  return jsonb_build_object('ok', true, 'booking', jsonb_build_object(
    'id', v_booking.id, 'start_at', v_booking.start_at, 'end_at', v_booking.end_at, 'status', v_booking.status
  ));
exception when exclusion_violation then
  return jsonb_build_object('ok', false, 'code', 'SLOT_TAKEN');
end;
$$;

create or replace function public.commercial_demo_change_status(p_booking_id uuid, p_status text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_booking public.commercial_demo_bookings%rowtype; v_allowed boolean;
begin
  perform pg_advisory_xact_lock(918227, 1);
  select * into v_booking from public.commercial_demo_bookings where id = p_booking_id for update;
  if not found then return jsonb_build_object('ok', false, 'code', 'BOOKING_NOT_FOUND'); end if;
  v_allowed := case v_booking.status
    when 'PENDING' then p_status in ('CONFIRMED', 'CANCELLED')
    when 'CONFIRMED' then p_status in ('COMPLETED', 'CANCELLED', 'NO_SHOW')
    when 'COMPLETED' then p_status in ('CONVERTED', 'NOT_CONVERTED')
    else false end;
  if not v_allowed then return jsonb_build_object('ok', false, 'code', 'INVALID_STATUS_TRANSITION'); end if;
  if p_status = 'CONFIRMED' and (
    v_booking.google_meet_url is null or
    v_booking.google_meet_url !~ '^https://meet[.]google[.]com/[a-z]{3}-[a-z]{4}-[a-z]{3}([?][A-Za-z0-9._~!$&''()*+,;=:@%/?-]*)?$'
  ) then return jsonb_build_object('ok', false, 'code', 'MEET_LINK_REQUIRED'); end if;
  if p_status in ('COMPLETED', 'NO_SHOW') and v_booking.end_at > now() then
    return jsonb_build_object('ok', false, 'code', 'DEMO_NOT_FINISHED');
  end if;
  update public.commercial_demo_bookings set status = p_status where id = p_booking_id returning * into v_booking;
  return jsonb_build_object('ok', true, 'booking', to_jsonb(v_booking));
end;
$$;

create or replace function public.commercial_demo_update_booking_details(
  p_booking_id uuid, p_google_meet_url text, p_internal_notes text
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_booking public.commercial_demo_bookings%rowtype;
begin
  perform pg_advisory_xact_lock(918227, 1);
  if p_google_meet_url is not null and p_google_meet_url !~ '^https://meet[.]google[.]com/[a-z]{3}-[a-z]{4}-[a-z]{3}([?][A-Za-z0-9._~!$&''()*+,;=:@%/?-]*)?$' then
    return jsonb_build_object('ok', false, 'code', 'INVALID_MEET_URL');
  end if;
  if p_booking_id is null then return jsonb_build_object('ok', false, 'code', 'BOOKING_NOT_FOUND'); end if;
  if exists (select 1 from public.commercial_demo_bookings
      where id = p_booking_id and status = 'CONFIRMED'
        and nullif(btrim(p_google_meet_url), '') is null) then
    return jsonb_build_object('ok', false, 'code', 'MEET_LINK_REQUIRED');
  end if;
  update public.commercial_demo_bookings set
    google_meet_url = nullif(btrim(p_google_meet_url), ''),
    internal_notes = nullif(btrim(p_internal_notes), '')
  where id = p_booking_id returning * into v_booking;
  if not found then return jsonb_build_object('ok', false, 'code', 'BOOKING_NOT_FOUND'); end if;
  return jsonb_build_object('ok', true, 'booking', to_jsonb(v_booking));
end;
$$;

create or replace function public.commercial_demo_cancel_booking(p_booking_id uuid)
returns jsonb language sql security definer set search_path = '' as $$
  select public.commercial_demo_change_status(p_booking_id, 'CANCELLED');
$$;

create or replace function public.commercial_demo_reschedule_booking(p_booking_id uuid, p_start_at timestamptz)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_booking public.commercial_demo_bookings%rowtype; v_slot jsonb;
begin
  perform pg_advisory_xact_lock(918227, 1);
  select * into v_booking from public.commercial_demo_bookings where id = p_booking_id for update;
  if not found then return jsonb_build_object('ok', false, 'code', 'BOOKING_NOT_FOUND'); end if;
  if v_booking.status not in ('PENDING', 'CONFIRMED') then return jsonb_build_object('ok', false, 'code', 'BOOKING_NOT_RESCHEDULABLE'); end if;
  v_slot := public.commercial_demo_assert_slot(p_start_at, p_booking_id);
  if not coalesce((v_slot->>'ok')::boolean, false) then return v_slot; end if;
  update public.commercial_demo_bookings
    set start_at = p_start_at, end_at = (v_slot->>'end_at')::timestamptz
    where id = p_booking_id returning * into v_booking;
  return jsonb_build_object('ok', true, 'booking', to_jsonb(v_booking));
exception when exclusion_violation then
  return jsonb_build_object('ok', false, 'code', 'SLOT_TAKEN');
end;
$$;

create or replace function public.commercial_demo_create_block(p_start_at timestamptz, p_end_at timestamptz, p_reason text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_block public.commercial_demo_blocks%rowtype;
begin
  perform pg_advisory_xact_lock(918227, 1);
  if p_start_at is null or p_end_at is null or not isfinite(p_start_at) or not isfinite(p_end_at) or p_start_at >= p_end_at then
    return jsonb_build_object('ok', false, 'code', 'INVALID_RANGE');
  end if;
  if exists (select 1 from public.commercial_demo_bookings b where b.status in ('PENDING', 'CONFIRMED')
      and tstzrange(b.start_at, b.end_at, '[)') && tstzrange(p_start_at, p_end_at, '[)')) then
    return jsonb_build_object('ok', false, 'code', 'BOOKING_CONFLICT');
  end if;
  insert into public.commercial_demo_blocks(start_at, end_at, reason)
    values (p_start_at, p_end_at, nullif(btrim(p_reason), '')) returning * into v_block;
  return jsonb_build_object('ok', true, 'block', to_jsonb(v_block));
end;
$$;

create or replace function public.commercial_demo_delete_block(p_block_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(918227, 1);
  delete from public.commercial_demo_blocks where id = p_block_id;
  if not found then return jsonb_build_object('ok', false, 'code', 'BLOCK_NOT_FOUND'); end if;
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.commercial_demo_replace_availability(p_windows jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_window jsonb;
  v_weekday integer;
  v_start time;
  v_end time;
  v_enabled boolean;
  v_settings public.commercial_demo_settings%rowtype;
begin
  perform pg_advisory_xact_lock(918227, 1);
  if coalesce(jsonb_typeof(p_windows), '') <> 'array' then return jsonb_build_object('ok', false, 'code', 'INVALID_AVAILABILITY'); end if;
  select * into strict v_settings from public.commercial_demo_settings where singleton;
  for v_window in select value from jsonb_array_elements(p_windows) loop
    if jsonb_typeof(v_window) <> 'object' or not (v_window ?& array['weekday','start_local','end_local'])
       or jsonb_typeof(v_window->'weekday') <> 'number'
       or jsonb_typeof(v_window->'start_local') <> 'string'
       or jsonb_typeof(v_window->'end_local') <> 'string'
       or (v_window ? 'is_enabled' and jsonb_typeof(v_window->'is_enabled') <> 'boolean') then
      return jsonb_build_object('ok', false, 'code', 'INVALID_AVAILABILITY');
    end if;
    v_weekday := (v_window->>'weekday')::integer;
    v_start := (v_window->>'start_local')::time;
    v_end := (v_window->>'end_local')::time;
    v_enabled := coalesce((v_window->>'is_enabled')::boolean, true);
    if v_weekday is null or v_weekday not between 1 and 7 or v_start is null or v_end is null or v_start >= v_end
      or (v_enabled and v_end - v_start < make_interval(mins => v_settings.duration_minutes)) then
      return jsonb_build_object('ok', false, 'code', 'INVALID_AVAILABILITY');
    end if;
  end loop;
  if exists (
    select 1 from jsonb_array_elements(p_windows) with ordinality a(value, ordinality)
    join jsonb_array_elements(p_windows) with ordinality b(value, ordinality)
      on a.ordinality < b.ordinality
    where (a.value->>'weekday')::integer = (b.value->>'weekday')::integer
      and coalesce((a.value->>'is_enabled')::boolean, true)
      and coalesce((b.value->>'is_enabled')::boolean, true)
      and (a.value->>'start_local')::time < (b.value->>'end_local')::time
      and (a.value->>'end_local')::time > (b.value->>'start_local')::time
  ) then return jsonb_build_object('ok', false, 'code', 'AVAILABILITY_OVERLAP'); end if;
  delete from public.commercial_demo_availability;
  insert into public.commercial_demo_availability(weekday, start_local, end_local, is_enabled)
  select (value->>'weekday')::smallint, (value->>'start_local')::time,
    (value->>'end_local')::time, coalesce((value->>'is_enabled')::boolean, true)
  from jsonb_array_elements(p_windows);
  return jsonb_build_object('ok', true);
exception when invalid_text_representation or numeric_value_out_of_range or datetime_field_overflow or check_violation or unique_violation then
  return jsonb_build_object('ok', false, 'code', 'INVALID_AVAILABILITY');
end;
$$;

create or replace function public.commercial_demo_update_settings(
  p_timezone text, p_duration_minutes integer, p_buffer_minutes integer,
  p_minimum_notice_hours integer, p_maximum_notice_days integer
)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(918227, 1);
  if p_timezone is null or p_duration_minutes is null or p_buffer_minutes is null
     or p_minimum_notice_hours is null or p_maximum_notice_days is null
     or p_duration_minutes not between 5 and 480
     or p_buffer_minutes not between 0 and 480
     or p_minimum_notice_hours not between 0 and 8760
     or p_maximum_notice_days not between 1 and 365
     or p_minimum_notice_hours > p_maximum_notice_days * 24
     or not exists (select 1 from pg_catalog.pg_timezone_names where name = p_timezone)
     or exists (select 1 from public.commercial_demo_availability a where a.is_enabled
       and a.end_local - a.start_local < make_interval(mins => p_duration_minutes)) then
    return jsonb_build_object('ok', false, 'code', 'INVALID_SETTINGS');
  end if;
  if exists (select 1 from public.commercial_demo_bookings where status in ('PENDING', 'CONFIRMED') and start_at > now())
     and (select timezone from public.commercial_demo_settings where singleton) <> p_timezone then
    return jsonb_build_object('ok', false, 'code', 'TIMEZONE_HAS_ACTIVE_BOOKINGS');
  end if;
  if exists (
    select 1 from public.commercial_demo_bookings earlier
    join public.commercial_demo_bookings later on earlier.start_at < later.start_at
    where earlier.status in ('PENDING', 'CONFIRMED')
      and later.status in ('PENDING', 'CONFIRMED')
      and earlier.start_at > now() and later.start_at > now()
      and earlier.end_at + make_interval(mins => p_buffer_minutes) > later.start_at
  ) then return jsonb_build_object('ok', false, 'code', 'BUFFER_CONFLICTS_WITH_BOOKINGS'); end if;
  update public.commercial_demo_settings set timezone = p_timezone,
    duration_minutes = p_duration_minutes, buffer_minutes = p_buffer_minutes,
    minimum_notice_hours = p_minimum_notice_hours, maximum_notice_days = p_maximum_notice_days
  where singleton;
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.commercial_demo_claim_email_delivery(
  p_booking_id uuid, p_email_type text, p_idempotency_key text
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_delivery public.commercial_demo_email_deliveries%rowtype;
  v_attempt_number integer;
  v_key text;
  v_resend_key text;
begin
  if p_booking_id is null then return jsonb_build_object('ok', false, 'code', 'BOOKING_NOT_FOUND'); end if;
  if p_email_type is null or p_email_type not in (
    'BOOKING_RECEIVED', 'BOOKING_CONFIRMED', 'BOOKING_CANCELLED',
    'BOOKING_RESCHEDULED', 'BOOKING_ADMIN_NOTIFICATION', 'REMINDER'
  ) then return jsonb_build_object('ok', false, 'code', 'INVALID_EMAIL_TYPE'); end if;
  v_key := btrim(coalesce(p_idempotency_key, ''));
  if v_key !~ '^[A-Za-z0-9][A-Za-z0-9._:/-]{0,199}$' then return jsonb_build_object('ok', false, 'code', 'INVALID_IDEMPOTENCY_KEY'); end if;
  if not exists (select 1 from public.commercial_demo_bookings where id = p_booking_id) then
    return jsonb_build_object('ok', false, 'code', 'BOOKING_NOT_FOUND');
  end if;
  perform pg_advisory_xact_lock(pg_catalog.hashtextextended('commercial-demo-email:' || v_key, 918227));

  select * into v_delivery from public.commercial_demo_email_deliveries
    where idempotency_key = v_key and status = 'SENT'
    order by attempt_number desc limit 1;
  if found then
    if v_delivery.booking_id <> p_booking_id or v_delivery.email_type <> p_email_type then
      return jsonb_build_object('ok', false, 'code', 'IDEMPOTENCY_KEY_CONFLICT');
    end if;
    return jsonb_build_object('ok', true, 'claimed', false, 'already_sent', true,
      'delivery_id', v_delivery.id, 'attempt_number', v_delivery.attempt_number,
      'resend_idempotency_key', v_delivery.resend_idempotency_key);
  end if;

  select * into v_delivery from public.commercial_demo_email_deliveries
    where idempotency_key = v_key order by attempt_number desc limit 1 for update;
  if found and (v_delivery.booking_id <> p_booking_id or v_delivery.email_type <> p_email_type) then
    return jsonb_build_object('ok', false, 'code', 'IDEMPOTENCY_KEY_CONFLICT');
  end if;
  if found and v_delivery.status = 'SENT' then
    return jsonb_build_object('ok', true, 'claimed', false, 'already_sent', true,
      'delivery_id', v_delivery.id, 'attempt_number', v_delivery.attempt_number,
      'resend_idempotency_key', v_delivery.resend_idempotency_key);
  end if;
  if found and v_delivery.status = 'SENDING' and v_delivery.updated_at > now() - interval '15 minutes' then
    return jsonb_build_object('ok', true, 'claimed', false, 'in_progress', true,
      'delivery_id', v_delivery.id, 'attempt_number', v_delivery.attempt_number,
      'resend_idempotency_key', v_delivery.resend_idempotency_key);
  end if;
  if found and v_delivery.status = 'SENDING' then
    update public.commercial_demo_email_deliveries set status = 'FAILED',
      last_error = 'El intento expiró y fue reemplazado por un reintento.'
      where id = v_delivery.id and status = 'SENDING';
  end if;
  v_attempt_number := case when found then v_delivery.attempt_number + 1 else 1 end;
  v_resend_key := 'commercial-demo/' || v_key;
  insert into public.commercial_demo_email_deliveries (
    booking_id, email_type, idempotency_key, resend_idempotency_key,
    attempt_number, status
  ) values (p_booking_id, p_email_type, v_key, v_resend_key, v_attempt_number, 'SENDING')
  returning * into v_delivery;
  return jsonb_build_object('ok', true, 'claimed', true, 'delivery_id', v_delivery.id,
    'attempt_number', v_delivery.attempt_number, 'attempt_token', v_delivery.attempt_token,
    'resend_idempotency_key', v_delivery.resend_idempotency_key);
end;
$$;

create or replace function public.commercial_demo_finish_email_delivery(
  p_delivery_id uuid, p_attempt_token uuid, p_success boolean,
  p_provider_message_id text default null, p_error text default null
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_delivery public.commercial_demo_email_deliveries%rowtype;
  v_latest_attempt integer;
begin
  if p_delivery_id is null or p_attempt_token is null or p_success is null then
    return jsonb_build_object('ok', false, 'code', 'INVALID_DELIVERY_RESULT');
  end if;
  select max(attempt_number) into v_latest_attempt
    from public.commercial_demo_email_deliveries
    where idempotency_key = (select d.idempotency_key from public.commercial_demo_email_deliveries d where d.id = p_delivery_id);
  if v_latest_attempt is null then return jsonb_build_object('ok', false, 'code', 'DELIVERY_NOT_FOUND'); end if;
  if not exists (select 1 from public.commercial_demo_email_deliveries
      where id = p_delivery_id and attempt_token = p_attempt_token
        and attempt_number = v_latest_attempt and status = 'SENDING') then
    return jsonb_build_object('ok', false, 'code', 'ATTEMPT_OBSOLETE');
  end if;
  update public.commercial_demo_email_deliveries set
    status = case when p_success then 'SENT' else 'FAILED' end,
    provider_message_id = case when p_success then nullif(btrim(p_provider_message_id), '') else provider_message_id end,
    sent_at = case when p_success then now() else sent_at end,
    last_error = case when p_success then null else left(
      regexp_replace(
        regexp_replace(
          regexp_replace(coalesce(p_error, 'Error de envío'), '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+[.][A-Za-z]{2,}', '[correo]', 'g'),
          '[+]?[0-9][0-9 ()().-]{6,}[0-9]', '[teléfono]', 'g'),
        '(Bearer[[:space:]]+)[A-Za-z0-9._~+/-]+', '\1[redactado]', 'gi'),
      500) end
  where id = p_delivery_id and attempt_token = p_attempt_token
    and attempt_number = v_latest_attempt and status = 'SENDING'
  returning * into v_delivery;
  if not found then return jsonb_build_object('ok', false, 'code', 'ATTEMPT_OBSOLETE'); end if;
  return jsonb_build_object('ok', true, 'delivery_id', v_delivery.id, 'status', v_delivery.status);
end;
$$;

-- Keep transition checks in the database even if a future writer bypasses the RPC.
create or replace function public.commercial_demo_validate_status_transition()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status = 'CONFIRMED' and (
    new.google_meet_url is null or
    new.google_meet_url !~ '^https://meet[.]google[.]com/[a-z]{3}-[a-z]{4}-[a-z]{3}([?][A-Za-z0-9._~!$&''()*+,;=:@%/?-]*)?$'
  ) then raise exception using errcode = '23514', message = 'MEET_LINK_REQUIRED'; end if;
  if new.status in ('COMPLETED', 'NO_SHOW') and new.end_at > now() then
    raise exception using errcode = '23514', message = 'DEMO_NOT_FINISHED';
  end if;
  if new.status is distinct from old.status and not (
    (old.status = 'PENDING' and new.status in ('CONFIRMED', 'CANCELLED')) or
    (old.status = 'CONFIRMED' and new.status in ('COMPLETED', 'CANCELLED', 'NO_SHOW')) or
    (old.status = 'COMPLETED' and new.status in ('CONVERTED', 'NOT_CONVERTED'))
  ) then raise exception using errcode = '23514', message = 'INVALID_STATUS_TRANSITION'; end if;
  return new;
end;
$$;
create trigger commercial_demo_status_transition before update of status, google_meet_url, end_at on public.commercial_demo_bookings
for each row execute function public.commercial_demo_validate_status_transition();

revoke all on function public.commercial_demo_set_updated_at() from public, anon, authenticated, service_role;
revoke all on function public.commercial_demo_assert_slot(timestamptz, uuid) from public, anon, authenticated, service_role;
revoke all on function public.commercial_demo_validate_status_transition() from public, anon, authenticated, service_role;
revoke all on function public.commercial_demo_create_booking(text, text, text, text, text, timestamptz, timestamptz, text) from public, anon, authenticated, service_role;
revoke all on function public.commercial_demo_change_status(uuid, text) from public, anon, authenticated, service_role;
revoke all on function public.commercial_demo_update_booking_details(uuid, text, text) from public, anon, authenticated, service_role;
revoke all on function public.commercial_demo_cancel_booking(uuid) from public, anon, authenticated, service_role;
revoke all on function public.commercial_demo_reschedule_booking(uuid, timestamptz) from public, anon, authenticated, service_role;
revoke all on function public.commercial_demo_create_block(timestamptz, timestamptz, text) from public, anon, authenticated, service_role;
revoke all on function public.commercial_demo_delete_block(uuid) from public, anon, authenticated, service_role;
revoke all on function public.commercial_demo_replace_availability(jsonb) from public, anon, authenticated, service_role;
revoke all on function public.commercial_demo_update_settings(text, integer, integer, integer, integer) from public, anon, authenticated, service_role;
revoke all on function public.commercial_demo_claim_email_delivery(uuid, text, text) from public, anon, authenticated, service_role;
revoke all on function public.commercial_demo_finish_email_delivery(uuid, uuid, boolean, text, text) from public, anon, authenticated, service_role;

grant execute on function public.commercial_demo_create_booking(text, text, text, text, text, timestamptz, timestamptz, text) to service_role;
grant execute on function public.commercial_demo_change_status(uuid, text) to service_role;
grant execute on function public.commercial_demo_update_booking_details(uuid, text, text) to service_role;
grant execute on function public.commercial_demo_cancel_booking(uuid) to service_role;
grant execute on function public.commercial_demo_reschedule_booking(uuid, timestamptz) to service_role;
grant execute on function public.commercial_demo_create_block(timestamptz, timestamptz, text) to service_role;
grant execute on function public.commercial_demo_delete_block(uuid) to service_role;
grant execute on function public.commercial_demo_replace_availability(jsonb) to service_role;
grant execute on function public.commercial_demo_update_settings(text, integer, integer, integer, integer) to service_role;
grant execute on function public.commercial_demo_claim_email_delivery(uuid, text, text) to service_role;
grant execute on function public.commercial_demo_finish_email_delivery(uuid, uuid, boolean, text, text) to service_role;

-- Assert effective permissions after table-specific REVOKEs override any
-- Supabase default privileges that may have been applied at CREATE TABLE time.
do $$
declare
  v_table regclass;
  v_function regprocedure;
  v_privilege text;
  v_security_definer boolean;
  v_has_empty_search_path boolean;
begin
  foreach v_table in array array[
    'public.commercial_demo_bookings'::regclass,
    'public.commercial_demo_availability'::regclass,
    'public.commercial_demo_settings'::regclass,
    'public.commercial_demo_blocks'::regclass,
    'public.commercial_demo_email_deliveries'::regclass
  ] loop
    if not (select relrowsecurity from pg_catalog.pg_class where oid = v_table) then
      raise exception 'RLS is not enabled for %', v_table;
    end if;
    if not has_table_privilege('service_role', v_table, 'SELECT') then
      raise exception 'service_role must retain SELECT on %', v_table;
    end if;
    foreach v_privilege in array array['INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER'] loop
      if has_table_privilege('service_role', v_table, v_privilege) then
        raise exception 'service_role has unexpected % privilege on %', v_privilege, v_table;
      end if;
      if has_table_privilege('anon', v_table, v_privilege)
        or has_table_privilege('authenticated', v_table, v_privilege) then
        raise exception 'anon/authenticated have unexpected direct privileges on %', v_table;
      end if;
    end loop;
    if has_table_privilege('anon', v_table, 'SELECT')
      or has_table_privilege('authenticated', v_table, 'SELECT') then
      raise exception 'anon/authenticated can read %', v_table;
    end if;
    if exists (
      select 1 from pg_catalog.pg_class c
      cross join lateral pg_catalog.aclexplode(coalesce(c.relacl, pg_catalog.acldefault('r', c.relowner))) a
      where c.oid = v_table and a.grantee = 0
    ) then raise exception 'PUBLIC retains a table grant on %', v_table; end if;
  end loop;

  foreach v_function in array array[
    'public.commercial_demo_create_booking(text,text,text,text,text,timestamp with time zone,timestamp with time zone,text)'::regprocedure,
    'public.commercial_demo_change_status(uuid,text)'::regprocedure,
    'public.commercial_demo_update_booking_details(uuid,text,text)'::regprocedure,
    'public.commercial_demo_cancel_booking(uuid)'::regprocedure,
    'public.commercial_demo_reschedule_booking(uuid,timestamp with time zone)'::regprocedure,
    'public.commercial_demo_create_block(timestamp with time zone,timestamp with time zone,text)'::regprocedure,
    'public.commercial_demo_delete_block(uuid)'::regprocedure,
    'public.commercial_demo_replace_availability(jsonb)'::regprocedure,
    'public.commercial_demo_update_settings(text,integer,integer,integer,integer)'::regprocedure,
    'public.commercial_demo_claim_email_delivery(uuid,text,text)'::regprocedure,
    'public.commercial_demo_finish_email_delivery(uuid,uuid,boolean,text,text)'::regprocedure
  ] loop
    if has_function_privilege('anon', v_function, 'EXECUTE')
      or has_function_privilege('authenticated', v_function, 'EXECUTE') then
      raise exception 'anon/authenticated can execute %', v_function;
    end if;
    if not has_function_privilege('service_role', v_function, 'EXECUTE') then
      raise exception 'service_role cannot execute %', v_function;
    end if;
    select p.prosecdef,
      exists (select 1 from unnest(p.proconfig) as config(setting)
        where replace(config.setting, '"', '') = 'search_path=')
    into v_security_definer, v_has_empty_search_path
    from pg_catalog.pg_proc p where p.oid = v_function;
    if not v_security_definer or not v_has_empty_search_path then
      raise exception 'RPC must be SECURITY DEFINER with an empty search_path: %', v_function;
    end if;
  end loop;
  foreach v_function in array array[
    'public.commercial_demo_set_updated_at()'::regprocedure,
    'public.commercial_demo_assert_slot(timestamp with time zone,uuid)'::regprocedure,
    'public.commercial_demo_validate_status_transition()'::regprocedure
  ] loop
    if has_function_privilege('anon', v_function, 'EXECUTE')
      or has_function_privilege('authenticated', v_function, 'EXECUTE')
      or has_function_privilege('service_role', v_function, 'EXECUTE') then
      raise exception 'Internal helper must not be directly executable: %', v_function;
    end if;
    select exists (select 1 from unnest(p.proconfig) as config(setting)
      where replace(config.setting, '"', '') = 'search_path=')
      into v_has_empty_search_path
      from pg_catalog.pg_proc p where p.oid = v_function;
    if not v_has_empty_search_path then raise exception 'Internal helper lacks empty search_path: %', v_function; end if;
  end loop;
end;
$$;

commit;
