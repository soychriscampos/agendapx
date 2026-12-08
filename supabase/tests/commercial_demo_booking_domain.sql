-- Run only against a disposable local/test database after applying the
-- migration. All generated prospects, bookings, blocks and email attempts are
-- rolled back at the end.
begin;

do $$
declare
  v_settings public.commercial_demo_settings%rowtype;
  v_slots timestamptz[];
  v_first timestamptz;
  v_second timestamptz;
  v_third timestamptz;
  v_fourth timestamptz;
  v_unaligned timestamptz;
  v_outside timestamptz;
  v_too_soon timestamptz;
  v_too_late timestamptz;
  v_original_end timestamptz;
  v_saved_start timestamptz;
  v_a jsonb;
  v_b jsonb;
  v_c jsonb;
  v_result jsonb;
  v_windows jsonb;
  v_id uuid;
  v_second_id uuid;
  v_third_id uuid;
  v_trigger_failed boolean;
  v_block_id uuid;
  v_delivery_id uuid;
  v_delivery_id_2 uuid;
  v_attempt_token_1 uuid;
  v_attempt_token_2 uuid;
  v_attempt_token_3 uuid;
  v_attempt_number integer;
  v_resend_key text;
  v_last_error text;
  v_table regclass;
  v_function regprocedure;
  v_privilege text;
  v_security_definer boolean;
  v_empty_search_path boolean;
