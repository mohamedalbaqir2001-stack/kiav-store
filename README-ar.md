# كَـاڤ ستور | KiaV Shop (النسخة الجاهزة للإطلاق)

نسخة الإنتاج المحسّنة والمؤمّنة من متجر الهدايا `kiav-shop-v2`.

## أهم التحسينات الأمنية والتقنية في هذه النسخة

- **إغلاق ثغرات XSS وتأمين لوحات الإدارة:**
  - استبدال حقن `innerHTML` في `admin/admin.html` ببناء عناصر DOM آمن مع عرض كامل تفاصيل الطلب (المحافظة، العنوان، المنتجات، طريقة الدفع).
  - تعقيم جميع الحقول الديناميكية (`escapeHtml` / `safeAssetUrl`) في واجهة المتجر والسلة والمفضلة والمعاينة السريعة.
  - إضافة بوابة تسجيل دخول موحّدة للإدارة (`js/admin-guard.js`) تحمي الصفحات الثلاث (`admin/admin.html`، `admin/catalog.html`، `admin/reviews.html`).
  - إزالة حقول المفاتيح السرية التجريبية من `js/config.js`.
- **تأمين قاعدة البيانات (Supabase RLS):**
  - أُرفق ملف [`supabase-security-rls.sql`](supabase-security-rls.sql) الجاهز للتشغيل في Supabase SQL Editor لتفعيل سياسات RLS وفرض قيود التحقق على الطلبات الجديدة.
- **الأداء وسرعة التحميل:**
  - تجميع Tailwind CSS محلياً (`css/tailwind.css`) مع بديل محلي لأيقونات Lucide (`js/lucide-fallback.js`) للاستغناء عن بطء أو تعطل الـ CDN.
  - ضغط وتحويل الشعار، صور المنتجات، وبنرات الواجهة إلى `WebP` (تقليص الحجم من `~2.5MB` إلى `~382KB` — توفير **84.6%**) وإضافة أيقونات الموقع (`favicon.ico` و`assets/favicon.png`).
- **تجربة التسوق والسوق العراقي:**
  - تدوير الأسعار وأجور التوصيل بالدينار العراقي (`5,000 د.ع` لبغداد و`7,500 د.ع` لبقية المحافظات).
  - إصلاح عرض أجور التوصيل في خطوة مراجعة الطلب.
  - حفظ سجل طلبات الزبون وعنوان التوصيل محلياً عبر الجلسات مع تعبئة تلقائية للعنوان عند الطلب.

## خطوة واحدة مهمة في Supabase قبل النشر

1. افتح مشروعك في **Supabase Dashboard → SQL Editor**.
2. الصق محتوى ملف `supabase-security-rls.sql`.
3. فعّل السطر الأول داخل الملف لمنح بريدك الإلكتروني صلاحية `admin`:
   ```sql
   UPDATE auth.users
   SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || '{"role": "admin"}'::jsonb
   WHERE email = 'YOUR_ADMIN_EMAIL@example.com';
   ```
4. اضغط **Run**. (اختيارياً يمكنك أيضاً وضع بريدك داخل مصفوفة `adminEmails` في `js/config.js`).

## تفعيل تسجيل الدخول وإنشاء الحساب بحساب Google

تم تفعيل زر Google داخل نافذة الحساب وربطه بدالة `window.KiavAuth.signInWithGoogle()` (يصلح لتسجيل الدخول وإنشاء حساب جديد تلقائياً). لتفعيله رسمياً:

1. أنشئ **OAuth 2.0 Client ID** من Google Cloud Console.
2. افتح مشروعك في **Supabase Dashboard → Authentication → Providers → Google**.
3. فعّل الخيار وألصق `Client ID` و`Client Secret` وأضف رابط موقعك ضمن **Redirect URLs**.

## المناسبات الخاصة وثيمات المتجر

تمت إضافة قسم **المناسبات الخاصة** (`css/occasions.css` و`js/occasions.js`) بـ 9 ثيمات تتغير فيها ألوان المتجر بالكامل تلقائياً (الوضع الأصلي، عيد الحب والعشاق، عيد الأم، عيد الأب، للزوجة، للأخت، للأخ، للصديق، أعياد الميلاد) مع حفظ اختيار الزبون وزر لإضافة عبارة تهنئة جاهزة لملاحظات الطلب.

## فحص المشروع محلياً

شغّل الاختبارات الأربعة للتأكد من سلامة الأكواد والصور والأمان:

```bash
node tests/check-syntax.cjs
node tests/check-catalog.cjs
node tests/check-assets.cjs
node tests/check-security.cjs
```
