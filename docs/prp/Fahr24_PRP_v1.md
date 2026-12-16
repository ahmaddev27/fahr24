# Fahr24 — PRP v1.0

**Product Requirements & Implementation Prompt**  
**المشروع:** Fahr24  
**النطاق المخطط:** www.fahr24.app (لم يتم التحقق من الملكية أو توفره)  
**التاريخ:** 15 ديسمبر 2026  
**الحالة:** مسودة تأسيس تقنية — لا توجد اتفاقيات مع مزودي النقل

> **قرار أساسي:** نطور Fahr24 بوصفه تطبيق مقارنة خيارات التنقل في ألمانيا، وندعم ربط الحسابات فقط من خلال تفويض رسمي ومصرّح به. لا تتوفر حالياً صلاحيات معتمدة لجلب أسعار Uber أو Bolt أو FREENOW الحية، ولا يجوز تقديم بيانات تجريبية أو تقديرية بوصفها عروض أسعار حقيقية.

## 1. الملخص التنفيذي

Fahr24 تطبيق iOS وAndroid يمكّن المستخدم من إدخال نقطة الانطلاق والوجهة، ورؤية خيارات النقل المتاحة وتقديرات الأسعار وأوقات وصول السيارات **حين تتوفر بيانات موثوقة ومصرّح بها**، والانتقال إلى تطبيق المزود لإكمال الحجز. في النسخة الأولى نطلق تجربة بحث ومقارنة تعمل بمزود بيانات تجريبي واضح، مع إمكانية تقديم تقديرات أجرة Taxi مبنية على تعرفات رسمية موثقة، وربط الحسابات عند توافر OAuth مصرح به. نحن لا نفترض إمكان الوصول إلى بيانات المنصات من حساب المستخدم بمجرد موافقته.

### 1.1 معلومات المشروع

- **الفريق:** مؤسسان تقنيان، خبرة 15 عاماً في هندسة البرمجيات، باستخدام Claude Code لتسريع التنفيذ.
- **الجمهور:** مستخدمو النقل اليومي والمسافرون والسياح في ألمانيا.
- **الجغرافيا:** بنية تدعم ألمانيا كاملة، مع اختبار مدن محددة قبل توسيع التغطية.
- **المنصات:** iOS وAndroid.
- **اللغات:** الألمانية والإنجليزية عند الإطلاق؛ العربية لاحقاً اختيارية.
- **نموذج التشغيل الأول:** مقارنة معلومات + انتقال إلى مزود الحجز، لا تنفيذ الحجز أو الدفع داخل Fahr24.

## 2. المشكلة والقيمة المقترحة

يضطر المستخدم إلى فتح تطبيقات متعددة لإدخال نفس العنوانين وفهم اختلاف أسعار الرحلات والانتظار. Fahr24 يقلل الخطوات، ويوضح مصدر السعر ووقت تحديثه، ويفصل السعر الثابت عن التقدير، ويمنع الادعاء بوجود مركبة قابلة للحجز عند غياب تأكيد التوفر.

### 2.1 أهداف المنتج

1. إدخال عنواني الانطلاق والوجهة بسرعة وبموثوقية.
2. عرض قائمة عروض قابلة للمقارنة، مع إظهار نوع ومصدر كل سعر ووقت تحديثه.
3. فصل **وقت وصول السيارة لنقطة الانطلاق** عن **مدة الرحلة إلى الوجهة**.
4. السماح بالبحث كضيف، وتقديم حفظ المفضلة عبر حساب Fahr24 اختياري.
5. دعم OAuth للحسابات الخارجية عندما يكون موثقاً ومصرحاً به ويتيح الوظائف اللازمة.
6. الانتقال إلى تدفق الحجز الرسمي لدى المزود عبر رابط مدعوم.

### 2.2 غير الأهداف (MVP)

