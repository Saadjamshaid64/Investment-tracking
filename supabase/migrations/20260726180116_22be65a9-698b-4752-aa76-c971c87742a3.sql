-- Enums
CREATE TYPE public.investment_category AS ENUM ('stocks','crypto','money_market','property','other');
CREATE TYPE public.transaction_type AS ENUM ('buy','sell');

-- Shared updated_at trigger fn
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- profiles
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL DEFAULT 'Investor',
  currency VARCHAR(10) NOT NULL DEFAULT 'USD',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profiles_select_own" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "profiles_insert_own" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- investment_assets
CREATE TABLE public.investment_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category public.investment_category NOT NULL,
  name VARCHAR(100) NOT NULL,
  symbol VARCHAR(20),
  country VARCHAR(100),
  custom_category VARCHAR(100),
  is_active BOOLEAN NOT NULL DEFAULT true,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX investment_assets_user_idx ON public.investment_assets(user_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.investment_assets TO authenticated;
GRANT ALL ON public.investment_assets TO service_role;
ALTER TABLE public.investment_assets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "assets_all_own" ON public.investment_assets FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TRIGGER assets_updated_at BEFORE UPDATE ON public.investment_assets FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- transactions
CREATE TABLE public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  asset_id UUID NOT NULL REFERENCES public.investment_assets(id) ON DELETE CASCADE,
  type public.transaction_type NOT NULL,
  quantity NUMERIC(20,8) NOT NULL,
  price_per_unit NUMERIC(20,8) NOT NULL,
  total_amount NUMERIC(20,8) NOT NULL,
  transaction_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX transactions_user_idx ON public.transactions(user_id);
CREATE INDEX transactions_asset_idx ON public.transactions(asset_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.transactions TO authenticated;
GRANT ALL ON public.transactions TO service_role;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "transactions_all_own" ON public.transactions FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- price_snapshots
CREATE TABLE public.price_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  asset_id UUID NOT NULL REFERENCES public.investment_assets(id) ON DELETE CASCADE,
  current_price NUMERIC(20,8) NOT NULL,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX price_snapshots_asset_idx ON public.price_snapshots(asset_id, recorded_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.price_snapshots TO authenticated;
GRANT ALL ON public.price_snapshots TO service_role;
ALTER TABLE public.price_snapshots ENABLE ROW LEVEL SECURITY;
CREATE POLICY "prices_all_own" ON public.price_snapshots FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- New user: profile + demo portfolio
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  a_id UUID;
  rec RECORD;
BEGIN
  INSERT INTO public.profiles (id, name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)));

  FOR rec IN
    SELECT * FROM (VALUES
      ('stocks'::public.investment_category, 'Apple Inc.', 'AAPL', 'United States', 42::numeric, 148::numeric, 232::numeric, 330),
      ('stocks'::public.investment_category, 'Infosys Ltd.', 'INFY', 'India', 300::numeric, 17.5::numeric, 19.8::numeric, 240),
      ('crypto'::public.investment_category, 'Bitcoin', 'BTC', NULL, 0.35::numeric, 41000::numeric, 68000::numeric, 300),
      ('crypto'::public.investment_category, 'Ethereum', 'ETH', NULL, 4::numeric, 2250::numeric, 2980::numeric, 180),
      ('money_market'::public.investment_category, 'Treasury Money Fund', 'TMF', 'United States', 5000::numeric, 1::numeric, 1.048::numeric, 360),
      ('property'::public.investment_category, 'Downtown Apartment', NULL, NULL, 1::numeric, 185000::numeric, 214000::numeric, 400)
    ) AS t(cat, nm, sym, ctry, qty, buy_price, cur_price, days_ago)
  LOOP
    INSERT INTO public.investment_assets (user_id, category, name, symbol, country)
    VALUES (NEW.id, rec.cat, rec.nm, rec.sym, rec.ctry)
    RETURNING id INTO a_id;

    -- initial buy
    INSERT INTO public.transactions (user_id, asset_id, type, quantity, price_per_unit, total_amount, transaction_date)
    VALUES (NEW.id, a_id, 'buy', rec.qty * 0.6, rec.buy_price, rec.qty * 0.6 * rec.buy_price, now() - (rec.days_ago || ' days')::interval);

    -- follow-up buy at a later date / higher price
    INSERT INTO public.transactions (user_id, asset_id, type, quantity, price_per_unit, total_amount, transaction_date)
    VALUES (NEW.id, a_id, 'buy', rec.qty * 0.4, rec.buy_price * 1.08, rec.qty * 0.4 * rec.buy_price * 1.08, now() - ((rec.days_ago / 2) || ' days')::interval);

    INSERT INTO public.price_snapshots (user_id, asset_id, current_price)
    VALUES (NEW.id, a_id, rec.cur_price);
  END LOOP;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();