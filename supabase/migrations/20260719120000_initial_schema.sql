-- FornoSlot MVP — schema, RLS, RPCs
-- Assumptions: Auth via Supabase email/password; timezone default America/Sao_Paulo

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

CREATE TABLE public.bakeries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 120),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  timezone text NOT NULL DEFAULT 'America/Sao_Paulo',
  locale_default text NOT NULL DEFAULT 'pt' CHECK (locale_default IN ('pt', 'en')),
  created_by uuid NOT NULL REFERENCES auth.users (id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.bakery_members (
  bakery_id uuid NOT NULL REFERENCES public.bakeries (id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('owner', 'staff')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (bakery_id, user_id)
);

CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bakery_id uuid NOT NULL REFERENCES public.bakeries (id) ON DELETE CASCADE,
  name_pt text NOT NULL CHECK (char_length(name_pt) BETWEEN 1 AND 120),
  name_en text NOT NULL CHECK (char_length(name_en) BETWEEN 1 AND 120),
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.availability_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bakery_id uuid NOT NULL REFERENCES public.bakeries (id) ON DELETE CASCADE,
  weekday smallint NOT NULL CHECK (weekday BETWEEN 0 AND 6), -- 0=Sunday .. 6=Saturday
  start_time time NOT NULL,
  end_time time NOT NULL,
  slot_minutes int NOT NULL CHECK (slot_minutes IN (15, 30, 45, 60)),
  capacity int NOT NULL CHECK (capacity BETWEEN 1 AND 50),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT availability_rules_time_check CHECK (start_time < end_time),
  UNIQUE (bakery_id, weekday, start_time, end_time)
);

CREATE TABLE public.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bakery_id uuid NOT NULL REFERENCES public.bakeries (id) ON DELETE CASCADE,
  customer_name text NOT NULL CHECK (char_length(customer_name) BETWEEN 2 AND 100),
  customer_phone text NOT NULL CHECK (char_length(customer_phone) BETWEEN 8 AND 30),
  customer_email text CHECK (
    customer_email IS NULL OR customer_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
  ),
  locale text NOT NULL DEFAULT 'pt' CHECK (locale IN ('pt', 'en')),
  slot_start timestamptz NOT NULL,
  slot_end timestamptz NOT NULL,
  notes text NOT NULL DEFAULT '' CHECK (char_length(notes) <= 1000),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'confirmed', 'cancelled', 'completed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT bookings_slot_check CHECK (slot_start < slot_end)
);

CREATE INDEX bookings_bakery_slot_idx ON public.bookings (bakery_id, slot_start);
CREATE INDEX bookings_bakery_status_slot_idx
  ON public.bookings (bakery_id, status, slot_start)
  WHERE status IN ('pending', 'confirmed');