- تنفيذ حجز أو دفع داخل Fahr24.
- تتبع السائقين مباشرة.
- طلب كلمة مرور أو OTP أو Cookies أو Session Tokens لحسابات النقل.
- الاتصال بواجهات GraphQL داخلية أو غير موثقة للمزودين في الإنتاج.
- تجاوز ضوابط المنصات أو تشغيل Scraping آلي باعتباره طريقاً للحصول على الأسعار.
- إلزام المستخدم بإنشاء حساب قبل البحث.

## 3. القيد التجاري والتقني الحاسم

أثناء مراجعة طلبات شبكة Uber لاحظ الفريق عملية داخلية باسم `Products`، وتضمنت وثيقة GraphQL المطلوبة حقول `fares`, `etaInMin`, `isAvailable`, `estimatedTripTime`. هذا **دليل على نموذج بيانات داخل واجهة Uber**، وليس ترخيصاً أو API شراكة، ولا توجد لدينا استجابة أسعار حية قابلة لإعادة الاستخدام قانونياً.

**سياسة المنتج:** لا نعرض Uber/Bolt/FREENOW كسعر LIVE إلا إذا حصلنا على مصدر مصرح به تعاقدياً وتقنياً يسمح **بإعادة العرض والمقارنة مع المنافسين**. موافقة المستخدم على ربط حسابه لا تمنح تلقائياً هذه الحقوق.

### 3.1 مصفوفة الوصول إلى البيانات

| المصدر                      | حالة MVP                 | مصدر البيانات                      | العرض في الواجهة          |
| --------------------------- | ------------------------ | ---------------------------------- | ------------------------- |
| Demo Provider               | متاح فوراً                | Fixtures محلية                     | DEMO فقط                  |
| Official Taxi Tariff Engine | قابل للتنفيذ             | تعريفات محلية موثقة مع نطاق صلاحية | Estimated Taxi Fare       |
| User-submitted quote        | اختياري لاحقاً بعد مراجعة | إدخال اختياري من المستخدم          | User-provided / Not Live  |
| Uber official integration   | محجوب حتى الموافقة       | API وصلاحية تعاقدية                | Live only when authorized |
| Bolt integration            | محجوب حتى الموافقة       | تكامل مصرح به إن وُجد               | Live only when authorized |
| FREENOW integration         | محجوب حتى الموافقة       | تكامل مصرح به إن وُجد               | Live only when authorized |

## 4. قصص المستخدم ومعايير القبول

### US-01 البحث عن رحلة

**كضيف أو مستخدم مسجل،** أريد إدخال مكان الانطلاق والوجهة ورؤية المسافة والمدة المقدرة.

- العناوين عبر Autocomplete مع التحقق من الإحداثيات.
- إدخال الموقع الحالي يحتاج إذناً صريحاً، مع بديل يدوي.
- إذا كان العنوانان متطابقين يظهر تنبيه واضح.
- الأخطاء الجغرافية والمهلات تعامل دون انهيار التطبيق.

### US-02 مقارنة الخيارات

**كمستخدم،** أريد ترتيب النتائج حسب السعر أو وقت وصول السائق.

- لا يظهر سعر دون `source`, `quoteType`, `retrievedAt`.
- المنتج غير المتاح يُعرض كغير متاح، ولا يسمح بالانتقال بوصفه عرضاً قابلاً للحجز.
- إذا كانت قيمة ETA غير متوفرة تُعرض «غير متاح» بدلاً من رقم مفترض.
- نتائج Demo تحمل علامة واضحة في بطاقة النتيجة وفي الشاشة.
- الترتيب بالسعر يعتمد سعر المقارنة المناسب، ولا يخلط بين fixed وrange دون شرح.

### US-03 حساب Fahr24

**كمستخدم،** أريد متابعة الاستخدام كضيف أو تسجيل الدخول لحفظ الأماكن المفضلة.

- خيارات Apple وGoogle وEmail عبر مزود مصادقة معتمد.
- حساب الضيف لا يحتاج تسجيل دخول إلى Uber أو غيره.
- الحذف وتصدير البيانات متاحان وفق السياسة المعتمدة.

