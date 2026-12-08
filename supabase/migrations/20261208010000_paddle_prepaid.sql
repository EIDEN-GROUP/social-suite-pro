-- =============================================================================
-- Prepaid (one-time) Paddle purchases. Run after 20261208000000_paddle_billing.sql.
--
-- A one-time Solo price + a Solo-only discount code lets a customer pay once
-- (e.g. €1) for one month without creating a recurring subscription. The
-- `transaction.completed` webhook calls paddle_grant_prepaid, which is
-- idempotent on the Paddle transaction ID.
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.paddle_prepaid_grants (
  transaction_id text PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  plan_code text NOT NULL REFERENCES public.plans(code),
  days integer NOT NULL CHECK (days > 0),
  granted_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.paddle_prepaid_grants ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.paddle_prepaid_grants FROM public, anon, authenticated;
GRANT ALL ON public.paddle_prepaid_grants TO service_role;

CREATE OR REPLACE FUNCTION public.paddle_grant_prepaid(
  p_transaction_id text,
  p_organization_id uuid,
  p_plan_code text,
  p_days integer,
  p_customer_id text,
  p_event_at timestamptz
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  already_granted boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM public.paddle_prepaid_grants WHERE transaction_id = p_transaction_id
  ) INTO already_granted;

  IF already_granted THEN
    RETURN;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.organizations WHERE id = p_organization_id) THEN
    RAISE EXCEPTION 'Workspace not found for prepaid transaction %', p_transaction_id;
  END IF;

  INSERT INTO public.paddle_prepaid_grants (transaction_id, organization_id, plan_code, days)
  VALUES (p_transaction_id, p_organization_id, p_plan_code, p_days);

  UPDATE public.organizations
  SET plan_code = p_plan_code,
      status = 'active',
      billing_cycle = 'monthly',
      -- Extend from the later of now and the existing paid-through date.
      current_period_end = greatest(coalesce(current_period_end, now()), now())
        + make_interval(days => p_days),
      paddle_customer_id = coalesce(p_customer_id, paddle_customer_id),
      updated_at = now()
  WHERE id = p_organization_id;
END;
$$;

REVOKE ALL ON FUNCTION public.paddle_grant_prepaid(text, uuid, text, integer, text, timestamptz)
  FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.paddle_grant_prepaid(text, uuid, text, integer, text, timestamptz)
  TO service_role;