begin
  select * into strict v_settings from public.commercial_demo_settings where singleton;
  select coalesce(jsonb_agg(jsonb_build_object(
    'weekday', weekday, 'start_local', start_local, 'end_local', end_local, 'is_enabled', is_enabled
  ) order by weekday, start_local), '[]'::jsonb)
  into v_windows from public.commercial_demo_availability;

  if not exists (select 1 from pg_catalog.pg_constraint
    where conrelid = 'public.commercial_demo_bookings'::regclass
      and conname = 'commercial_demo_bookings_no_active_overlap') then
    raise exception 'Missing overlap exclusion constraint';
  end if;

  -- Check effective table privileges after defaults, inheritance and RLS.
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
      raise exception 'service_role lacks SELECT on %', v_table;
    end if;
    foreach v_privilege in array array['INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER'] loop
      if has_table_privilege('service_role', v_table, v_privilege)
        or has_table_privilege('anon', v_table, v_privilege)
        or has_table_privilege('authenticated', v_table, v_privilege) then
        raise exception 'Unexpected % table privilege on %', v_privilege, v_table;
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
    ) then raise exception 'PUBLIC retains a grant on %', v_table; end if;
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
    into v_security_definer, v_empty_search_path
    from pg_catalog.pg_proc p where p.oid = v_function;
    if not v_security_definer or not v_empty_search_path then
      raise exception 'RPC security configuration is invalid: %', v_function;
    end if;
  end loop;

  -- Find three usable slots using the persisted weekly rules and exact grid.
  with days as (
    select (now() at time zone v_settings.timezone)::date + n as local_date
    from generate_series(0, v_settings.maximum_notice_days) n
  ), candidates as (
    select ((d.local_date + (a.start_local + make_interval(mins => step.minute))) at time zone v_settings.timezone) as starts_at
    from days d
    join public.commercial_demo_availability a
      on a.weekday = extract(isodow from d.local_date)::integer and a.is_enabled
    cross join lateral generate_series(
      0,
      floor(extract(epoch from (a.end_local - a.start_local)) / 60)::integer - v_settings.duration_minutes,
      v_settings.duration_minutes + v_settings.buffer_minutes
    ) as step(minute)
    where ((d.local_date + (a.start_local + make_interval(mins => step.minute))) at time zone v_settings.timezone)
      >= now() + make_interval(hours => v_settings.minimum_notice_hours)
      and d.local_date <= (now() at time zone v_settings.timezone)::date + v_settings.maximum_notice_days
  )
  select array_agg(starts_at order by starts_at) into v_slots from (
    select c.starts_at from candidates c
    where not exists (select 1 from public.commercial_demo_blocks b
      where tstzrange(b.start_at,b.end_at,'[)') && tstzrange(c.starts_at,c.starts_at + make_interval(mins => v_settings.duration_minutes),'[)'))
      and not exists (select 1 from public.commercial_demo_bookings b
        where b.status in ('PENDING','CONFIRMED')
          and tstzrange(b.start_at,b.end_at,'[)') && tstzrange(c.starts_at - make_interval(mins => v_settings.buffer_minutes),
            c.starts_at + make_interval(mins => v_settings.duration_minutes + v_settings.buffer_minutes),'[)'))
    order by c.starts_at limit 4
  ) picked;
  if coalesce(array_length(v_slots, 1), 0) < 4 then raise exception 'Four free test slots were not found'; end if;
  v_first := v_slots[1]; v_second := v_slots[2]; v_third := v_slots[3]; v_fourth := v_slots[4];
  -- The shortest permitted grid step is five minutes; one minute is always off-grid.
  v_unaligned := v_first + interval '1 minute';

  v_result := public.commercial_demo_create_booking(null,'Medicina general','Culiacán, Sinaloa','+526671234567','null@example.test',v_first,now(),'test-v1');
  if v_result->>'code' <> 'INVALID_BOOKING_DETAILS' then raise exception 'Null prospect details did not return a controlled error: %', v_result; end if;
  v_result := public.commercial_demo_create_booking('Invalid timestamp','Medicina general','Culiacán, Sinaloa','+526671234567','null-start@example.test',null,now(),'test-v1');
  if v_result->>'code' <> 'START_REQUIRED' then raise exception 'Null start did not return a controlled error: %', v_result; end if;
  v_result := public.commercial_demo_create_booking('Invalid privacy time','Medicina general','Culiacán, Sinaloa','+526671234567','invalid-privacy@example.test',v_first,'infinity'::timestamptz,'test-v1');
  if v_result->>'code' <> 'PRIVACY_ACCEPTANCE_REQUIRED' then raise exception 'Infinite privacy timestamp was accepted: %', v_result; end if;
  v_result := public.commercial_demo_replace_availability('[{"weekday":"monday","start_local":"15:00","end_local":"18:00"}]'::jsonb);
  if v_result->>'code' <> 'INVALID_AVAILABILITY' then raise exception 'Malformed availability did not return a controlled error: %', v_result; end if;
  v_result := public.commercial_demo_update_settings(null,30,0,24,14);
  if v_result->>'code' <> 'INVALID_SETTINGS' then raise exception 'Null setting did not return a controlled error: %', v_result; end if;
  v_result := public.commercial_demo_create_block(now(), now(), 'invalid');
  if v_result->>'code' <> 'INVALID_RANGE' then raise exception 'Invalid block did not return a controlled error: %', v_result; end if;

  v_a := public.commercial_demo_create_booking('Test Prospect A','Medicina general','Culiacán, Sinaloa','+526671234567','demo-a@example.test',v_first,now(),'test-v1');
  if not (v_a->>'ok')::boolean then raise exception 'Valid booking failed: %', v_a; end if;
  v_id := (v_a->'booking'->>'id')::uuid;
  select end_at into v_original_end from public.commercial_demo_bookings where id = v_id;

  v_result := public.commercial_demo_change_status(v_id, 'CONFIRMED');
  if v_result->>'code' <> 'MEET_LINK_REQUIRED' then raise exception 'Confirmation without Meet link was not rejected: %', v_result; end if;
  v_trigger_failed := false;
  begin
    update public.commercial_demo_bookings set status = 'CONFIRMED' where id = v_id;
  exception when check_violation then
    v_trigger_failed := true;
  end;
  if not v_trigger_failed then raise exception 'Status trigger allowed confirmation without Meet'; end if;
  v_result := public.commercial_demo_update_booking_details(v_id, 'https://evil.example/abc-defg-hij', null);
  if v_result->>'code' <> 'INVALID_MEET_URL' then raise exception 'Invalid Meet host was accepted: %', v_result; end if;
  v_result := public.commercial_demo_update_booking_details(v_id, 'https://meet.google.com/abc-def-hij', null);
  if v_result->>'code' <> 'INVALID_MEET_URL' then raise exception 'Malformed Meet code was accepted: %', v_result; end if;
  v_result := public.commercial_demo_update_booking_details(v_id, 'http://meet.google.com/abc-defg-hij', null);
  if v_result->>'code' <> 'INVALID_MEET_URL' then raise exception 'Non-HTTPS Meet link was accepted: %', v_result; end if;

  v_result := public.commercial_demo_create_booking('Test Unaligned','Medicina general','Culiacán, Sinaloa','+526671234567','unaligned@example.test',v_unaligned,now(),'test-v1');
  if v_result->>'code' <> 'INVALID_SLOT_ALIGNMENT' then raise exception 'Unaligned slot was not rejected: %', v_result; end if;

  v_result := public.commercial_demo_create_block(v_first - interval '5 minutes', v_first + interval '5 minutes', 'test block conflict');
  if v_result->>'code' <> 'BOOKING_CONFLICT' then raise exception 'Block over booking was not rejected: %', v_result; end if;
  v_result := public.commercial_demo_create_block(v_second, v_second + interval '5 minutes', 'test blocked slot');
  if not (v_result->>'ok')::boolean then raise exception 'Non-conflicting block failed: %', v_result; end if;
  v_block_id := (v_result->'block'->>'id')::uuid;
  v_result := public.commercial_demo_create_booking('Test Blocked','Medicina general','Culiacán, Sinaloa','+526671234567','blocked@example.test',v_second,now(),'test-v1');
  if v_result->>'code' <> 'BLOCKED' then raise exception 'Booking in block was not rejected: %', v_result; end if;
  v_result := public.commercial_demo_delete_block(v_block_id);
  if not (v_result->>'ok')::boolean then raise exception 'Block deletion failed: %', v_result; end if;

  -- Removing weekly windows must not delete or move existing commitments.
  v_result := public.commercial_demo_replace_availability('[]'::jsonb);
  if not (v_result->>'ok')::boolean then raise exception 'Closing availability failed: %', v_result; end if;
  if not exists (select 1 from public.commercial_demo_bookings where id = v_id and status = 'PENDING' and end_at = v_original_end) then
    raise exception 'Availability change altered an existing booking';
  end if;
  v_result := public.commercial_demo_replace_availability(v_windows);
  if not (v_result->>'ok')::boolean then raise exception 'Availability restore failed: %', v_result; end if;

  v_outside := ((v_first at time zone v_settings.timezone)::date + time '23:00') at time zone v_settings.timezone;
  v_result := public.commercial_demo_create_booking('Test Outside','Medicina general','Culiacán, Sinaloa','+526671234567','outside@example.test',v_outside,now(),'test-v1');
  if v_result->>'code' <> 'OUTSIDE_AVAILABILITY' then raise exception 'Outside-hours booking was not rejected: %', v_result; end if;
  v_too_soon := now() + interval '1 hour';
  v_result := public.commercial_demo_create_booking('Test Soon','Medicina general','Culiacán, Sinaloa','+526671234567','soon@example.test',v_too_soon,now(),'test-v1');
  if v_result->>'code' <> 'MINIMUM_NOTICE' then raise exception 'Minimum notice was not enforced: %', v_result; end if;
  v_too_late := (((now() at time zone v_settings.timezone)::date + v_settings.maximum_notice_days + 1) + time '15:00') at time zone v_settings.timezone;
  v_result := public.commercial_demo_create_booking('Test Late','Medicina general','Culiacán, Sinaloa','+526671234567','late@example.test',v_too_late,now(),'test-v1');
  if v_result->>'code' <> 'MAXIMUM_NOTICE' then raise exception 'Maximum notice was not enforced: %', v_result; end if;
  v_result := public.commercial_demo_create_booking('Test Duplicate','Medicina general','Culiacán, Sinaloa','+526671234567','duplicate@example.test',v_first,now(),'test-v1');
  if v_result->>'code' <> 'SLOT_TAKEN' then raise exception 'Overlap was not rejected: %', v_result; end if;

  -- Confirmed bookings require a strict Meet URL; premature completion/no-show
  -- attempts must leave the active interval reserved.
  v_result := public.commercial_demo_update_booking_details(v_id, 'https://meet.google.com/abc-defg-hij', null);
  if not (v_result->>'ok')::boolean then raise exception 'Valid Meet URL was rejected: %', v_result; end if;
  v_result := public.commercial_demo_change_status(v_id, 'CONFIRMED');
  if not (v_result->>'ok')::boolean then raise exception 'Confirmation with valid Meet URL failed: %', v_result; end if;
  v_result := public.commercial_demo_change_status(v_id, 'COMPLETED');
  if v_result->>'code' <> 'DEMO_NOT_FINISHED' then raise exception 'Early completion was not rejected: %', v_result; end if;
  v_result := public.commercial_demo_change_status(v_id, 'NO_SHOW');
  if v_result->>'code' <> 'DEMO_NOT_FINISHED' then raise exception 'Early no-show was not rejected: %', v_result; end if;
  v_trigger_failed := false;
  begin
    update public.commercial_demo_bookings set status = 'COMPLETED' where id = v_id;
  exception when check_violation then
    v_trigger_failed := true;
  end;
  if not v_trigger_failed then raise exception 'Status trigger allowed completion before end_at'; end if;
  v_trigger_failed := false;
  begin
    update public.commercial_demo_bookings set status = 'NO_SHOW' where id = v_id;
  exception when check_violation then
    v_trigger_failed := true;
  end;
  if not v_trigger_failed then raise exception 'Status trigger allowed no-show before end_at'; end if;
  v_result := public.commercial_demo_create_booking('Test Still Reserved','Medicina general','Culiacán, Sinaloa','+526671234567','still-reserved@example.test',v_first,now(),'test-v1');
  if v_result->>'code' <> 'SLOT_TAKEN' then raise exception 'Premature terminal transition freed a slot: %', v_result; end if;

  v_b := public.commercial_demo_create_booking('Test Prospect B','Medicina general','Culiacán, Sinaloa','+526671234567','demo-b@example.test',v_second,now(),'test-v1');
  if not (v_b->>'ok')::boolean then raise exception 'Second valid booking failed: %', v_b; end if;
  v_second_id := (v_b->'booking'->>'id')::uuid;
  v_result := public.commercial_demo_reschedule_booking(v_second_id, v_first);
  if v_result->>'code' <> 'SLOT_TAKEN' then raise exception 'Conflicting reschedule was not rejected: %', v_result; end if;
  select start_at into v_saved_start from public.commercial_demo_bookings where id = v_second_id;
  if v_saved_start <> v_second then raise exception 'Failed reschedule changed original booking'; end if;
  v_result := public.commercial_demo_change_status(v_second_id, 'CONFIRMED');
  if v_result->>'code' <> 'MEET_LINK_REQUIRED' then raise exception 'Second booking confirmed without Meet: %', v_result; end if;
  v_result := public.commercial_demo_update_booking_details(v_second_id, 'https://meet.google.com/def-ghij-klm', null);
  if not (v_result->>'ok')::boolean then raise exception 'Second Meet link update failed: %', v_result; end if;
  v_result := public.commercial_demo_change_status(v_second_id, 'CONFIRMED');
  if not (v_result->>'ok')::boolean then raise exception 'Second booking confirmation failed: %', v_result; end if;
  v_result := public.commercial_demo_change_status(v_second_id, 'NO_SHOW');
  if v_result->>'code' <> 'DEMO_NOT_FINISHED' then raise exception 'Second early no-show was not rejected: %', v_result; end if;

  -- Move only this test fixture into the past so the successful post-demo state
  -- transition can be checked without waiting for the scheduled interval.
  update public.commercial_demo_bookings
    set start_at = now() - interval '31 minutes', end_at = now() - interval '1 minute'
    where id = v_second_id;
  v_result := public.commercial_demo_change_status(v_second_id, 'COMPLETED');
  if not (v_result->>'ok')::boolean then raise exception 'Completed transition after end failed: %', v_result; end if;
  v_result := public.commercial_demo_change_status(v_second_id, 'CONVERTED');
  if not (v_result->>'ok')::boolean then raise exception 'Converted transition failed: %', v_result; end if;
  v_result := public.commercial_demo_change_status(v_second_id, 'CANCELLED');
  if v_result->>'code' <> 'INVALID_STATUS_TRANSITION' then raise exception 'Terminal transition was allowed: %', v_result; end if;

  v_c := public.commercial_demo_create_booking('Test Prospect C','Medicina general','Culiacán, Sinaloa','+526671234567','demo-c@example.test',v_third,now(),'test-v1');
  if not (v_c->>'ok')::boolean then raise exception 'Third valid booking failed: %', v_c; end if;
  v_third_id := (v_c->'booking'->>'id')::uuid;
  v_result := public.commercial_demo_reschedule_booking(v_third_id, v_fourth);
  if not (v_result->>'ok')::boolean or (v_result->'booking'->>'start_at')::timestamptz <> v_fourth then
    raise exception 'Available reschedule failed: %', v_result;
  end if;

  v_result := public.commercial_demo_change_status(v_id, 'CANCELLED');
  if not (v_result->>'ok')::boolean then raise exception 'Cancellation failed: %', v_result; end if;
  v_a := public.commercial_demo_create_booking('Test Replacement','Medicina general','Culiacán, Sinaloa','+526671234567','replacement@example.test',v_first,now(),'test-v1');
  if not (v_a->>'ok')::boolean then raise exception 'Cancellation did not release slot: %', v_a; end if;

  v_result := public.commercial_demo_update_settings(v_settings.timezone, v_settings.duration_minutes, 480,
    v_settings.minimum_notice_hours, v_settings.maximum_notice_days);
  if v_result->>'code' <> 'BUFFER_CONFLICTS_WITH_BOOKINGS' then raise exception 'Unsafe buffer change was accepted: %', v_result; end if;
  v_result := public.commercial_demo_update_settings(v_settings.timezone, v_settings.duration_minutes,
    v_settings.buffer_minutes, v_settings.maximum_notice_days * 24 + 1, v_settings.maximum_notice_days);
  if v_result->>'code' <> 'INVALID_SETTINGS' then raise exception 'Inconsistent lead/window settings were accepted: %', v_result; end if;
  v_result := public.commercial_demo_update_settings('America/Los_Angeles', v_settings.duration_minutes,
    v_settings.buffer_minutes, v_settings.minimum_notice_hours, v_settings.maximum_notice_days);
  if v_result->>'code' <> 'TIMEZONE_HAS_ACTIVE_BOOKINGS' then raise exception 'Timezone change with reservations was accepted: %', v_result; end if;
  v_result := public.commercial_demo_update_settings(v_settings.timezone, 240, v_settings.buffer_minutes,
    v_settings.minimum_notice_hours, v_settings.maximum_notice_days);
  if v_result->>'code' <> 'INVALID_SETTINGS' then raise exception 'Duration incompatible with weekly windows was accepted: %', v_result; end if;
  v_result := public.commercial_demo_replace_availability(jsonb_build_array(
    jsonb_build_object('weekday', 1, 'start_local', '15:00', 'end_local', '16:00', 'is_enabled', true),
    jsonb_build_object('weekday', 1, 'start_local', '15:30', 'end_local', '17:00', 'is_enabled', true)
  ));
  if v_result->>'code' <> 'AVAILABILITY_OVERLAP' then raise exception 'Overlapping weekly windows were accepted: %', v_result; end if;
  v_result := public.commercial_demo_update_settings(v_settings.timezone, 45, v_settings.buffer_minutes,
    v_settings.minimum_notice_hours, v_settings.maximum_notice_days);
  if not (v_result->>'ok')::boolean then raise exception 'Compatible duration update failed: %', v_result; end if;
  if not exists (select 1 from public.commercial_demo_bookings where id = v_third_id and end_at = (v_fourth + make_interval(mins => v_settings.duration_minutes))) then
    raise exception 'Settings change altered an existing reservation interval';
  end if;

  -- One row per attempt, stable Resend key, retry after stale and failed sends,
  -- and an old token cannot finish over a newer attempt.
  v_result := public.commercial_demo_claim_email_delivery(v_id, 'BOOKING_RECEIVED', 'test-booking-received-' || v_id::text);
  if not (v_result->>'claimed')::boolean then raise exception 'Initial email claim failed: %', v_result; end if;
  v_delivery_id := (v_result->>'delivery_id')::uuid;
  v_attempt_token_1 := (v_result->>'attempt_token')::uuid;
  v_attempt_number := (v_result->>'attempt_number')::integer;
  v_resend_key := v_result->>'resend_idempotency_key';
  if v_attempt_number <> 1 then raise exception 'First email attempt number is not 1'; end if;
  v_result := public.commercial_demo_claim_email_delivery(v_id, 'BOOKING_RECEIVED', 'test-booking-received-' || v_id::text);
  if (v_result->>'claimed')::boolean or not (v_result->>'in_progress')::boolean then
    raise exception 'Concurrent duplicate email claim was not blocked: %', v_result;
  end if;
  -- Simulate an expired lease while bypassing the updated_at maintenance trigger.
  alter table public.commercial_demo_email_deliveries disable trigger commercial_demo_email_deliveries_updated_at;
  update public.commercial_demo_email_deliveries set updated_at = now() - interval '16 minutes' where id = v_delivery_id;
  alter table public.commercial_demo_email_deliveries enable trigger commercial_demo_email_deliveries_updated_at;
  v_result := public.commercial_demo_claim_email_delivery(v_id, 'BOOKING_RECEIVED', 'test-booking-received-' || v_id::text);
  if not (v_result->>'claimed')::boolean or (v_result->>'attempt_number')::integer <> 2
     or v_result->>'resend_idempotency_key' <> v_resend_key then
    raise exception 'Stale send was not claimed as a new idempotent attempt: %', v_result;
  end if;
  v_delivery_id_2 := (v_result->>'delivery_id')::uuid;
  v_attempt_token_2 := (v_result->>'attempt_token')::uuid;
  v_result := public.commercial_demo_finish_email_delivery(v_delivery_id, v_attempt_token_1, true, 'obsolete-provider-id', null);
  if v_result->>'code' <> 'ATTEMPT_OBSOLETE' then raise exception 'Old send attempt was not rejected: %', v_result; end if;
  v_result := public.commercial_demo_finish_email_delivery(v_delivery_id_2, v_attempt_token_2, false, null, 'failed recipient@example.test at +1 415 555 0199');
  if not (v_result->>'ok')::boolean then raise exception 'Failed attempt could not be recorded: %', v_result; end if;
  select last_error into v_last_error from public.commercial_demo_email_deliveries where id = v_delivery_id_2;
  if v_last_error like '%recipient@example.test%' or v_last_error like '%415 555 0199%' then
    raise exception 'Email error sanitization left personal data';
  end if;
  v_result := public.commercial_demo_claim_email_delivery(v_id, 'BOOKING_RECEIVED', 'test-booking-received-' || v_id::text);
  if not (v_result->>'claimed')::boolean or (v_result->>'attempt_number')::integer <> 3
     or v_result->>'resend_idempotency_key' <> v_resend_key then
    raise exception 'Failed send retry did not create attempt 3: %', v_result;
  end if;
  v_delivery_id := (v_result->>'delivery_id')::uuid;
  v_attempt_token_3 := (v_result->>'attempt_token')::uuid;
  v_result := public.commercial_demo_finish_email_delivery(v_delivery_id, v_attempt_token_3, true, 'provider-test-id', null);
  if not (v_result->>'ok')::boolean then raise exception 'Successful email completion failed: %', v_result; end if;
  v_result := public.commercial_demo_claim_email_delivery(v_id, 'BOOKING_RECEIVED', 'test-booking-received-' || v_id::text);
  if (v_result->>'claimed')::boolean or not (v_result->>'already_sent')::boolean then
    raise exception 'Already sent email was claimed again: %', v_result;
  end if;
  v_result := public.commercial_demo_claim_email_delivery(v_id, 'BOOKING_ADMIN_NOTIFICATION', 'test-admin-notice-' || v_id::text);
  if not (v_result->>'claimed')::boolean then raise exception 'Admin notification type was not accepted: %', v_result; end if;
end;
$$;

rollback;

-- For a real race test, run `supabase/tests/commercial_demo_concurrency.sh`
-- against the local Supabase PostgreSQL container. It starts two independent psql
-- sessions for the same free slot, expects exactly one reservation, then
-- removes only the uniquely marked test booking rows it created.
