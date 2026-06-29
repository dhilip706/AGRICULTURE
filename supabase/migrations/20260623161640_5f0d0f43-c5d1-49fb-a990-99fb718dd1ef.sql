
-- ROLES
CREATE TYPE public.app_role AS ENUM ('admin','user');

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL DEFAULT 'user',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users see own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role=_role);
$$;

-- Generic updated_at trigger
CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

-- PROFILES
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  email TEXT,
  phone TEXT,
  avatar_url TEXT,
  language TEXT NOT NULL DEFAULT 'en',
  theme TEXT NOT NULL DEFAULT 'light',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own profile select" ON public.profiles FOR SELECT TO authenticated USING (auth.uid()=id);
CREATE POLICY "own profile insert" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid()=id);
CREATE POLICY "own profile update" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid()=id);
CREATE POLICY "own profile delete" ON public.profiles FOR DELETE TO authenticated USING (auth.uid()=id);
CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Auto-create profile + default role on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email,'@',1)),
    NEW.email,
    NEW.raw_user_meta_data->>'avatar_url'
  );
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user');
  RETURN NEW;
END; $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- SENSOR DATA
CREATE TABLE public.sensor_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  device_id TEXT,
  soil_moisture NUMERIC,
  temperature NUMERIC,
  humidity NUMERIC,
  rain_detected BOOLEAN,
  water_level NUMERIC,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX sensor_data_user_time_idx ON public.sensor_data(user_id, recorded_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sensor_data TO authenticated;
GRANT ALL ON public.sensor_data TO service_role;
ALTER TABLE public.sensor_data ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own sensor select" ON public.sensor_data FOR SELECT TO authenticated USING (auth.uid()=user_id);
CREATE POLICY "own sensor insert" ON public.sensor_data FOR INSERT TO authenticated WITH CHECK (auth.uid()=user_id);
CREATE POLICY "own sensor delete" ON public.sensor_data FOR DELETE TO authenticated USING (auth.uid()=user_id);

-- ANIMAL DETECTIONS
CREATE TABLE public.animal_detections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  animal_name TEXT NOT NULL,
  category TEXT,
  confidence NUMERIC,
  image_url TEXT,
  detected_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX animal_user_time_idx ON public.animal_detections(user_id, detected_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.animal_detections TO authenticated;
GRANT ALL ON public.animal_detections TO service_role;
ALTER TABLE public.animal_detections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own animal select" ON public.animal_detections FOR SELECT TO authenticated USING (auth.uid()=user_id);
CREATE POLICY "own animal insert" ON public.animal_detections FOR INSERT TO authenticated WITH CHECK (auth.uid()=user_id);
CREATE POLICY "own animal delete" ON public.animal_detections FOR DELETE TO authenticated USING (auth.uid()=user_id);

-- IRRIGATION LOGS
CREATE TABLE public.irrigation_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ended_at TIMESTAMPTZ,
  duration_seconds INTEGER,
  water_liters NUMERIC,
  mode TEXT NOT NULL DEFAULT 'manual',
  notes TEXT
);
CREATE INDEX irrigation_user_time_idx ON public.irrigation_logs(user_id, started_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.irrigation_logs TO authenticated;
GRANT ALL ON public.irrigation_logs TO service_role;
ALTER TABLE public.irrigation_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own irr select" ON public.irrigation_logs FOR SELECT TO authenticated USING (auth.uid()=user_id);
CREATE POLICY "own irr insert" ON public.irrigation_logs FOR INSERT TO authenticated WITH CHECK (auth.uid()=user_id);
CREATE POLICY "own irr update" ON public.irrigation_logs FOR UPDATE TO authenticated USING (auth.uid()=user_id);
CREATE POLICY "own irr delete" ON public.irrigation_logs FOR DELETE TO authenticated USING (auth.uid()=user_id);

-- NOTIFICATIONS
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT,
  read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX notif_user_time_idx ON public.notifications(user_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own notif select" ON public.notifications FOR SELECT TO authenticated USING (auth.uid()=user_id);
CREATE POLICY "own notif insert" ON public.notifications FOR INSERT TO authenticated WITH CHECK (auth.uid()=user_id);
CREATE POLICY "own notif update" ON public.notifications FOR UPDATE TO authenticated USING (auth.uid()=user_id);
CREATE POLICY "own notif delete" ON public.notifications FOR DELETE TO authenticated USING (auth.uid()=user_id);

-- SYSTEM STATUS
CREATE TABLE public.system_status (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  component TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'offline',
  message TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, component)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.system_status TO authenticated;
GRANT ALL ON public.system_status TO service_role;
ALTER TABLE public.system_status ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own status select" ON public.system_status FOR SELECT TO authenticated USING (auth.uid()=user_id);
CREATE POLICY "own status insert" ON public.system_status FOR INSERT TO authenticated WITH CHECK (auth.uid()=user_id);
CREATE POLICY "own status update" ON public.system_status FOR UPDATE TO authenticated USING (auth.uid()=user_id);
CREATE POLICY "own status delete" ON public.system_status FOR DELETE TO authenticated USING (auth.uid()=user_id);
CREATE TRIGGER status_updated_at BEFORE UPDATE ON public.system_status FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- SETTINGS
CREATE TABLE public.settings (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  moisture_threshold NUMERIC NOT NULL DEFAULT 35,
  automation_enabled BOOLEAN NOT NULL DEFAULT true,
  notifications_enabled BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.settings TO authenticated;
GRANT ALL ON public.settings TO service_role;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own settings select" ON public.settings FOR SELECT TO authenticated USING (auth.uid()=user_id);
CREATE POLICY "own settings insert" ON public.settings FOR INSERT TO authenticated WITH CHECK (auth.uid()=user_id);
CREATE POLICY "own settings update" ON public.settings FOR UPDATE TO authenticated USING (auth.uid()=user_id);
CREATE POLICY "own settings delete" ON public.settings FOR DELETE TO authenticated USING (auth.uid()=user_id);
CREATE TRIGGER settings_updated_at BEFORE UPDATE ON public.settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.sensor_data;
ALTER PUBLICATION supabase_realtime ADD TABLE public.animal_detections;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE public.system_status;
ALTER PUBLICATION supabase_realtime ADD TABLE public.irrigation_logs;
