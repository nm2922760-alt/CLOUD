# CLOUD — Daily Planner

تطبيق عربي لإدارة المهام والملاحظات والملخص اليومي، مع اختيار التاريخ ووضع فاتح/داكن.

## التشغيل على Windows

```powershell
npm.cmd install
Copy-Item .env.example .env.local
npm.cmd run dev
```

افتح http://localhost:3000

## تفعيل الحفظ السحابي (Supabase)

1. أنشئ مشروعًا جديدًا في https://supabase.com
2. من Project Settings → API انسخ Project URL و anon/public key.
3. ضع القيم في `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

4. افتح SQL Editor في Supabase وشغّل محتوى `supabase/schema.sql`.
5. أعد تشغيل التطبيق. أنشئ حسابًا من شريط الدخول في الموقع.

> التطبيق يحفظ محليًا في المتصفح أيضًا، ويزامن السجلات إلى Supabase بعد تسجيل الدخول. استخدم حسابك الشخصي ولا تضع service_role key في الواجهة أو في `.env.local`.

## النشر على Vercel

ارفع المجلد إلى GitHub ثم استورده في Vercel. أضف متغيري البيئة نفسهما من Project Settings → Environment Variables ثم أعد النشر.

## ملاحظة

هذه نسخة تأسيسية عملية. المزامنة السحابية تعتمد على تشغيل SQL وإضافة مفاتيح مشروع Supabase الخاص بك.
