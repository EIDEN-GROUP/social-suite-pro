-- =============================================================================
-- Twino SaaS: workspaces (agencies), members, invites, plans, limits, billing.
--
-- Before this migration the app had one tenant: every studio user was a
-- superadmin and saw every client. After it:
--   * an organization (workspace) owns clients (companies) and everything under
--     them; RLS only shows a user the rows of their own workspace;
--   * a user belongs to exactly one workspace (owner | admin | member);
--   * `superadmin` keeps its meaning as the Twino platform owner (EIDEN). It
--     no longer grants blanket access to customer data in the studio; the
--     platform area reads through audited server functions instead;
--   * existing data moves into an internal "EIDEN Group" workspace and all
--     current superadmins become its owner/admins, so nothing changes for them.
--
-- Idempotent where practical. Run once in the SQL editor.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Plans (prices excl. VAT; NULL limit = unlimited)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.plans (
  code text PRIMARY KEY,
  name text NOT NULL,
  price_mad integer NOT NULL,          -- per month, monthly billing
  price_eur integer NOT NULL,
  rooms integer,                       -- active client rooms included
  members integer,                     -- team seats
  review_posts_month integer,          -- posts created per month (Free only)
  storage_gb_per_room integer NOT NULL DEFAULT 2,
  extra_rooms_allowed boolean NOT NULL DEFAULT false,
  publishing boolean NOT NULL DEFAULT false,
  analytics boolean NOT NULL DEFAULT false,
  two_step boolean NOT NULL DEFAULT false,
  client_report boolean NOT NULL DEFAULT false,
  white_label boolean NOT NULL DEFAULT false,
  badge boolean NOT NULL DEFAULT false, -- "Reviewed with Twino" on review links
  public boolean NOT NULL DEFAULT true,
  sort integer NOT NULL DEFAULT 0
);
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.plans TO anon, authenticated;
GRANT ALL ON public.plans TO service_role;
DROP POLICY IF EXISTS "Anyone reads plans" ON public.plans;
CREATE POLICY "Anyone reads plans" ON public.plans FOR SELECT TO anon, authenticated USING (true);

INSERT INTO public.plans
  (code, name, price_mad, price_eur, rooms, members, review_posts_month, storage_gb_per_room,
   extra_rooms_allowed, publishing, analytics, two_step, client_report, white_label, badge, public, sort)
VALUES
  ('free',    'Free',    0,    0,   1,  1,    20,   1, false, false, false, false, false, false, true,  true, 0),
  ('solo',    'Solo',    249,  24,  3,  1,    NULL, 2, true,  true,  true,  false, false, false, false, true, 1),
  ('studio',  'Studio',  690,  79,  10, NULL, NULL, 2, true,  true,  true,  true,  true,  false, false, true, 2),
  ('agency',  'Agency',  1490, 169, 25, NULL, NULL, 2, true,  true,  true,  true,  true,  true,  false, true, 3),
  ('network', 'Network', 2990, 299, 50, NULL, NULL, 2, true,  true,  true,  true,  true,  true,  false, true, 4)
ON CONFLICT (code) DO NOTHING;

-- Add-on prices (per month, excl. VAT)
CREATE TABLE IF NOT EXISTS public.billing_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  extra_room_mad integer NOT NULL DEFAULT 79,
  extra_room_eur integer NOT NULL DEFAULT 7,
  x_account_mad integer NOT NULL DEFAULT 49,
  x_account_eur integer NOT NULL DEFAULT 5,
  vat_rate numeric(5,2) NOT NULL DEFAULT 20,
  trial_days integer NOT NULL DEFAULT 14,
  founding_discount_pct integer NOT NULL DEFAULT 40,
  payment_instructions text,           -- shown to customers; set by EIDEN
  -- seller identity printed on invoices (set by EIDEN in the platform area)
  seller_name text,
  seller_address text,
  seller_ice text,
  seller_rc text,
  seller_if text,
  seller_email text
);
ALTER TABLE public.billing_settings
  ADD COLUMN IF NOT EXISTS seller_name text,
  ADD COLUMN IF NOT EXISTS seller_address text,
  ADD COLUMN IF NOT EXISTS seller_ice text,
  ADD COLUMN IF NOT EXISTS seller_rc text,
  ADD COLUMN IF NOT EXISTS seller_if text,
  ADD COLUMN IF NOT EXISTS seller_email text;
ALTER TABLE public.billing_settings ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.billing_settings TO anon, authenticated;
GRANT ALL ON public.billing_settings TO service_role;
DROP POLICY IF EXISTS "Anyone reads billing settings" ON public.billing_settings;
CREATE POLICY "Anyone reads billing settings" ON public.billing_settings FOR SELECT TO anon, authenticated USING (true);
INSERT INTO public.billing_settings (id) VALUES (true) ON CONFLICT DO NOTHING;

-- -----------------------------------------------------------------------------
-- 2. Organizations, members, invites
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  slug text NOT NULL UNIQUE,
  plan_code text NOT NULL DEFAULT 'studio' REFERENCES public.plans(code),
  status text NOT NULL DEFAULT 'trialing'
    CHECK (status IN ('trialing', 'active', 'past_due', 'locked', 'canceled')),
  billing_cycle text NOT NULL DEFAULT 'monthly' CHECK (billing_cycle IN ('monthly', 'yearly')),
  currency text NOT NULL DEFAULT 'MAD' CHECK (currency IN ('MAD', 'EUR')),
  trial_ends_at timestamptz,
  current_period_end timestamptz,
  extra_rooms integer NOT NULL DEFAULT 0 CHECK (extra_rooms >= 0),
  x_accounts integer NOT NULL DEFAULT 0 CHECK (x_accounts >= 0),
  founding boolean NOT NULL DEFAULT false,
  internal boolean NOT NULL DEFAULT false,  -- EIDEN's own workspace: never billed or limited
  two_step boolean NOT NULL DEFAULT false,  -- team approves before the client sees a post
  logo_url text,
  brand_color text,
  billing_name text,
  billing_ice text,
  billing_address text,
  billing_email text,
  phone text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
