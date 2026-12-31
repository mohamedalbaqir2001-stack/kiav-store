-- ============================================================================
-- Kiav Shop (كَـاڤ ستور) — Supabase Production Security & RLS Policies
-- شغّل هذا الملف مرة واحدة داخل Supabase Dashboard -> SQL Editor قبل الإطلاق
-- ============================================================================

-- 1) خطوة مهمة: استبدل البريد أدناه ببريد حساب المدير الخاص بك لمنحه صلاحية admin
-- UPDATE auth.users
-- SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || '{"role": "admin"}'::jsonb
-- WHERE email = 'YOUR_ADMIN_EMAIL@example.com';

-- 2) تفعيل Row Level Security على جداول الطلبات والحسابات
ALTER TABLE IF EXISTS public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.profiles ENABLE ROW LEVEL SECURITY;

-- 3) دالة مساعدة للتحقق من أن المستخدم الحالي يحمل صلاحية مدير (admin)
CREATE OR REPLACE FUNCTION public.is_kiav_admin()
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

-- 4) فرض قيود سلامة على الطلبات الجديدة عبر Trigger (منع التلاعب بالحالة أو المبالغ السالبة)
CREATE OR REPLACE FUNCTION public.sanitize_new_kiav_order()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  -- كل طلب جديد من الزبون يبدأ دائماً بحالة pending
  NEW.status := 'pending';

  IF NEW.total_amount IS NULL OR NEW.total_amount <= 0 OR NEW.total_amount > 50000000 THEN
    RAISE EXCEPTION 'Invalid order total_amount';
  END IF;

  IF NEW.customer_name IS NULL OR char_length(btrim(NEW.customer_name)) < 2 OR char_length(NEW.customer_name) > 120 THEN
    RAISE EXCEPTION 'Invalid customer_name';
  END IF;

  IF NEW.customer_phone IS NULL OR char_length(btrim(NEW.customer_phone)) < 7 OR char_length(NEW.customer_phone) > 30 THEN
    RAISE EXCEPTION 'Invalid customer_phone';
  END IF;

  IF jsonb_typeof(to_jsonb(NEW.items)) <> 'array' THEN
    RAISE EXCEPTION 'Order items must be an array';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sanitize_new_kiav_order ON public.orders;
CREATE TRIGGER trg_sanitize_new_kiav_order
  BEFORE INSERT ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.sanitize_new_kiav_order();

-- 5) سياسات جدول orders
DROP POLICY IF EXISTS "Public can insert pending orders" ON public.orders;
DROP POLICY IF EXISTS "Admins can view all orders" ON public.orders;
DROP POLICY IF EXISTS "Admins can update orders" ON public.orders;
DROP POLICY IF EXISTS "Admins can delete orders" ON public.orders;

-- السماح للزوار بإرسال طلب جديد فقط (لا يمكنهم قراءة طلبات غيرهم أبداً)
CREATE POLICY "Public can insert pending orders"
  ON public.orders
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (COALESCE(status, 'pending') = 'pending' AND total_amount > 0);

-- حصر قراءة وتعديل وحذف الطلبات بمدير المتجر فقط
CREATE POLICY "Admins can view all orders"
  ON public.orders
  FOR SELECT
  TO authenticated
  USING (public.is_kiav_admin());

CREATE POLICY "Admins can update orders"
  ON public.orders
  FOR UPDATE
  TO authenticated
  USING (public.is_kiav_admin())
  WITH CHECK (public.is_kiav_admin() AND status IN ('pending', 'completed', 'cancelled'));

CREATE POLICY "Admins can delete orders"
  ON public.orders
  FOR DELETE
  TO authenticated
  USING (public.is_kiav_admin());

-- 6) سياسات جدول profiles (كل مستخدم يقرأ ويعدّل ملفه الشخصي فقط)
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can upsert own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;

CREATE POLICY "Users can view own profile"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id OR public.is_kiav_admin());

CREATE POLICY "Users can upsert own profile"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);