CREATE INDEX bakery_members_user_idx ON public.bakery_members (user_id);
CREATE INDEX products_bakery_idx ON public.products (bakery_id);
CREATE INDEX availability_rules_bakery_idx ON public.availability_rules (bakery_id);

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_bakery_member(p_bakery_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.bakery_members m
    WHERE m.bakery_id = p_bakery_id
      AND m.user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.current_user_bakery_ids()
RETURNS SETOF uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT m.bakery_id
  FROM public.bakery_members m
  WHERE m.user_id = auth.uid();
$$;

REVOKE ALL ON FUNCTION public.is_bakery_member(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_bakery_member(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.current_user_bakery_ids() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_user_bakery_ids() TO authenticated;

-- ---------------------------------------------------------------------------
-- Atomic booking RPC — advisory lock + capacity check
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.create_booking(
  p_bakery_slug text,
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text DEFAULT NULL,
  p_locale text DEFAULT 'pt',
  p_slot_start timestamptz DEFAULT NULL,
  p_slot_end timestamptz DEFAULT NULL,
  p_notes text DEFAULT ''
)
RETURNS public.bookings
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_bakery public.bakeries%ROWTYPE;
  v_rule public.availability_rules%ROWTYPE;
  v_weekday smallint;
  v_local_start time;
  v_local_end time;
  v_count int;
  v_booking public.bookings%ROWTYPE;
  v_name text;
  v_phone text;
  v_notes text;
  v_email text;
  v_offset_minutes int;
BEGIN
  IF p_slot_start IS NULL OR p_slot_end IS NULL THEN
    RAISE EXCEPTION 'slot_required' USING ERRCODE = '22023';
  END IF;

  IF p_slot_start >= p_slot_end THEN
    RAISE EXCEPTION 'invalid_slot_range' USING ERRCODE = '22023';
  END IF;

  IF p_slot_start < (now() - interval '2 minutes') THEN
    RAISE EXCEPTION 'slot_in_past' USING ERRCODE = '22023';
  END IF;

  IF p_locale IS NULL OR p_locale NOT IN ('pt', 'en') THEN
    RAISE EXCEPTION 'invalid_locale' USING ERRCODE = '22023';
  END IF;

  v_name := trim(both FROM coalesce(p_customer_name, ''));
  v_phone := trim(both FROM coalesce(p_customer_phone, ''));
  v_notes := left(trim(both FROM coalesce(p_notes, '')), 1000);
  v_email := nullif(trim(both FROM coalesce(p_customer_email, '')), '');

  IF char_length(v_name) < 2 OR char_length(v_name) > 100 THEN
    RAISE EXCEPTION 'invalid_name' USING ERRCODE = '22023';
  END IF;

  IF char_length(v_phone) < 8 OR char_length(v_phone) > 30 THEN
    RAISE EXCEPTION 'invalid_phone' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_bakery
  FROM public.bakeries b
  WHERE b.slug = p_bakery_slug
  FOR SHARE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'bakery_not_found' USING ERRCODE = 'P0002';
  END IF;

  v_weekday := EXTRACT(DOW FROM (p_slot_start AT TIME ZONE v_bakery.timezone))::smallint;
  v_local_start := (p_slot_start AT TIME ZONE v_bakery.timezone)::time;
  v_local_end := (p_slot_end AT TIME ZONE v_bakery.timezone)::time;

  SELECT * INTO v_rule
  FROM public.availability_rules r
  WHERE r.bakery_id = v_bakery.id
    AND r.weekday = v_weekday
    AND r.start_time <= v_local_start
    AND r.end_time >= v_local_end
    AND (EXTRACT(EPOCH FROM (p_slot_end - p_slot_start)) / 60)::int = r.slot_minutes
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'slot_not_available' USING ERRCODE = 'P0001';
  END IF;

  v_offset_minutes := (
    EXTRACT(EPOCH FROM (v_local_start - v_rule.start_time)) / 60
  )::int;

  IF v_offset_minutes < 0 OR MOD(v_offset_minutes, v_rule.slot_minutes) <> 0 THEN
    RAISE EXCEPTION 'slot_misaligned' USING ERRCODE = 'P0001';
  END IF;

  PERFORM pg_advisory_xact_lock(
    hashtext(v_bakery.id::text || p_slot_start::text)
  );

  SELECT count(*)::int INTO v_count
  FROM public.bookings bk
  WHERE bk.bakery_id = v_bakery.id
    AND bk.slot_start = p_slot_start
    AND bk.status IN ('pending', 'confirmed');

  IF v_count >= v_rule.capacity THEN
    RAISE EXCEPTION 'slot_full' USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO public.bookings (
    bakery_id,
    customer_name,
    customer_phone,
    customer_email,
    locale,
    slot_start,
    slot_end,
    notes,
    status
  ) VALUES (
    v_bakery.id,
    v_name,
    v_phone,
    v_email,
    p_locale,
    p_slot_start,
    p_slot_end,
    v_notes,
    'pending'
  )
  RETURNING * INTO v_booking;

  RETURN v_booking;
END;
$$;

REVOKE ALL ON FUNCTION public.create_booking(
  text, text, text, text, text, timestamptz, timestamptz, text
) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_booking(
  text, text, text, text, text, timestamptz, timestamptz, text
) TO anon, authenticated;

-- Occupancy without exposing customer PII
CREATE OR REPLACE FUNCTION public.get_slot_occupancy(
  p_bakery_slug text,
  p_from timestamptz,
  p_to timestamptz
)
RETURNS TABLE (slot_start timestamptz, booked int)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_bakery_id uuid;
BEGIN
  SELECT b.id INTO v_bakery_id
  FROM public.bakeries b
  WHERE b.slug = p_bakery_slug;

  IF v_bakery_id IS NULL THEN
    RETURN;
  END IF;

  IF p_from IS NULL OR p_to IS NULL OR p_from >= p_to THEN
    RAISE EXCEPTION 'invalid_range' USING ERRCODE = '22023';
  END IF;

  IF p_to > p_from + interval '31 days' THEN
    RAISE EXCEPTION 'range_too_large' USING ERRCODE = '22023';
  END IF;

  RETURN QUERY
  SELECT bk.slot_start, count(*)::int AS booked
  FROM public.bookings bk
  WHERE bk.bakery_id = v_bakery_id
    AND bk.slot_start >= p_from
    AND bk.slot_start < p_to
    AND bk.status IN ('pending', 'confirmed')
  GROUP BY bk.slot_start;
END;
$$;

REVOKE ALL ON FUNCTION public.get_slot_occupancy(text, timestamptz, timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_slot_occupancy(text, timestamptz, timestamptz)
  TO anon, authenticated;

-- Onboarding: bakery + owner membership
CREATE OR REPLACE FUNCTION public.create_bakery_with_owner(
  p_name text,
  p_slug text,
  p_timezone text DEFAULT 'America/Sao_Paulo',
  p_locale_default text DEFAULT 'pt'
)
RETURNS public.bakeries
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_bakery public.bakeries%ROWTYPE;
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '42501';
  END IF;

  IF p_locale_default NOT IN ('pt', 'en') THEN
    RAISE EXCEPTION 'invalid_locale' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.bakeries (name, slug, timezone, locale_default, created_by)
  VALUES (
    trim(both FROM p_name),
    lower(trim(both FROM p_slug)),
    coalesce(nullif(trim(both FROM p_timezone), ''), 'America/Sao_Paulo'),
    p_locale_default,
    v_uid
  )
  RETURNING * INTO v_bakery;

  INSERT INTO public.bakery_members (bakery_id, user_id, role)
  VALUES (v_bakery.id, v_uid, 'owner');

  RETURN v_bakery;
END;
$$;

REVOKE ALL ON FUNCTION public.create_bakery_with_owner(text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_bakery_with_owner(text, text, text, text)
  TO authenticated;

-- Public confirmation summary by booking UUID (no phone/email)
CREATE OR REPLACE FUNCTION public.get_booking_summary(p_booking_id uuid)
RETURNS TABLE (
  id uuid,
  bakery_name text,
  bakery_slug text,
  timezone text,
  customer_name text,
  slot_start timestamptz,
  slot_end timestamptz,
  status text,
  notes text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT
    bk.id,
    b.name,
    b.slug,
    b.timezone,
    bk.customer_name,
    bk.slot_start,
    bk.slot_end,
    bk.status,
    bk.notes
  FROM public.bookings bk
  JOIN public.bakeries b ON b.id = bk.bakery_id
  WHERE bk.id = p_booking_id;
END;
$$;

REVOKE ALL ON FUNCTION public.get_booking_summary(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_booking_summary(uuid) TO anon, authenticated;

-- ---------------------------------------------------------------------------
-- RLS (no allow-all policies)
-- ---------------------------------------------------------------------------

ALTER TABLE public.bakeries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bakery_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.availability_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;

-- bakeries
CREATE POLICY bakeries_select_public
  ON public.bakeries FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY bakeries_insert_authenticated
  ON public.bakeries FOR INSERT
  TO authenticated
  WITH CHECK (created_by = auth.uid());

CREATE POLICY bakeries_update_member
  ON public.bakeries FOR UPDATE
  TO authenticated
  USING (public.is_bakery_member(id))
  WITH CHECK (public.is_bakery_member(id));

-- bakery_members
CREATE POLICY bakery_members_select_own
  ON public.bakery_members FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR public.is_bakery_member(bakery_id)
  );

CREATE POLICY bakery_members_insert_owner_bootstrap
  ON public.bakery_members FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND role = 'owner'
    AND EXISTS (
      SELECT 1 FROM public.bakeries b
      WHERE b.id = bakery_id AND b.created_by = auth.uid()
    )
  );

-- products
CREATE POLICY products_select_active_or_member
  ON public.products FOR SELECT
  TO anon, authenticated
  USING (active = true OR public.is_bakery_member(bakery_id));

CREATE POLICY products_insert_member
  ON public.products FOR INSERT
  TO authenticated
  WITH CHECK (public.is_bakery_member(bakery_id));

CREATE POLICY products_update_member
  ON public.products FOR UPDATE
  TO authenticated
  USING (public.is_bakery_member(bakery_id))
  WITH CHECK (public.is_bakery_member(bakery_id));

CREATE POLICY products_delete_member
  ON public.products FOR DELETE
  TO authenticated
  USING (public.is_bakery_member(bakery_id));

-- availability_rules: public read for scheduling UI; members write
CREATE POLICY availability_rules_select_public
  ON public.availability_rules FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY availability_rules_insert_member
  ON public.availability_rules FOR INSERT
  TO authenticated
  WITH CHECK (public.is_bakery_member(bakery_id));

CREATE POLICY availability_rules_update_member
  ON public.availability_rules FOR UPDATE
  TO authenticated
  USING (public.is_bakery_member(bakery_id))
  WITH CHECK (public.is_bakery_member(bakery_id));

CREATE POLICY availability_rules_delete_member
  ON public.availability_rules FOR DELETE
  TO authenticated
  USING (public.is_bakery_member(bakery_id));

-- bookings: members only for direct table access
-- Public creation MUST go through create_booking() SECURITY DEFINER
CREATE POLICY bookings_select_member
  ON public.bookings FOR SELECT
  TO authenticated
  USING (public.is_bakery_member(bakery_id));

CREATE POLICY bookings_update_member
  ON public.bookings FOR UPDATE
  TO authenticated
  USING (public.is_bakery_member(bakery_id))
  WITH CHECK (public.is_bakery_member(bakery_id));

COMMENT ON POLICY bakeries_select_public ON public.bakeries IS
  'Public may read bakery profile (name/slug/timezone) for booking pages.';
COMMENT ON POLICY bookings_select_member ON public.bookings IS
  'Only bakery members can read booking PII; never cross-bakery.';
COMMENT ON FUNCTION public.create_booking IS
  'Atomic booking with advisory lock + capacity check. Callable by anon.';