### US-04 ربط حساب مزود النقل

**كمستخدم،** أريد منح وإلغاء وصول Fahr24 لحساب نقل خارجي عند وجود تكامل مرخص.

- يُستخدم OAuth 2.0 Authorization Code + PKCE عندما يكون مدعوماً.
- لا تُطلب كلمة مرور المزود ولا OTP ولا Cookies في Fahr24.
- تُعرض Scopes المحددة والغرض من استخدامها قبل الموافقة.
- لا يظهر خيار Connect فعّال عندما لا تتوفر الموافقة والتكامل.
- عملية Disconnect تبطل الرموز عند دعم المزود لذلك، وتحذف مراجع الاعتماد المحلية.
- لا تُعد صلاحية الحساب دليلاً على صلاحية API الأسعار.

### US-05 فتح الحجز

**كمستخدم،** أريد الانتقال إلى المزود الرسمي عند اختيار العرض.

- روابط Deep Link موثقة فقط.
- فشل فتح التطبيق يؤدي إلى رابط بديل رسمي حيث يتوفر.
- لا تضع Fahr24 علامة «قابل للحجز» ما لم يدعم ذلك مصدر البيانات المصرح به.

## 5. تجربة المستخدم ومسارات الشاشات

1. **Onboarding:** اختيار لغة، شرح قيمة المقارنة، الخصوصية.
2. **Home/Search:** Pickup / Destination / Current location optional.
3. **Results:** نتائج حسب المزود والمنتج والسعر والـPickup ETA والمصدر وآخر تحديث.
4. **Offer Detail:** حدود السعر والعوامل المؤثرة ورسالة دقة التقدير.
5. **Account:** Guest → Signup / Signin / Signout / Delete.
6. **Connected Accounts:** Status / Granted permissions / Disconnect؛ المزودون غير المدعومين معطلون.
7. **Favorites:** Home / Work / Saved places لمستخدمي Fahr24 المسجلين.
8. **Privacy & Settings:** أذونات الموقع وإدارة البيانات والسياسات.

## 6. المعمارية المقترحة

**النمط:** Modular Monolith مع Provider Adapter Pattern، وليس Microservices.

```text
apps/mobile (Expo, React Native, TypeScript)
     ↓
apps/api (NestJS REST/OpenAPI)
     ├─ Auth & User Profiles
     ├─ Locations & Routes
     ├─ Quote Orchestrator
     │    ├─ DemoProvider
     │    ├─ TaxiTariffProvider
     │    └─ AuthorizedProviderAdapter (disabled by default)
     ├─ Provider Connection Manager (OAuth only where approved)
     ├─ Favorites & Consent Audit
     └─ Observability
     ↓
PostgreSQL/PostGIS + Redis + Secure Secrets Store
```

### 6.1 التقنية

- Mobile: Expo + React Native + TypeScript.
- Backend: NestJS + TypeScript.
- Monorepo: pnpm + Turborepo.
- Shared contracts: Zod + OpenAPI types.
- Database: PostgreSQL + PostGIS، مع Prisma/Drizzle حسب تقييم الفريق.
- Cache: Redis عند الحاجة؛ تجنب Polling مفرط.
- Auth: Supabase Auth أو Auth0 بعد مراجعة الميزات والتكلفة.
- Places/Maps/Routes: Google Maps Platform أو بديل مناسب، بمفاتيح Fahr24 المقيدة.
- Tests: Vitest + Integration + Maestro E2E.
- CI: GitHub Actions، Mobile builds باستخدام EAS.
- Monitoring: Sentry مع Redaction للبيانات الشخصية.
- Hosting: منطقة أوروبية؛ مراجعة اتفاقيات المعالجة ونقل البيانات.

## 7. عقود البيانات الأساسية