GRANT SELECT, UPDATE ON public.organizations TO authenticated;
GRANT ALL ON public.organizations TO service_role;

CREATE TABLE IF NOT EXISTS public.organization_members (
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE, -- one workspace per user
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (organization_id, user_id)
);
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.organization_members TO authenticated;
GRANT ALL ON public.organization_members TO service_role;

CREATE TABLE IF NOT EXISTS public.organization_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  email text NOT NULL,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  token uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  invited_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT now() + interval '7 days',
  accepted_at timestamptz
);
ALTER TABLE public.organization_invites ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.organization_invites TO authenticated;
GRANT ALL ON public.organization_invites TO service_role;
CREATE INDEX IF NOT EXISTS idx_invites_org ON public.organization_invites(organization_id);

-- Upgrade / add-on requests from customers (billing is manual for now)
CREATE TABLE IF NOT EXISTS public.plan_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  plan_code text REFERENCES public.plans(code),
  extra_rooms integer,
  billing_cycle text CHECK (billing_cycle IN ('monthly', 'yearly')),
  note text CHECK (note IS NULL OR char_length(note) <= 1000),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'done', 'declined')),
  requested_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  handled_at timestamptz
);
ALTER TABLE public.plan_requests ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT ON public.plan_requests TO authenticated;
GRANT ALL ON public.plan_requests TO service_role;

-- -----------------------------------------------------------------------------
-- 3. Invoices and payments (manual billing in MAD; EIDEN records payments)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE RESTRICT,
  number text UNIQUE,                       -- TWN-YYYY-NNNN, set when issued
  status text NOT NULL DEFAULT 'issued' CHECK (status IN ('draft', 'issued', 'paid', 'void')),
  currency text NOT NULL DEFAULT 'MAD',
  lines jsonb NOT NULL DEFAULT '[]'::jsonb, -- [{label, qty, unit}]
  subtotal numeric(12,2) NOT NULL DEFAULT 0,
  vat_rate numeric(5,2) NOT NULL DEFAULT 20,
  vat numeric(12,2) NOT NULL DEFAULT 0,
  total numeric(12,2) NOT NULL DEFAULT 0,
  paid numeric(12,2) NOT NULL DEFAULT 0,
  period_start date,
  period_end date,
  issued_at timestamptz,
  due_at timestamptz,
  notes text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.invoices TO authenticated;
GRANT ALL ON public.invoices TO service_role;
CREATE INDEX IF NOT EXISTS idx_invoices_org ON public.invoices(organization_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE RESTRICT,
  invoice_id uuid REFERENCES public.invoices(id) ON DELETE SET NULL,
  amount numeric(12,2) NOT NULL CHECK (amount > 0),
  method text NOT NULL CHECK (method IN ('transfer', 'cash', 'wafacash', 'cheque', 'card', 'other')),
  reference text,
  received_at timestamptz NOT NULL DEFAULT now(),
  recorded_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.payments TO authenticated;
GRANT ALL ON public.payments TO service_role;
CREATE INDEX IF NOT EXISTS idx_payments_org ON public.payments(organization_id, received_at DESC);

CREATE SEQUENCE IF NOT EXISTS public.invoice_number_seq;

-- TWN-<year>-<0001>, one running sequence (never reused). Platform only.
CREATE OR REPLACE FUNCTION public.next_invoice_number()
RETURNS text LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = public AS $$
  SELECT 'TWN-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.invoice_number_seq')::text, 4, '0')
$$;
REVOKE EXECUTE ON FUNCTION public.next_invoice_number() FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.next_invoice_number() TO service_role;

