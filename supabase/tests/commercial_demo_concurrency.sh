#!/bin/sh
set -eu

: "${COMMERCIAL_DEMO_TEST_DOCKER_CONTAINER:?Set COMMERCIAL_DEMO_TEST_DOCKER_CONTAINER to the local Supabase PostgreSQL container}"
command -v docker >/dev/null 2>&1 || { printf '%s\n' 'docker is required.' >&2; exit 2; }

container=$COMMERCIAL_DEMO_TEST_DOCKER_CONTAINER
marker="demo-race-$(date +%s)-$$"
temp_dir=$(mktemp -d)

psql_local() {
  docker exec -i "$container" psql -U postgres -d postgres "$@"
}

cleanup() {
  printf '%s\n' "delete from public.commercial_demo_bookings where email in (:'marker' || '-a@example.test', :'marker' || '-b@example.test');" \
    | psql_local -Xq -v ON_ERROR_STOP=1 -v marker="$marker" \
    >/dev/null 2>&1 || true
  rm -rf "$temp_dir"
}
trap cleanup EXIT HUP INT TERM

slot=$(psql_local -XAtq -v ON_ERROR_STOP=1 <<'SQL'
with settings as (
  select * from public.commercial_demo_settings where singleton
), days as (
  select (now() at time zone s.timezone)::date + n as local_date, s.*
  from settings s cross join lateral generate_series(0, s.maximum_notice_days) n
), candidates as (
  select ((d.local_date + a.start_local) at time zone d.timezone) as starts_at,
    d.local_date, d.timezone, d.duration_minutes, d.buffer_minutes,
    d.minimum_notice_hours, d.maximum_notice_days
  from days d
  join public.commercial_demo_availability a
    on a.weekday = extract(isodow from d.local_date)::integer and a.is_enabled
  where a.end_local - a.start_local >= make_interval(mins => d.duration_minutes)
)
select c.starts_at
from candidates c
where c.starts_at >= now() + make_interval(hours => c.minimum_notice_hours)
  and c.local_date <= (now() at time zone c.timezone)::date + c.maximum_notice_days
  and not exists (
    select 1 from public.commercial_demo_blocks b
    where tstzrange(b.start_at, b.end_at, '[)') &&
      tstzrange(c.starts_at, c.starts_at + make_interval(mins => c.duration_minutes), '[)')
  )
  and not exists (
    select 1 from public.commercial_demo_bookings b
    where b.status in ('PENDING', 'CONFIRMED')
      and tstzrange(b.start_at, b.end_at, '[)') &&
        tstzrange(c.starts_at - make_interval(mins => c.buffer_minutes),
          c.starts_at + make_interval(mins => c.duration_minutes + c.buffer_minutes), '[)')
  )
order by c.starts_at
limit 1;
SQL
)
[ -n "$slot" ] || { printf '%s\n' 'No free slot is available for the concurrency test.' >&2; exit 1; }

booking_sql="select public.commercial_demo_create_booking('Concurrency test','Test specialty','Test city, Test state','+526671234567', :'marker' || '@example.test', :'slot'::timestamptz, now(), 'test-v1');"
printf '%s\n' "$booking_sql" | psql_local -XAtq -v ON_ERROR_STOP=1 -v marker="${marker}-a" -v slot="$slot" >"$temp_dir/a" 2>&1 &
pid_a=$!
printf '%s\n' "$booking_sql" | psql_local -XAtq -v ON_ERROR_STOP=1 -v marker="${marker}-b" -v slot="$slot" >"$temp_dir/b" 2>&1 &
pid_b=$!

wait "$pid_a" || true
wait "$pid_b" || true

combined=$(cat "$temp_dir/a" "$temp_dir/b")
successes=$(printf '%s\n' "$combined" | grep -c '"ok": true' || true)
conflicts=$(printf '%s\n' "$combined" | grep -c '"code": "SLOT_TAKEN"' || true)
if [ "$successes" -ne 1 ] || [ "$conflicts" -ne 1 ]; then
  printf '%s\n' 'Expected one reservation and one SLOT_TAKEN result from independent sessions.' >&2
  printf '%s\n' "$combined" >&2
  exit 1
fi

printf '%s\n' 'Concurrency check passed: one reservation succeeded and one was rejected.'