```typescript
type QuoteSource = 'DEMO' | 'TAXI_TARIFF' | 'USER_PROVIDED' | 'AUTHORIZED_API';

type Availability = 'AVAILABLE' | 'UNAVAILABLE' | 'UNKNOWN';
type PriceKind = 'FIXED' | 'ESTIMATE' | 'RANGE';

type Coordinates = { lat: number; lng: number };

type Fare = {
  currency: 'EUR';
  kind: PriceKind;
  minAmountCents: number;
  maxAmountCents: number;
};

type Quote = {
  quoteId: string;
  providerId: string;
  productId: string;
  productName: string;
  availability: Availability;
  fare: Fare | null;
  pickupEtaMinutes: number | null;
  tripDurationSeconds: number | null;
  source: QuoteSource;
  retrievedAt: string;
  expiresAt: string | null;
  disclaimer: string | null;
  bookingUrl: string | null;
};

interface QuoteProvider {
  id: string;
  capabilities(): {
    liveQuotes: boolean;
    pickupEta: boolean;
    bookingDeepLinks: boolean;
  };
  quote(input: { pickup: Coordinates; destination: Coordinates }): Promise<Quote[]>;
}
```

### 7.1 شروط جودة البيانات

- الأسعار تخزّن بالـCents لتجنب أخطاء Floating Point.
- `pickupEtaMinutes` غير مرتبطة بـ`tripDurationSeconds`؛ لا يستنتج أحدهما من الآخر.
- لا تقارن الأسعار بطرق مضللة إذا كانت الرسوم والخصومات تختلف.
- `UNKNOWN` لا يتحول تلقائياً إلى `AVAILABLE`.
- حذف/إخفاء `bookingUrl` إذا لم يكن معتمداً.
- حفظ المصدر والوقت وحالة الترخيص على مستوى كل Connector.

## 8. API الأولي

| Method | Path                               | Purpose            | Auth           |
| ------ | ---------------------------------- | ------------------ | -------------- |
| GET    | /health                            | فحص الخدمة         | Public         |
| POST   | /v1/routes/estimate                | مسافة ومدة تقديرية | Guest allowed  |
| POST   | /v1/quotes/compare                 | عروض مقارنة        | Guest allowed  |
| GET    | /v1/me                             | بيانات Fahr24      | Fahr24 user    |
| GET    | /v1/me/favorites                   | أماكن محفوظة       | Fahr24 user    |
| POST   | /v1/me/favorites                   | إضافة مكان         | Fahr24 user    |
| GET    | /v1/connections                    | حالات الربط        | Fahr24 user    |
| POST   | /v1/connections/:provider/start    | بداية تفويض مسموح  | Fahr24 user    |
| GET    | /v1/connections/:provider/callback | OAuth callback     | Flow validated |
| DELETE | /v1/connections/:provider          | إلغاء ربط          | Fahr24 user    |

**HTTP errors:** `400` تحقق من المدخلات؛ `401/403` صلاحيات؛ `409` تعارض حالة؛ `422` طريق غير صالح؛ `429` حدود معدل؛ `502/503` تعطل المصدر. تعريف Response Schema موحد لكل حالة.

## 9. البيانات والتخزين

**الجداول الأولية:** `users`, `favorites`, `provider_connections`, `consent_events`, `quote_requests` (minimal/short retention), `taxi_tariffs`, `provider_capabilities`, `audit_events`.

**provider_connections:** `id`, `user_id`, `provider_id`, `status`, `granted_scopes`, `encrypted_credential_ref`, `connected_at`, `expires_at`, `revoked_at`. لا تُخزن كلمة مرور مزود النقل أو OTP أو Cookies أو رموز دفع في قاعدة بيانات Fahr24.

**المواقع:** حفظ المفضلة فقط بطلب المستخدم، وحذف إحداثيات البحث أو تقليل مدة الاحتفاظ بها إلى الحد الضروري. سجلات النظام لا تحتوي على مواقع دقيقة افتراضياً.

## 10. الأمن والخصوصية والامتثال