-- -----------------------------------------------------------------------------
-- 4. Tenant column on existing tables
-- -----------------------------------------------------------------------------
ALTER TABLE public.companies ADD COLUMN IF NOT EXISTS organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE;
ALTER TABLE public.companies ADD COLUMN IF NOT EXISTS archived_at timestamptz;
ALTER TABLE public.posts ADD COLUMN IF NOT EXISTS organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE;
ALTER TABLE public.posts ADD COLUMN IF NOT EXISTS team_approved_at timestamptz;
ALTER TABLE public.posts ADD COLUMN IF NOT EXISTS team_approved_by uuid;
ALTER TABLE public.highlights ADD COLUMN IF NOT EXISTS organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE;
ALTER TABLE public.post_comments ADD COLUMN IF NOT EXISTS organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE;
ALTER TABLE public.social_accounts ADD COLUMN IF NOT EXISTS organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE;
ALTER TABLE public.publishing_jobs ADD COLUMN IF NOT EXISTS organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE;
ALTER TABLE public.integration_events ADD COLUMN IF NOT EXISTS organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE;
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_companies_org ON public.companies(organization_id, created_at);
CREATE INDEX IF NOT EXISTS idx_posts_org ON public.posts(organization_id, created_at);
CREATE INDEX IF NOT EXISTS idx_social_accounts_org ON public.social_accounts(organization_id);
CREATE INDEX IF NOT EXISTS idx_jobs_org ON public.publishing_jobs(organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_org ON public.notifications(organization_id, created_at DESC);

-- -----------------------------------------------------------------------------
-- 5. Helpers
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.try_uuid(_v text)
RETURNS uuid LANGUAGE plpgsql IMMUTABLE AS $$
BEGIN RETURN _v::uuid; EXCEPTION WHEN others THEN RETURN NULL; END $$;

CREATE OR REPLACE FUNCTION public.my_org_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid()
$$;

CREATE OR REPLACE FUNCTION public.my_org_role()
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT role FROM public.organization_members WHERE user_id = auth.uid()
$$;

CREATE OR REPLACE FUNCTION public.is_org_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce(public.my_org_role() IN ('owner', 'admin'), false)
$$;

-- The plan an organization is actually on right now: an expired trial falls
-- back to Free until EIDEN activates a paid plan.
CREATE OR REPLACE FUNCTION public.org_effective_plan(_org uuid)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE
    WHEN o.internal THEN 'network'
    WHEN o.status = 'trialing' AND o.trial_ends_at IS NOT NULL AND o.trial_ends_at < now() THEN 'free'
    WHEN o.status = 'canceled' THEN 'free'
    ELSE o.plan_code END
  FROM public.organizations o WHERE o.id = _org
$$;

CREATE OR REPLACE FUNCTION public.org_room_limit(_org uuid)
RETURNS integer LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE
    WHEN o.internal THEN NULL
    ELSE p.rooms + CASE WHEN p.extra_rooms_allowed THEN o.extra_rooms ELSE 0 END END
  FROM public.organizations o
  JOIN public.plans p ON p.code = public.org_effective_plan(o.id)
  WHERE o.id = _org
$$;

-- Can this workspace change data right now? Locked workspaces are read-only.
CREATE OR REPLACE FUNCTION public.org_writable(_org uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce((SELECT status <> 'locked' FROM public.organizations WHERE id = _org), false)
$$;

-- A client room is "live" when it is not archived and fits inside the plan:
-- the oldest N unarchived rooms stay live, newer ones pause after a downgrade.
CREATE OR REPLACE FUNCTION public.company_is_live(_company uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH c AS (SELECT id, organization_id, archived_at FROM public.companies WHERE id = _company)
  SELECT CASE
    WHEN (SELECT archived_at FROM c) IS NOT NULL THEN false
    WHEN (SELECT organization_id FROM c) IS NULL THEN true
    WHEN public.org_room_limit((SELECT organization_id FROM c)) IS NULL THEN true
    ELSE (
      SELECT count(*) FROM public.companies x
      WHERE x.organization_id = (SELECT organization_id FROM c)
        AND x.archived_at IS NULL
        AND (x.created_at, x.id) <= (SELECT created_at, id FROM public.companies WHERE id = _company)
    ) <= public.org_room_limit((SELECT organization_id FROM c))
  END
$$;

CREATE OR REPLACE FUNCTION public.company_in_my_org(_company uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.companies c
    JOIN public.organization_members m ON m.organization_id = c.organization_id
    WHERE c.id = _company AND m.user_id = auth.uid()
  )
$$;

CREATE OR REPLACE FUNCTION public.org_storage_bytes(_org uuid)
RETURNS bigint LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, storage AS $$
  SELECT coalesce(sum((o.metadata->>'size')::bigint), 0)
  FROM storage.objects o
  JOIN public.companies c ON c.id::text = (storage.foldername(o.name))[1]
  WHERE o.bucket_id = 'media' AND c.organization_id = _org
$$;

-- Fill organization_id from the row's client so app code never has to.
CREATE OR REPLACE FUNCTION public.set_org_from_company()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.company_id IS NOT NULL THEN
    SELECT organization_id INTO NEW.organization_id FROM public.companies WHERE id = NEW.company_id;
  END IF;
  RETURN NEW;
END $$;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['posts', 'highlights', 'post_comments', 'social_accounts',
                           'publishing_jobs', 'integration_events', 'notifications'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%s_org ON public.%I', t, t);
    EXECUTE format('CREATE TRIGGER trg_%s_org BEFORE INSERT OR UPDATE OF company_id ON public.%I
                    FOR EACH ROW EXECUTE FUNCTION public.set_org_from_company()', t, t);
  END LOOP;
END $$;

-- New clients land in the creator's workspace.
ALTER TABLE public.companies ALTER COLUMN organization_id SET DEFAULT public.my_org_id();

-- -----------------------------------------------------------------------------
-- 6. Plan limits (enforced in the database, not only in the UI)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.enforce_room_limit()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE lim integer; used integer;
BEGIN
  IF NEW.organization_id IS NULL OR NEW.archived_at IS NOT NULL THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' AND OLD.archived_at IS NULL AND OLD.organization_id = NEW.organization_id THEN
    RETURN NEW; -- an ordinary edit of an active room
  END IF;
  lim := public.org_room_limit(NEW.organization_id);
  IF lim IS NULL THEN RETURN NEW; END IF;
  SELECT count(*) INTO used FROM public.companies
   WHERE organization_id = NEW.organization_id AND archived_at IS NULL AND id <> NEW.id;
  IF used >= lim THEN
    RAISE EXCEPTION 'PLAN_LIMIT_ROOMS: your plan includes % client room(s). Archive a client or upgrade to add another.', lim
      USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_companies_room_limit ON public.companies;
CREATE TRIGGER trg_companies_room_limit BEFORE INSERT OR UPDATE OF archived_at, organization_id ON public.companies
  FOR EACH ROW EXECUTE FUNCTION public.enforce_room_limit();

CREATE OR REPLACE FUNCTION public.enforce_member_limit()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE lim integer; used integer;
BEGIN
  SELECT CASE WHEN o.internal THEN NULL ELSE p.members END INTO lim
    FROM public.organizations o JOIN public.plans p ON p.code = public.org_effective_plan(o.id)
   WHERE o.id = NEW.organization_id;
  IF lim IS NULL THEN RETURN NEW; END IF;
  SELECT count(*) INTO used FROM public.organization_members WHERE organization_id = NEW.organization_id;
  IF used >= lim THEN
    RAISE EXCEPTION 'PLAN_LIMIT_MEMBERS: your plan includes % team seat(s). Upgrade to Studio for an unlimited team.', lim
      USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_members_limit ON public.organization_members;
CREATE TRIGGER trg_members_limit BEFORE INSERT ON public.organization_members
  FOR EACH ROW EXECUTE FUNCTION public.enforce_member_limit();

CREATE OR REPLACE FUNCTION public.enforce_post_limits()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE lim integer; used integer;
BEGIN
  IF NEW.organization_id IS NULL THEN RETURN NEW; END IF;
  IF NOT public.org_writable(NEW.organization_id) THEN
    RAISE EXCEPTION 'WORKSPACE_LOCKED: this workspace is read-only until the account is settled.' USING ERRCODE = 'P0001';
  END IF;
  IF NOT public.company_is_live(NEW.company_id) THEN
    RAISE EXCEPTION 'ROOM_PAUSED: this client room is paused. Archive another client or upgrade to reopen it.' USING ERRCODE = 'P0001';
  END IF;
  SELECT p.review_posts_month INTO lim FROM public.plans p WHERE p.code = public.org_effective_plan(NEW.organization_id);
  IF lim IS NOT NULL THEN
    SELECT count(*) INTO used FROM public.posts
     WHERE organization_id = NEW.organization_id AND created_at >= date_trunc('month', now());
    IF used >= lim THEN
      RAISE EXCEPTION 'PLAN_LIMIT_POSTS: the Free plan includes % posts a month. Upgrade for unlimited posts.', lim
        USING ERRCODE = 'P0001';
    END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_posts_zlimits ON public.posts;
-- runs after trg_posts_org (alphabetical order of trigger names)
CREATE TRIGGER trg_posts_zlimits BEFORE INSERT ON public.posts
  FOR EACH ROW EXECUTE FUNCTION public.enforce_post_limits();

-- Members cannot be demoted below one owner.
CREATE OR REPLACE FUNCTION public.keep_one_owner()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  -- Only guards app requests: deleting a user from the dashboard / service role
  -- (which cascades here) must still work; EIDEN reassigns an owner afterwards.
  IF coalesce(auth.role(), '') = 'authenticated'
     AND OLD.role = 'owner' AND (TG_OP = 'DELETE' OR NEW.role <> 'owner') THEN
    IF NOT EXISTS (SELECT 1 FROM public.organization_members
                    WHERE organization_id = OLD.organization_id AND role = 'owner' AND user_id <> OLD.user_id)
       AND EXISTS (SELECT 1 FROM public.organizations WHERE id = OLD.organization_id) THEN
      RAISE EXCEPTION 'LAST_OWNER: a workspace needs at least one owner.' USING ERRCODE = 'P0001';
    END IF;
  END IF;
  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END $$;
DROP TRIGGER IF EXISTS trg_members_owner ON public.organization_members;
CREATE TRIGGER trg_members_owner BEFORE UPDATE OR DELETE ON public.organization_members
  FOR EACH ROW EXECUTE FUNCTION public.keep_one_owner();

-- Plan / status / limits are set by EIDEN only (service role). Customers may
-- edit their profile fields.
CREATE OR REPLACE FUNCTION public.guard_org_update()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF coalesce(auth.role(), '') = 'authenticated' THEN
    IF NEW.plan_code IS DISTINCT FROM OLD.plan_code OR NEW.status IS DISTINCT FROM OLD.status
       OR NEW.trial_ends_at IS DISTINCT FROM OLD.trial_ends_at
       OR NEW.current_period_end IS DISTINCT FROM OLD.current_period_end
       OR NEW.extra_rooms IS DISTINCT FROM OLD.extra_rooms OR NEW.x_accounts IS DISTINCT FROM OLD.x_accounts
       OR NEW.founding IS DISTINCT FROM OLD.founding OR NEW.internal IS DISTINCT FROM OLD.internal
       OR NEW.slug IS DISTINCT FROM OLD.slug OR NEW.billing_cycle IS DISTINCT FROM OLD.billing_cycle
       OR NEW.currency IS DISTINCT FROM OLD.currency OR NEW.created_by IS DISTINCT FROM OLD.created_by THEN
      RAISE EXCEPTION 'Only Twino can change the plan or billing status of a workspace.' USING ERRCODE = '42501';
    END IF;
    IF NEW.logo_url IS DISTINCT FROM OLD.logo_url OR NEW.brand_color IS DISTINCT FROM OLD.brand_color THEN
      IF NOT (SELECT white_label FROM public.plans WHERE code = public.org_effective_plan(NEW.id)) THEN
        RAISE EXCEPTION 'PLAN_FEATURE: your logo on review links is part of the Agency plan.' USING ERRCODE = 'P0001';
      END IF;
    END IF;
    IF NEW.two_step AND NOT OLD.two_step THEN
      IF NOT (SELECT two_step FROM public.plans WHERE code = public.org_effective_plan(NEW.id)) THEN
        RAISE EXCEPTION 'PLAN_FEATURE: two-step approval starts on the Studio plan.' USING ERRCODE = 'P0001';
      END IF;
    END IF;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_org_guard ON public.organizations;
CREATE TRIGGER trg_org_guard BEFORE UPDATE ON public.organizations
  FOR EACH ROW EXECUTE FUNCTION public.guard_org_update();

-- -----------------------------------------------------------------------------
-- 7. RPCs used by the app
-- -----------------------------------------------------------------------------
-- Sign-up: create a workspace for the calling user (who must not have one).
CREATE OR REPLACE FUNCTION public.create_organization(_name text, _phone text DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); org uuid; base text; s text; n integer := 0; days integer;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Unauthorized' USING ERRCODE = '42501'; END IF;
  IF EXISTS (SELECT 1 FROM public.organization_members WHERE user_id = uid) THEN
    RAISE EXCEPTION 'You already belong to a workspace.' USING ERRCODE = 'P0001';
  END IF;
  _name := btrim(coalesce(_name, ''));
  IF char_length(_name) < 2 OR char_length(_name) > 80 THEN
    RAISE EXCEPTION 'Workspace name must be 2 to 80 characters.' USING ERRCODE = 'P0001';
  END IF;
  base := trim(both '-' from regexp_replace(lower(_name), '[^a-z0-9]+', '-', 'g'));
  IF base = '' THEN base := 'workspace'; END IF;
  s := left(base, 40);
  WHILE EXISTS (SELECT 1 FROM public.organizations WHERE slug = s) LOOP
    n := n + 1; s := left(base, 36) || '-' || n;
  END LOOP;
  SELECT trial_days INTO days FROM public.billing_settings LIMIT 1;
  INSERT INTO public.organizations (name, slug, plan_code, status, trial_ends_at, created_by, phone)
  VALUES (_name, s, 'studio', 'trialing', now() + make_interval(days => coalesce(days, 14)), uid,
          nullif(btrim(coalesce(_phone, '')), ''))
  RETURNING id INTO org;
  INSERT INTO public.organization_members (organization_id, user_id, role) VALUES (org, uid, 'owner');
  RETURN org;
END $$;

-- Invite a teammate (owner/admin). Returns the invite token for the link.
CREATE OR REPLACE FUNCTION public.invite_member(_email text, _role text DEFAULT 'member')
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE org uuid := public.my_org_id(); tok uuid; lim integer; used integer;
BEGIN
  IF org IS NULL OR NOT public.is_org_admin() THEN
    RAISE EXCEPTION 'Only owners and admins can invite.' USING ERRCODE = '42501';
  END IF;
  IF _role NOT IN ('admin', 'member') THEN RAISE EXCEPTION 'Unknown role.' USING ERRCODE = 'P0001'; END IF;
  _email := lower(btrim(coalesce(_email, '')));
  IF _email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN RAISE EXCEPTION 'Enter a valid email.' USING ERRCODE = 'P0001'; END IF;
  SELECT CASE WHEN o.internal THEN NULL ELSE p.members END INTO lim
    FROM public.organizations o JOIN public.plans p ON p.code = public.org_effective_plan(o.id) WHERE o.id = org;
  IF lim IS NOT NULL THEN
    SELECT count(*) INTO used FROM public.organization_members WHERE organization_id = org;
    IF used >= lim THEN
      RAISE EXCEPTION 'PLAN_LIMIT_MEMBERS: your plan includes % team seat(s). Upgrade to Studio for an unlimited team.', lim USING ERRCODE = 'P0001';
    END IF;
  END IF;
  DELETE FROM public.organization_invites WHERE organization_id = org AND email = _email AND accepted_at IS NULL;
  INSERT INTO public.organization_invites (organization_id, email, role, invited_by)
  VALUES (org, _email, _role, auth.uid()) RETURNING token INTO tok;
  RETURN tok;
END $$;

-- Public preview of an invite (for the join page), without exposing much.
CREATE OR REPLACE FUNCTION public.invite_preview(_token uuid)
RETURNS TABLE (organization_name text, email text, role text, expired boolean, accepted boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT o.name, i.email, i.role, i.expires_at < now(), i.accepted_at IS NOT NULL
  FROM public.organization_invites i JOIN public.organizations o ON o.id = i.organization_id
  WHERE i.token = _token
$$;

CREATE OR REPLACE FUNCTION public.accept_invite(_token uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); inv public.organization_invites%ROWTYPE; mail text;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Unauthorized' USING ERRCODE = '42501'; END IF;
  SELECT * INTO inv FROM public.organization_invites WHERE token = _token FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'This invite link is not valid.' USING ERRCODE = 'P0001'; END IF;
  IF inv.accepted_at IS NOT NULL THEN RAISE EXCEPTION 'This invite was already used.' USING ERRCODE = 'P0001'; END IF;
  IF inv.expires_at < now() THEN RAISE EXCEPTION 'This invite has expired. Ask for a new one.' USING ERRCODE = 'P0001'; END IF;
  SELECT lower(email) INTO mail FROM auth.users WHERE id = uid;
  IF mail IS DISTINCT FROM inv.email THEN
    RAISE EXCEPTION 'This invite was sent to %. Sign in with that email.', inv.email USING ERRCODE = 'P0001';
  END IF;
  IF EXISTS (SELECT 1 FROM public.organization_members WHERE user_id = uid) THEN
    RAISE EXCEPTION 'Your account already belongs to a workspace.' USING ERRCODE = 'P0001';
  END IF;
  INSERT INTO public.organization_members (organization_id, user_id, role) VALUES (inv.organization_id, uid, inv.role);
  UPDATE public.organization_invites SET accepted_at = now() WHERE id = inv.id;
  RETURN inv.organization_id;
END $$;

CREATE OR REPLACE FUNCTION public.set_member_role(_user uuid, _role text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE org uuid := public.my_org_id(); me text := public.my_org_role(); target text;
BEGIN
  IF org IS NULL OR me NOT IN ('owner', 'admin') THEN RAISE EXCEPTION 'Not allowed.' USING ERRCODE = '42501'; END IF;
  IF _role NOT IN ('owner', 'admin', 'member') THEN RAISE EXCEPTION 'Unknown role.' USING ERRCODE = 'P0001'; END IF;
  SELECT role INTO target FROM public.organization_members WHERE organization_id = org AND user_id = _user;
  IF target IS NULL THEN RAISE EXCEPTION 'Not a member of this workspace.' USING ERRCODE = 'P0001'; END IF;
  IF me = 'admin' AND (target = 'owner' OR _role = 'owner') THEN
    RAISE EXCEPTION 'Only an owner can change owners.' USING ERRCODE = '42501';
  END IF;
  UPDATE public.organization_members SET role = _role WHERE organization_id = org AND user_id = _user;
END $$;

CREATE OR REPLACE FUNCTION public.remove_member(_user uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE org uuid := public.my_org_id(); me text := public.my_org_role(); target text;
BEGIN
  IF org IS NULL THEN RAISE EXCEPTION 'Not allowed.' USING ERRCODE = '42501'; END IF;
  SELECT role INTO target FROM public.organization_members WHERE organization_id = org AND user_id = _user;
  IF target IS NULL THEN RAISE EXCEPTION 'Not a member of this workspace.' USING ERRCODE = 'P0001'; END IF;
  IF _user <> auth.uid() THEN
    IF me NOT IN ('owner', 'admin') OR (me = 'admin' AND target = 'owner') THEN
      RAISE EXCEPTION 'Not allowed.' USING ERRCODE = '42501';
    END IF;
  END IF;
  DELETE FROM public.organization_members WHERE organization_id = org AND user_id = _user;
END $$;

CREATE OR REPLACE FUNCTION public.revoke_invite(_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_org_admin() THEN RAISE EXCEPTION 'Not allowed.' USING ERRCODE = '42501'; END IF;
  DELETE FROM public.organization_invites WHERE id = _id AND organization_id = public.my_org_id() AND accepted_at IS NULL;
END $$;

-- Team list with emails (auth.users is not readable from the browser).
CREATE OR REPLACE FUNCTION public.list_org_members()
RETURNS TABLE (user_id uuid, email text, name text, avatar_url text, role text, created_at timestamptz, last_sign_in_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT m.user_id, u.email::text,
         coalesce(u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'name'),
         u.raw_user_meta_data->>'avatar_url', m.role, m.created_at, u.last_sign_in_at
  FROM public.organization_members m JOIN auth.users u ON u.id = m.user_id
  WHERE m.organization_id = public.my_org_id()
  ORDER BY CASE m.role WHEN 'owner' THEN 0 WHEN 'admin' THEN 1 ELSE 2 END, m.created_at
$$;

-- Usage snapshot for the billing page and the limit meters.
CREATE OR REPLACE FUNCTION public.my_org_usage()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'organization_id', o.id,
    'effective_plan', public.org_effective_plan(o.id),
    'room_limit', public.org_room_limit(o.id),
    'rooms_used', (SELECT count(*) FROM public.companies c WHERE c.organization_id = o.id AND c.archived_at IS NULL),
    'rooms_archived', (SELECT count(*) FROM public.companies c WHERE c.organization_id = o.id AND c.archived_at IS NOT NULL),
    'members', (SELECT count(*) FROM public.organization_members m WHERE m.organization_id = o.id),
    'pending_invites', (SELECT count(*) FROM public.organization_invites i WHERE i.organization_id = o.id AND i.accepted_at IS NULL AND i.expires_at > now()),
    'posts_this_month', (SELECT count(*) FROM public.posts p WHERE p.organization_id = o.id AND p.created_at >= date_trunc('month', now())),
    'storage_bytes', public.org_storage_bytes(o.id)
  )
  FROM public.organizations o WHERE o.id = public.my_org_id()
$$;

-- -----------------------------------------------------------------------------
-- 8. Row level security
-- -----------------------------------------------------------------------------
-- organizations
DROP POLICY IF EXISTS "Members read their workspace" ON public.organizations;
CREATE POLICY "Members read their workspace" ON public.organizations FOR SELECT TO authenticated
  USING (id = public.my_org_id());
DROP POLICY IF EXISTS "Admins update their workspace" ON public.organizations;
CREATE POLICY "Admins update their workspace" ON public.organizations FOR UPDATE TO authenticated
  USING (id = public.my_org_id() AND public.is_org_admin())
  WITH CHECK (id = public.my_org_id());

DROP POLICY IF EXISTS "Members read teammates" ON public.organization_members;
CREATE POLICY "Members read teammates" ON public.organization_members FOR SELECT TO authenticated
  USING (organization_id = public.my_org_id());

DROP POLICY IF EXISTS "Admins read invites" ON public.organization_invites;
CREATE POLICY "Admins read invites" ON public.organization_invites FOR SELECT TO authenticated
  USING (organization_id = public.my_org_id() AND public.is_org_admin());

DROP POLICY IF EXISTS "Members read plan requests" ON public.plan_requests;
CREATE POLICY "Members read plan requests" ON public.plan_requests FOR SELECT TO authenticated
  USING (organization_id = public.my_org_id());
DROP POLICY IF EXISTS "Admins request plan changes" ON public.plan_requests;
CREATE POLICY "Admins request plan changes" ON public.plan_requests FOR INSERT TO authenticated
  WITH CHECK (organization_id = public.my_org_id() AND public.is_org_admin() AND status = 'open');

DROP POLICY IF EXISTS "Admins read invoices" ON public.invoices;
CREATE POLICY "Admins read invoices" ON public.invoices FOR SELECT TO authenticated
  USING (organization_id = public.my_org_id() AND public.is_org_admin() AND status <> 'draft');
DROP POLICY IF EXISTS "Admins read payments" ON public.payments;
CREATE POLICY "Admins read payments" ON public.payments FOR SELECT TO authenticated
  USING (organization_id = public.my_org_id() AND public.is_org_admin());

-- companies: replace the single-tenant superadmin policy
DROP POLICY IF EXISTS "Superadmin manages companies" ON public.companies;
DROP POLICY IF EXISTS "Members read clients" ON public.companies;
CREATE POLICY "Members read clients" ON public.companies FOR SELECT TO authenticated
  USING (organization_id = public.my_org_id());
DROP POLICY IF EXISTS "Admins add clients" ON public.companies;
CREATE POLICY "Admins add clients" ON public.companies FOR INSERT TO authenticated
  WITH CHECK (organization_id = public.my_org_id() AND public.is_org_admin() AND public.org_writable(organization_id));
DROP POLICY IF EXISTS "Members edit clients" ON public.companies;
CREATE POLICY "Members edit clients" ON public.companies FOR UPDATE TO authenticated
  USING (organization_id = public.my_org_id() AND public.org_writable(organization_id))
  WITH CHECK (organization_id = public.my_org_id());
DROP POLICY IF EXISTS "Admins delete clients" ON public.companies;
CREATE POLICY "Admins delete clients" ON public.companies FOR DELETE TO authenticated
  USING (organization_id = public.my_org_id() AND public.is_org_admin());

-- content tables: any workspace member, writes blocked while locked
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['posts', 'highlights', 'post_comments'] LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Superadmin manages %s" ON public.%I', t, t);
    EXECUTE format('DROP POLICY IF EXISTS "Superadmin manages post comments" ON public.%I', t);
    EXECUTE format('DROP POLICY IF EXISTS "Members read %s" ON public.%I', t, t);
    EXECUTE format('CREATE POLICY "Members read %s" ON public.%I FOR SELECT TO authenticated
                    USING (organization_id = public.my_org_id())', t, t);
    EXECUTE format('DROP POLICY IF EXISTS "Members write %s" ON public.%I', t, t);
    EXECUTE format('CREATE POLICY "Members write %s" ON public.%I FOR INSERT TO authenticated
                    WITH CHECK (public.company_in_my_org(company_id) AND public.org_writable(public.my_org_id()))', t, t);
    EXECUTE format('DROP POLICY IF EXISTS "Members update %s" ON public.%I', t, t);
    EXECUTE format('CREATE POLICY "Members update %s" ON public.%I FOR UPDATE TO authenticated
                    USING (organization_id = public.my_org_id() AND public.org_writable(organization_id))
                    WITH CHECK (public.company_in_my_org(company_id))', t, t);
    EXECUTE format('DROP POLICY IF EXISTS "Members delete %s" ON public.%I', t, t);
    EXECUTE format('CREATE POLICY "Members delete %s" ON public.%I FOR DELETE TO authenticated
                    USING (organization_id = public.my_org_id() AND public.org_writable(organization_id))', t, t);
  END LOOP;
END $$;

-- publishing tables: read-only to members (writes go through server functions)
DROP POLICY IF EXISTS "Superadmin manages social accounts" ON public.social_accounts;
DROP POLICY IF EXISTS "Members read social accounts" ON public.social_accounts;
CREATE POLICY "Members read social accounts" ON public.social_accounts FOR SELECT TO authenticated
  USING (organization_id = public.my_org_id());
DROP POLICY IF EXISTS "Superadmin manages publishing jobs" ON public.publishing_jobs;
DROP POLICY IF EXISTS "Members read publishing jobs" ON public.publishing_jobs;
CREATE POLICY "Members read publishing jobs" ON public.publishing_jobs FOR SELECT TO authenticated
  USING (organization_id = public.my_org_id());
DROP POLICY IF EXISTS "Superadmin manages publishing attempts" ON public.publishing_attempts;
DROP POLICY IF EXISTS "Members read publishing attempts" ON public.publishing_attempts;
CREATE POLICY "Members read publishing attempts" ON public.publishing_attempts FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.publishing_jobs j WHERE j.id = job_id AND j.organization_id = public.my_org_id()));
DROP POLICY IF EXISTS "Superadmin manages published posts" ON public.published_posts;
DROP POLICY IF EXISTS "Members read published posts" ON public.published_posts;
CREATE POLICY "Members read published posts" ON public.published_posts FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.publishing_jobs j WHERE j.id = job_id AND j.organization_id = public.my_org_id()));
DROP POLICY IF EXISTS "Superadmin manages integration events" ON public.integration_events;
DROP POLICY IF EXISTS "Members read integration events" ON public.integration_events;
CREATE POLICY "Members read integration events" ON public.integration_events FOR SELECT TO authenticated
  USING (organization_id = public.my_org_id());
DROP POLICY IF EXISTS "Superadmin manages publishing audit logs" ON public.publishing_audit_logs;
DROP POLICY IF EXISTS "Members read publishing audit logs" ON public.publishing_audit_logs;
CREATE POLICY "Members read publishing audit logs" ON public.publishing_audit_logs FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.publishing_jobs j WHERE j.id = job_id AND j.organization_id = public.my_org_id()));

DROP POLICY IF EXISTS "Users read own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Superadmin manages notifications" ON public.notifications;
DROP POLICY IF EXISTS "Members read notifications" ON public.notifications;
CREATE POLICY "Members read notifications" ON public.notifications FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR organization_id = public.my_org_id());
DROP POLICY IF EXISTS "Members mark notifications" ON public.notifications;
CREATE POLICY "Members mark notifications" ON public.notifications FOR UPDATE TO authenticated
  USING (user_id = auth.uid() OR organization_id = public.my_org_id())
  WITH CHECK (user_id = auth.uid() OR organization_id = public.my_org_id());

-- storage: files live under <company id>/... or admins/<user id>/...
DROP POLICY IF EXISTS "Auth read media" ON storage.objects;
DROP POLICY IF EXISTS "Auth upload media" ON storage.objects;
DROP POLICY IF EXISTS "Superadmin manage media" ON storage.objects;
DROP POLICY IF EXISTS "Members manage workspace media" ON storage.objects;
CREATE POLICY "Members manage workspace media" ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'media' AND (
    public.company_in_my_org(public.try_uuid((storage.foldername(name))[1]))
    OR ((storage.foldername(name))[1] = 'admins' AND (storage.foldername(name))[2] = auth.uid()::text)
    OR ((storage.foldername(name))[1] = 'orgs' AND (storage.foldername(name))[2] = public.my_org_id()::text
        AND public.is_org_admin())))
  WITH CHECK (bucket_id = 'media' AND (
    (public.company_in_my_org(public.try_uuid((storage.foldername(name))[1]))
      AND public.org_writable(public.my_org_id()))
    OR ((storage.foldername(name))[1] = 'admins' AND (storage.foldername(name))[2] = auth.uid()::text)
    OR ((storage.foldername(name))[1] = 'orgs' AND (storage.foldername(name))[2] = public.my_org_id()::text
        AND public.is_org_admin() AND public.org_writable(public.my_org_id()))));

-- -----------------------------------------------------------------------------
-- 9. Move existing data into EIDEN's internal workspace
-- -----------------------------------------------------------------------------
DO $$
DECLARE org uuid; first_admin uuid;
BEGIN
  IF EXISTS (SELECT 1 FROM public.companies WHERE organization_id IS NULL)
     OR EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'superadmin'
                AND user_id NOT IN (SELECT user_id FROM public.organization_members)) THEN
    SELECT id INTO org FROM public.organizations WHERE slug = 'eiden';
    IF org IS NULL THEN
      INSERT INTO public.organizations (name, slug, plan_code, status, internal)
      VALUES ('EIDEN Group', 'eiden', 'network', 'active', true) RETURNING id INTO org;
    END IF;
    SELECT r.user_id INTO first_admin FROM public.user_roles r
      JOIN auth.users u ON u.id = r.user_id
     WHERE r.role = 'superadmin' ORDER BY u.created_at LIMIT 1;
    INSERT INTO public.organization_members (organization_id, user_id, role)
    SELECT org, r.user_id, CASE WHEN r.user_id = first_admin THEN 'owner' ELSE 'admin' END
      FROM public.user_roles r JOIN auth.users u ON u.id = r.user_id
     WHERE r.role = 'superadmin'
    ON CONFLICT DO NOTHING;
    UPDATE public.companies SET organization_id = org WHERE organization_id IS NULL;
  END IF;
END $$;

UPDATE public.posts x SET organization_id = c.organization_id FROM public.companies c WHERE c.id = x.company_id AND x.organization_id IS NULL;
UPDATE public.highlights x SET organization_id = c.organization_id FROM public.companies c WHERE c.id = x.company_id AND x.organization_id IS NULL;
UPDATE public.post_comments x SET organization_id = c.organization_id FROM public.companies c WHERE c.id = x.company_id AND x.organization_id IS NULL;
UPDATE public.social_accounts x SET organization_id = c.organization_id FROM public.companies c WHERE c.id = x.company_id AND x.organization_id IS NULL;
UPDATE public.publishing_jobs x SET organization_id = c.organization_id FROM public.companies c WHERE c.id = x.company_id AND x.organization_id IS NULL;
UPDATE public.integration_events x SET organization_id = c.organization_id FROM public.companies c WHERE c.id = x.company_id AND x.organization_id IS NULL;
UPDATE public.notifications x SET organization_id = c.organization_id FROM public.companies c WHERE c.id = x.company_id AND x.organization_id IS NULL;
-- notifications without a client belong to EIDEN's workspace
UPDATE public.notifications SET organization_id = (SELECT id FROM public.organizations WHERE slug = 'eiden')
 WHERE organization_id IS NULL;

-- -----------------------------------------------------------------------------
-- 10. Grants
-- -----------------------------------------------------------------------------
REVOKE EXECUTE ON FUNCTION public.set_org_from_company() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.enforce_room_limit() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.enforce_member_limit() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.enforce_post_limits() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.keep_one_owner() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.guard_org_update() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.org_storage_bytes(uuid) FROM public, anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.create_organization(text, text) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.invite_member(text, text) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.accept_invite(uuid) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.set_member_role(uuid, text) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.remove_member(uuid) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.revoke_invite(uuid) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.list_org_members() FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.my_org_usage() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_organization(text, text), public.invite_member(text, text),
  public.accept_invite(uuid), public.set_member_role(uuid, text), public.remove_member(uuid),
  public.revoke_invite(uuid), public.list_org_members(), public.my_org_usage(),
  public.my_org_id(), public.my_org_role(), public.is_org_admin(), public.org_effective_plan(uuid),
  public.org_room_limit(uuid), public.org_writable(uuid), public.company_is_live(uuid),
  public.company_in_my_org(uuid), public.try_uuid(text)
  TO authenticated;
GRANT EXECUTE ON FUNCTION public.invite_preview(uuid) TO anon, authenticated;
GRANT ALL ON FUNCTION public.org_storage_bytes(uuid) TO service_role;

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.organizations;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
