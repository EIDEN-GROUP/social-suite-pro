-- =============================================================================
-- Paddle Billing mirror. Run after 20261202000000_saas_workspaces.sql.
-- Idempotent: safe to re-run.
--
-- Webhooks are the source of truth for paid state. That state is mirrored into
-- `paddle_subscriptions` and denormalized onto `organizations`, which is what
-- the existing plan gate (`org_effective_plan`, RLS triggers) already reads.
-- Manual MAD invoicing is left intact for EIDEN; Paddle handles card payments.
-- =============================================================================

ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS paddle_customer_id text,
  ADD COLUMN IF NOT EXISTS paddle_subscription_id text,
  ADD COLUMN IF NOT EXISTS paddle_price_id text,
  ADD COLUMN IF NOT EXISTS paddle_subscription_status text;

CREATE TABLE IF NOT EXISTS public.paddle_webhook_events (
  event_id text PRIMARY KEY,
  event_type text,
  processed_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.paddle_webhook_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.paddle_webhook_events FROM public, anon, authenticated;
GRANT ALL ON public.paddle_webhook_events TO service_role;

CREATE TABLE IF NOT EXISTS public.paddle_subscriptions (
  subscription_id text PRIMARY KEY,
  organization_id uuid REFERENCES public.organizations(id) ON DELETE SET NULL,
  customer_id text NOT NULL,
  price_id text,
  plan_code text REFERENCES public.plans(code),
  billing_cycle text NOT NULL DEFAULT 'monthly' CHECK (billing_cycle IN ('monthly', 'yearly')),
  status text NOT NULL CHECK (status IN ('trialing', 'active', 'past_due', 'locked', 'canceled')),
  paddle_status text NOT NULL,
  current_period_end timestamptz,
  scheduled_change_action text,
  scheduled_change_effective_at timestamptz,
  last_event_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.paddle_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_paddle_subscriptions_org
  ON public.paddle_subscriptions(organization_id);
REVOKE ALL ON public.paddle_subscriptions FROM public, anon, authenticated;
GRANT ALL ON public.paddle_subscriptions TO service_role;

-- Upsert an access-critical subset of a Paddle subscription. Stale events are
-- ignored by comparing the webhook's occurred_at with the stored last_event_at;
-- Paddle does not guarantee delivery order.
CREATE OR REPLACE FUNCTION public.paddle_upsert_subscription(
  p_subscription_id text,
  p_organization_id uuid,
  p_customer_id text,
  p_price_id text,
  p_plan_code text,
  p_billing_cycle text,
  p_status text,
  p_paddle_status text,
  p_current_period_end timestamptz,
  p_scheduled_change_action text,
  p_scheduled_change_effective_at timestamptz,
  p_event_at timestamptz,
  p_custom_data jsonb DEFAULT '{}'::jsonb
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  existing_last_event timestamptz;
BEGIN
  SELECT last_event_at INTO existing_last_event
  FROM public.paddle_subscriptions
  WHERE subscription_id = p_subscription_id;

  IF existing_last_event IS NOT NULL AND existing_last_event >= p_event_at THEN
    RETURN;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.organizations WHERE id = p_organization_id) THEN
    RAISE EXCEPTION 'Workspace not found for Paddle subscription %', p_subscription_id;
  END IF;

  INSERT INTO public.paddle_subscriptions (
    subscription_id, organization_id, customer_id, price_id, plan_code,
    billing_cycle, status, paddle_status, current_period_end,
    scheduled_change_action, scheduled_change_effective_at, last_event_at
  ) VALUES (
    p_subscription_id, p_organization_id, p_customer_id, p_price_id, p_plan_code,
    p_billing_cycle, p_status, p_paddle_status, p_current_period_end,
    p_scheduled_change_action, p_scheduled_change_effective_at, p_event_at
  )
  ON CONFLICT (subscription_id) DO UPDATE SET
    organization_id = EXCLUDED.organization_id,
    customer_id = EXCLUDED.customer_id,
    price_id = EXCLUDED.price_id,
    plan_code = EXCLUDED.plan_code,
    billing_cycle = EXCLUDED.billing_cycle,
    status = EXCLUDED.status,
    paddle_status = EXCLUDED.paddle_status,
    current_period_end = EXCLUDED.current_period_end,
    scheduled_change_action = EXCLUDED.scheduled_change_action,
    scheduled_change_effective_at = EXCLUDED.scheduled_change_effective_at,
    last_event_at = EXCLUDED.last_event_at,
    updated_at = now();

  UPDATE public.organizations
  SET plan_code = p_plan_code,
      status = p_status,
      billing_cycle = p_billing_cycle,
      current_period_end = p_current_period_end,
      paddle_customer_id = p_customer_id,
      paddle_subscription_id = p_subscription_id,
      paddle_price_id = p_price_id,
      paddle_subscription_status = p_paddle_status,
      updated_at = now()
  WHERE id = p_organization_id;
END;
$$;

REVOKE ALL ON FUNCTION public.paddle_upsert_subscription(
  text, uuid, text, text, text, text, text, text, timestamptz, text, timestamptz, timestamptz, jsonb
) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.paddle_upsert_subscription(
  text, uuid, text, text, text, text, text, text, timestamptz, text, timestamptz, timestamptz, jsonb
) TO service_role;