- مراجعة GDPR بما في ذلك أساس المعالجة، إشعار الخصوصية، اتفاقيات معالجة البيانات، حقوق الوصول والحذف.
- OAuth: `state` وPKCE، وتحقق redirect URI، وتدوير الرموز وإلغاؤها حيث يدعمه المزود.
- Secrets Store منفصل عن تطبيق الهاتف وعن السجلات.
- تشفير أثناء النقل والتخزين، وضبط RBAC ومنع IDOR، وRate limiting.
- لا تعتمد المنصة على جلسات حسابات Uber/Bolt/FREENOW غير الرسمية أو تجميع Cookies أو محاكاة تسجيل دخول المستخدم.
- مراجعة قيود استخدام العلامات التجارية والروابط والتعريفات وشروط المقارنة قبل نشر التطبيق.
- تقييم متطلبات قانون نقل الركاب الألماني حسب نموذج العمل الفعلي.

## 11. مراحل التنفيذ (مقترح تسلسلي سريع)

### Sprint 0 — Foundation

**المخرجات:** Monorepo؛ Mobile؛ API؛ CI؛ OpenAPI؛ MockProvider؛ وثائق؛ اختبار Vertical Slice.
**Done:** يعمل Mobile → POST /v1/quotes/compare → Demo quotes، مع `DEMO` ظاهر، وتمر Lint/Typecheck/Tests.

### Sprint 1 — Search & Routes

**المخرجات:** Autocomplete، حقلان للعناوين، Routing، صلاحية الموقع الاختيارية، empty/error states.
**Done:** يمكن تنفيذ رحلة اختبار حقيقية بإحداثيات صحيحة وحساب الطريق، دون بيانات أسعار منافسين غير مصرح بها.

### Sprint 2 — Fare Engine

**المخرجات:** TaxiTariffProvider، تعريفات مؤرخة، مصادر رسمية، Comparison UI، Sorting.
**Done:** تعطي حالات الاختبار نتائج حسابية متوقعة مع توثيق المعادلة وقيود التقدير.

### Sprint 3 — Auth & Connections

**المخرجات:** Guest، Apple/Google/Email، المفضلة، Connection Manager مع Mock OAuth، Consent، Disconnect.
**Done:** اختبارات PKCE وCSRF والتحقق من الصلاحيات والإلغاء، مع تعطيل مزودي النقل غير المصرح بهم.

### Sprint 4 — QA & Beta

**المخرجات:** E2E، Monitoring، Security review، مراجعة قانونية، TestFlight/Android internal beta.
**Done:** نسخة تجريبية تعمل ولا تدعي مقارنة الأسعار الحية دون توفر مصادر مرخصة.

### Gate مستقل: Live provider integration

لا يُفعّل Adapter إلا بعد: (1) توثيق رسمي؛ (2) صلاحيات API؛ (3) تصريح المقارنة وإعادة العرض؛ (4) شروط استخدام/تخزين؛ (5) اختبارات دقة وتوفر؛ (6) مراقبة الالتزام.

## 12. توزيع المسؤوليات

- Engineer A: Mobile / UX / Maps / E2E.
- Engineer B: Backend / Data Models / Quote Engine / Security.
- Claude Code: تنفيذ Issues ضيقة، Tests، Refactoring، Docs، عبر PRs قابلة للمراجعة.
- Product/Architecture Review: مراجعة العقود والامتثال وقرارات الإطلاق قبل الدمج.

## 13. معايير الإطلاق

- بحث موقعين يعمل على جهاز فعلي في iOS وAndroid.
- استخدام Guest متاح؛ جلسات المستخدمين مؤمنة.
- نتائج Demo واضحة وصريحة؛ لا يوجد سعر أو ETA مفبرك على أنه Live.
- التمييز بين fare range وfixed fare وpickup ETA وtrip duration.
- اختبارات الوحدات والتكامل وE2E الأساسية ناجحة.
- لا توجد أسرار في المستودع أو سجلات تعرض مواقع/بيانات حسابات حساسة.
- وثائق الخصوصية والشروط وحقوق البيانات مكتملة قبل النشر العام.
- تطبيقات المزودين غير المصرح بها ليست متصلة تلقائياً.

