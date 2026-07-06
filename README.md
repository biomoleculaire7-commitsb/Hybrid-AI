[README.md](https://github.com/user-attachments/files/29722054/README.md)
# Hybrid AI Router / الموجّه الهجين للذكاء الاصطناعي

A small Flask app for the AMD AI Developer Hackathon (Track 1 — hybrid
token-efficient routing agent). It classifies each coding question as
"simple" or "complex" and routes it to either a mock local model or
Gemma 4 via the Fireworks AI API, then shows the estimated cost savings.

تطبيق Flask بسيط لهاكاثون مطوري الذكاء الاصطناعي من AMD (المسار الأول -
وكيل توجيه هجين فعّال من حيث استخدام الرموز). يصنّف كل سؤال برمجي على
أنه "بسيط" أو "معقد"، ثم يوجهه إما لنموذج محلي تجريبي أو إلى Gemma 4 عبر
واجهة Fireworks AI، ويعرض نسبة التوفير التقديرية في التكلفة.

---

## 1. Run locally / التشغيل محلياً

```bash
cd router_app
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt

# optional — enables real Gemma 4 answers instead of demo-mode text
export FIREWORKS_API_KEY=your_key_here

python app.py
```

Open `http://localhost:5000`. The language toggle in the top-right
switches the whole interface between English and Arabic (with RTL
layout).

افتح `http://localhost:5000`. زر تبديل اللغة أعلى يمين الشاشة يبدّل
الواجهة بالكامل بين الإنجليزية والعربية (مع اتجاه RTL).

## 2. Deploy on Render / النشر على Render

**Option A — Blueprint (recommended):**
1. Push this folder to a GitHub repository.
2. In Render, choose **New → Blueprint** and point it at the repo —
   `render.yaml` is already included and will configure the service.
3. Add your `FIREWORKS_API_KEY` in the Render dashboard under
   **Environment** (optional — the app runs in demo mode without it).
4. Deploy. Render will run `pip install -r requirements.txt` then
   `gunicorn app:app`.

**الخيار أ - Blueprint (موصى به):**
1. ارفع هذا المجلد إلى مستودع GitHub.
2. في Render اختر **New → Blueprint** ووجّهه للمستودع - ملف
   `render.yaml` موجود بالفعل وسيهيئ الخدمة تلقائياً.
3. أضف مفتاح `FIREWORKS_API_KEY` من لوحة تحكم Render تحت
   **Environment** (اختياري - التطبيق يعمل في وضع تجريبي بدونه).
4. اضغط Deploy.

**Option B — Manual web service:**
- Runtime: Python 3
- Build command: `pip install -r requirements.txt`
- Start command: `gunicorn app:app`
- Environment variable (optional): `FIREWORKS_API_KEY`

**الخيار ب - إنشاء الخدمة يدوياً:**
- بيئة التشغيل: Python 3
- أمر البناء: `pip install -r requirements.txt`
- أمر التشغيل: `gunicorn app:app`
- متغير بيئة (اختياري): `FIREWORKS_API_KEY`

## 3. Notes / ملاحظات

- Stats are held in memory on the running process — they reset on
  restart/redeploy and are shared across all visitors (fine for a
  hackathon demo, not for production).
- الإحصائيات محفوظة في ذاكرة العملية الجارية فقط - تُصفّر عند إعادة
  التشغيل أو النشر، وتكون مشتركة بين كل الزوار (مناسب لعرض الهاكاثون،
  وليس للإنتاج).
- Cost figures (`COST_LOCAL`, `COST_REMOTE` in `app.py`) are
  illustrative placeholders — replace with real per-token pricing for
  your chosen models before presenting numbers as fact.
- أرقام التكلفة (`COST_LOCAL`, `COST_REMOTE` في `app.py`) قيم توضيحية
  فقط - استبدلها بأسعار حقيقية لكل رمز حسب النماذج التي تستخدمها فعلاً
  قبل عرض الأرقام كحقائق.
- To wire up a real local model (e.g. on AMD Developer Cloud via
  ROCm), replace `answer_locally()` in `app.py` with a call to your
  local inference endpoint.
- لربط نموذج محلي حقيقي (مثلاً على AMD Developer Cloud عبر ROCm)، استبدل
  دالة `answer_locally()` في `app.py` باستدعاء فعلي لخدمة الاستدلال
  المحلية لديك.