## 14. المخاطر والقرارات المفتوحة

| الخطر                                   | الأثر                         | التخفيف                                                   |
| --------------------------------------- | ----------------------------- | --------------------------------------------------------- |
| غياب وصول مسموح للأسعار الحية           | المنتج الأصلي لا يعمل كما خُطط | إطلاق تجربة تقديرات موثقة + Deep Links؛ تواصل تجاري متوازٍ |
| فروق التسعير والخصومات الشخصية          | مقارنة مضللة                  | توضيح نوع السعر والتغطية وحدود الدقة                      |
| أسعار Taxi تختلف باختلاف المدينة والزمن | نتائج غير صحيحة               | تعريفات مؤرخة ومنسوبة للجهات المحلية + اختبارات           |
| تسرب توكنات أو مواقع                    | مخاطرة خصوصية وأمن            | PKCE، Secret Store، Data minimization، Audit              |
| التوسع الوطني قبل اختبار التغطية        | تجربة غير ثابتة               | Feature flags وتفعيل مدينة/مزود حسب الجودة                |
| احتكاك التسجيل الإلزامي                 | ضعف التحويل                   | Guest-first                                               |

## 15. تعليمات التنفيذ لـClaude Code (انسخ كـPrompt)

```text
You are the principal engineer implementing Fahr24 (www.fahr24.app), a Germany-focused iOS/Android ride comparison application.

Read this PRP in full before making changes. The team comprises two senior software engineers. Optimize for a clean, reviewable, working vertical slice rather than speculative features.

Critical constraints:
- No partnerships or permission to access live Uber/Bolt/FREENOW quotes exist.
- The user may consent to account linking, but that does not authorize scraping or use of undocumented endpoints.
- Never collect ride-platform passwords, OTPs, cookies, payment identifiers, or session tokens.
- Do not use reverse-engineered Uber GraphQL operations in application code.
- Mark all mock data DEMO. Do not invent live ETA or confirmed fare quotes.
- Only enable an integration after documentation, API access, permitted comparison/re-display, and security review are recorded.

Stack: Expo React Native TypeScript; NestJS TypeScript; pnpm Turborepo; shared Zod contracts; Postgres/PostGIS; optional Redis; Supabase Auth abstraction; GitHub Actions.

Implement Sprint 0 only:
1. Inspect runtime/repository and list existing files.
2. Propose file tree and dependencies (stable compatible versions).
3. Bootstrap monorepo with apps/mobile, apps/api, packages/contracts, packages/provider-sdk, packages/comparison-engine and docs.
4. Implement GET /health and POST /v1/quotes/compare with a deterministic DemoProvider.
5. Implement shared Quote, Coordinates, Availability, Fare, QuoteSource contracts and runtime validation.
6. Build a minimal mobile pickup/destination form and results screen showing DEMO prominently.
7. Add happy-path, invalid input, unavailable provider and sorting tests.
8. Add README, architecture decisions, .env.example, CI lint/typecheck/test workflows.
9. Run and report actual checks; do not claim tests passed if they were not run.
10. Produce a small next-sprint backlog; do not implement account links to unsupported providers.

Definition of done: a mobile-to-backend vertical slice runs locally, tests/lint/typecheck pass, secrets are excluded from Git, and data provenance is obvious.
```

## 16. مصادر مرجعية للتحقق لاحقاً

- Uber Developer Portal: https://developer.uber.com/
- Google Maps Platform documentation: https://developers.google.com/maps/documentation
- GDPR regulation: https://eur-lex.europa.eu/eli/reg/2016/679/oj
- German trademark search (DPMA): https://www.dpma.de/marken/markenrecherche/

**تنبيه:** هذه الوثيقة PRP/PRD تأسيسية وليست رأياً قانونياً أو تأكيداً لتوافر API. تتطلب قرارات الربط التجاري مراجعة الوثائق والشروط الفعلية قبل التنفيذ.
