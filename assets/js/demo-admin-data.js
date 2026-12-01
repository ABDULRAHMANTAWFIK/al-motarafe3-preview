/* ============================================================
   المترافع — بيانات إدارة المنصة التجريبية (وضع المعاينة فقط)
   عيّنات محلية قابلة للتعديل أثناء الجلسة حتى تنعكس إجراءات
   الإدارة (قبول/رفض/رد/تسعير) على القوائم فوراً — بلا أي خادم.
   الأشكال مطابقة لاستجابات وحدة الإدارة في الـ Backend.
   ============================================================ */

export const demoAdminUser = {
  id: 'admin-demo', full_name: 'إدارة منصة المترافع', phone: '0100 000 0001',
  account_type: 'platform_admin',
};

/* ---------- تحققات النقابة (users بـ verification_status) ---------- */
export const demoVerifications = [
  { id: 'av1', account_type: 'independent_lawyer', full_name: 'أ. كريم سامي حسن', phone: '0101 234 8890', email: 'karim.sami@example.com', bar_number: 'قيد 512340 — استئناف القاهرة', bar_card_document_id: 'doc-av1', verification_status: 'pending', verified_at: null, verified_by_name: null, created_at: '2026-11-28T09:12' },
  { id: 'av2', account_type: 'office_owner', full_name: 'أ. هاني عبدالمنعم رزق', phone: '0112 908 3345', email: 'hany.office@example.com', bar_number: 'قيد 208771 — نقابة بني سويف', bar_card_document_id: 'doc-av2', verification_status: 'pending', verified_at: null, verified_by_name: null, created_at: '2026-11-29T13:40' },
  { id: 'av3', account_type: 'independent_lawyer', full_name: 'أ. دينا مصطفى كامل', phone: '0123 771 2098', email: 'dina.mostafa@example.com', bar_number: 'قيد 633102 — استئناف بني سويف', bar_card_document_id: null, verification_status: 'pending', verified_at: null, verified_by_name: null, created_at: '2026-11-30T10:05' },
  { id: 'av4', account_type: 'independent_lawyer', full_name: 'أ. محمود طارق السيد', phone: '0109 665 1273', email: 'mahmoud.tarek@example.com', bar_number: 'قيد 417055 — استئناف القاهرة', bar_card_document_id: 'doc-av4', verification_status: 'approved', verified_at: '2026-11-27T11:30', verified_by_name: 'إدارة منصة المترافع', created_at: '2026-11-25T08:20' },
  { id: 'av5', account_type: 'office_owner', full_name: 'أ. وليد حسن علي', phone: '0155 310 7742', email: 'walid.hassan@example.com', bar_number: 'قيد — بيانات ناقصة', bar_card_document_id: null, verification_status: 'rejected', verified_at: '2026-11-26T14:02', verified_by_name: 'إدارة منصة المترافع', created_at: '2026-11-24T17:45' },
];

/* ---------- مساحات العمل ---------- */
export const demoAdminWorkspaces = [
  { id: 'aw1', type: 'office', name: 'مكتب الشريف للمحاماة والاستشارات القانونية', is_active: true, created_at: '2026-03-14T10:00', owner_name: 'أ. أحمد الشريف', owner_phone: '0100 111 2233', members_count: 5, cases_count: 128, clients_count: 86 },
  { id: 'aw2', type: 'office', name: 'مكتب النيل للاستشارات القانونية', is_active: true, created_at: '2026-06-02T09:30', owner_name: 'أ. هاني عبدالمنعم رزق', owner_phone: '0112 908 3345', members_count: 3, cases_count: 41, clients_count: 33 },
  { id: 'aw3', type: 'personal', name: 'المساحة الشخصية — أ. كريم سامي حسن', is_active: true, created_at: '2026-11-28T09:15', owner_name: 'أ. كريم سامي حسن', owner_phone: '0101 234 8890', members_count: 1, cases_count: 0, clients_count: 0 },
  { id: 'aw4', type: 'office', name: 'مكتب العدالة للمحاماة', is_active: false, created_at: '2026-01-19T12:00', owner_name: 'أ. وليد حسن علي', owner_phone: '0155 310 7742', members_count: 2, cases_count: 17, clients_count: 12 },
];

/* ---------- إجازات المحاكم الرسمية ---------- */
export const demoHolidays = [
  { id: 'ah1', holiday_date: '2026-12-06', name: 'إجازة قضائية — صيانة مجمع محاكم بني سويف' },
  { id: 'ah2', holiday_date: '2027-01-07', name: 'عيد الميلاد المجيد' },
  { id: 'ah3', holiday_date: '2027-01-25', name: 'عيد الشرطة وثورة 25 يناير' },
];

/* ---------- القوائم العامة (workspace_id فارغ) ---------- */
export const demoCatalogs = {
  courts: [
    { id: 'ac1', workspace_id: null, name: 'محكمة بني سويف الابتدائية', governorate: 'بني سويف', is_active: true },
    { id: 'ac2', workspace_id: null, name: 'محكمة الجيزة الابتدائية', governorate: 'الجيزة', is_active: true },
    { id: 'ac3', workspace_id: null, name: 'محكمة الأسرة ببني سويف', governorate: 'بني سويف', is_active: true },
    { id: 'ac4', workspace_id: null, name: 'محكمة استئناف بني سويف', governorate: 'بني سويف', is_active: false },
  ],
  'case-types': [
    { id: 'at1', workspace_id: null, name: 'مدني — تعويض', is_active: true },
    { id: 'at2', workspace_id: null, name: 'تجاري', is_active: true },
    { id: 'at3', workspace_id: null, name: 'عمال — مطالبة بأجور', is_active: true },
    { id: 'at4', workspace_id: null, name: 'أحوال شخصية', is_active: true },
    { id: 'at5', workspace_id: null, name: 'جنائي', is_active: true },
  ],
  'document-categories': [
    { id: 'ad1', workspace_id: null, name: 'صحائف ومذكرات', is_active: true },
    { id: 'ad2', workspace_id: null, name: 'توكيلات', is_active: true },
    { id: 'ad3', workspace_id: null, name: 'أحكام وقرارات', is_active: true },
    { id: 'ad4', workspace_id: null, name: 'مستندات مالية', is_active: true },
  ],
};

/* ---------- الاشتراكات والمدفوعات (المرحلة ٣) ----------
   الأشكال مطابقة لاستجابات /admin/subscriptions و /admin/payments:
   الصفوف تحمل effective_status المحسوبة، والتفاصيل تحمل items
   وinvoices، وأحداث الدفع تحمل signature_valid وحقول الفاتورة. */
export const demoAdminSubscriptions = [
  {
    id: 'as1', workspace_id: 'aw1', user_id: null, kind: 'workspace_plan',
    workspace_name: 'مكتب الشريف للمحاماة والاستشارات القانونية', workspace_type: 'office',
    owner_name: 'أ. أحمد الشريف', owner_phone: '0100 111 2233',
    status: 'active', effective_status: 'active',
    trial_ends_at: '2026-03-17', current_period_start: '2026-11-20', current_period_end: '2026-12-20',
    grace_ends_at: '2026-12-22', auto_renew: true, fawaterk_token_ref: 'tok-demo-1',
    created_at: '2026-03-14T10:00',
    items: [
      { id: 'ai1', description: 'الاشتراك الأساسي لمساحة العمل', member_user_id: null, payer: 'workspace', amount_egp: 200 },
      { id: 'ai2', description: 'مقعد محامٍ إضافي — أ. منى خالد', member_user_id: 'u2', payer: 'workspace', amount_egp: 100 },
      { id: 'ai3', description: 'مقعد محامٍ إضافي — أ. سارة إبراهيم', member_user_id: 'u4', payer: 'workspace', amount_egp: 100 },
    ],
    invoices: [
      { id: 'inv-a1', subscription_id: 'as1', workspace_id: 'aw1', user_id: null, amount_egp: 400, billing_cycle: 'monthly', period_start: '2026-11-20', period_end: '2026-12-20', status: 'paid', fawaterk_invoice_ref: 'key-demo-a1', fawaterk_invoice_id: '88112233', created_at: '2026-11-20T09:00', paid_at: '2026-11-20T09:02' },
      { id: 'inv-a0', subscription_id: 'as1', workspace_id: 'aw1', user_id: null, amount_egp: 400, billing_cycle: 'monthly', period_start: '2026-10-20', period_end: '2026-11-20', status: 'paid', fawaterk_invoice_ref: 'key-demo-a0', fawaterk_invoice_id: '88001122', created_at: '2026-10-20T09:00', paid_at: '2026-10-20T09:05' },
    ],
  },
  {
    id: 'as2', workspace_id: 'aw2', user_id: null, kind: 'workspace_plan',
    workspace_name: 'مكتب النيل للاستشارات القانونية', workspace_type: 'office',
    owner_name: 'أ. هاني عبدالمنعم رزق', owner_phone: '0112 908 3345',
    status: 'trial', effective_status: 'trial',
    trial_ends_at: '2026-12-03', current_period_start: null, current_period_end: null,
    grace_ends_at: null, auto_renew: false, fawaterk_token_ref: null,
    created_at: '2026-11-30T09:30',
    items: [], invoices: [],
  },
  {
    id: 'as3', workspace_id: 'aw4', user_id: null, kind: 'workspace_plan',
    workspace_name: 'مكتب العدالة للمحاماة', workspace_type: 'office',
    owner_name: 'أ. وليد حسن علي', owner_phone: '0155 310 7742',
    status: 'grace', effective_status: 'grace',
    trial_ends_at: '2026-01-22', current_period_start: '2026-10-30', current_period_end: '2026-11-29',
    grace_ends_at: '2026-12-01', auto_renew: false, fawaterk_token_ref: null,
    created_at: '2026-01-19T12:00',
    items: [
      { id: 'ai4', description: 'الاشتراك الأساسي لمساحة العمل', member_user_id: null, payer: 'workspace', amount_egp: 200 },
      { id: 'ai5', description: 'مقعد محامٍ إضافي', member_user_id: null, payer: 'workspace', amount_egp: 100 },
    ],
    invoices: [
      { id: 'inv-c1', subscription_id: 'as3', workspace_id: 'aw4', user_id: null, amount_egp: 300, billing_cycle: 'monthly', period_start: '2026-11-29', period_end: '2026-12-29', status: 'pending', fawaterk_invoice_ref: 'key-demo-c1', fawaterk_invoice_id: '88334455', created_at: '2026-11-29T10:00', paid_at: null },
      { id: 'inv-c0', subscription_id: 'as3', workspace_id: 'aw4', user_id: null, amount_egp: 300, billing_cycle: 'monthly', period_start: '2026-11-29', period_end: '2026-12-29', status: 'failed', fawaterk_invoice_ref: 'key-demo-c0', fawaterk_invoice_id: '88330000', created_at: '2026-11-28T10:00', paid_at: null },
    ],
  },
  {
    id: 'as4', workspace_id: null, user_id: 'u3', kind: 'personal_upgrade',
    workspace_name: null, workspace_type: null,
    owner_name: 'أ. عمر فاروق', owner_phone: '0122 333 4455',
    status: 'active', effective_status: 'active',
    trial_ends_at: null, current_period_start: null, current_period_end: null,
    grace_ends_at: null, auto_renew: false, fawaterk_token_ref: null,
    created_at: '2026-11-15T11:00',
    items: [
      { id: 'ai6', description: 'ترقية الشغل الخاص — إضافة شغل خاص لحساب محامٍ إضافي بمكتب', member_user_id: 'u3', payer: 'member', amount_egp: 100 },
    ],
    invoices: [
      { id: 'inv-u1', subscription_id: 'as4', workspace_id: null, user_id: 'u3', amount_egp: 100, billing_cycle: null, period_start: null, period_end: null, status: 'paid', fawaterk_invoice_ref: 'key-demo-u1', fawaterk_invoice_id: '88556677', created_at: '2026-11-15T11:00', paid_at: '2026-11-15T11:01' },
    ],
  },
];

export const demoAdminPaymentEvents = [
  { id: 'pe1', invoice_id: 'inv-a1', provider: 'fawaterk', provider_ref: 'key-demo-a1', event_type: 'webhook_paid', payload: '{"invoice_id":88112233,"invoice_status":"paid"}', signature_valid: true, processed_at: '2026-11-20T09:02', created_at: '2026-11-20T09:02', invoice_amount: 400, invoice_status: 'paid' },
  { id: 'pe2', invoice_id: 'inv-c1', provider: 'fawaterk', provider_ref: 'key-demo-c1', event_type: 'webhook_paid', payload: '{"invoice_id":88334455,"invoice_status":"paid"}', signature_valid: false, processed_at: null, created_at: '2026-11-30T08:40', invoice_amount: 300, invoice_status: 'pending' },
  { id: 'pe3', invoice_id: 'inv-u1', provider: 'fawaterk', provider_ref: 'key-demo-u1', event_type: 'webhook_paid', payload: '{"invoice_id":88556677,"invoice_status":"paid"}', signature_valid: true, processed_at: '2026-11-15T11:01', created_at: '2026-11-15T11:01', invoice_amount: 100, invoice_status: 'paid' },
];

/* ---------- تذاكر الدعم ---------- */
export const demoTickets = [
  {
    id: 'tkA', workspace_id: 'aw1', workspace_name: 'مكتب الشريف للمحاماة والاستشارات القانونية',
    user_id: 'u1', user_name: 'أ. أحمد الشريف', user_phone: '0100 111 2233',
    subject: 'الماسح الضوئي لا يرفع ملفات أكبر من ١٠ ميجا', status: 'open',
    created_at: '2026-11-30T15:10', updated_at: '2026-11-30T15:10', messages_count: 1,
    messages: [
      { id: 'tm1', sender_user_id: 'u1', sender_name: 'أ. أحمد الشريف', sender_type: 'office_owner', body: 'عند مسح حافظة مستندات كبيرة يفشل الرفع بعد اكتمال المسح. جرّبنا من جهازين مختلفين ونفس النتيجة.', created_at: '2026-11-30T15:10' },
    ],
  },
  {
    id: 'tkB', workspace_id: 'aw2', workspace_name: 'مكتب النيل للاستشارات القانونية',
    user_id: 'u6', user_name: 'أ. هاني عبدالمنعم رزق', user_phone: '0112 908 3345',
    subject: 'طلب نقل بياناتنا القديمة من ملفات إكسل', status: 'in_progress',
    created_at: '2026-11-27T10:22', updated_at: '2026-11-29T09:00', messages_count: 2,
    messages: [
      { id: 'tm2', sender_user_id: 'u6', sender_name: 'أ. هاني عبدالمنعم رزق', sender_type: 'office_owner', body: 'لدينا سجل موكلين وقضايا في ملفات إكسل منذ ٢٠١٩ ونريد نقلها إلى المنصة.', created_at: '2026-11-27T10:22' },
      { id: 'tm3', sender_user_id: 'admin-demo', sender_name: 'إدارة منصة المترافع', sender_type: 'platform_admin', body: 'استلمنا الملفات وهي قيد المراجعة. سنرسل عرض سعر الاستيراد بعد حصر عدد السجلات.', created_at: '2026-11-29T09:00' },
    ],
  },
  {
    id: 'tkC', workspace_id: 'aw1', workspace_name: 'مكتب الشريف للمحاماة والاستشارات القانونية',
    user_id: 'u5', user_name: 'هبة محمود — السكرتارية', user_phone: '0109 555 6677',
    subject: 'كيف أمنح صلاحية الاطلاع على ملف موكل واحد فقط؟', status: 'waiting_user',
    created_at: '2026-11-25T11:00', updated_at: '2026-11-26T10:30', messages_count: 2,
    messages: [
      { id: 'tm4', sender_user_id: 'u5', sender_name: 'هبة محمود — السكرتارية', sender_type: 'secretary', body: 'أحتاج الاطلاع على مستندات موكل واحد فقط لمتابعة جلساته، دون بقية ملفات المكتب.', created_at: '2026-11-25T11:00' },
      { id: 'tm5', sender_user_id: 'admin-demo', sender_name: 'إدارة منصة المترافع', sender_type: 'platform_admin', body: 'يمنحك صاحب المكتب الإذن على ملف الموكل بعينه من صفحة إعدادات المكتب ← الأذونات على الموارد. أخبرينا إن تعذّر ظهور الخيار لديه.', created_at: '2026-11-26T10:30' },
    ],
  },
];

/* ---------- طلبات الاستيراد ---------- */
export const demoImports = [
  { id: 'im1', workspace_id: 'aw2', workspace_name: 'مكتب النيل للاستشارات القانونية', requested_by: 'u6', requested_by_name: 'أ. هاني عبدالمنعم رزق', requested_by_phone: '0112 908 3345', status: 'requested', quoted_fee_egp: null, notes: 'ملفات إكسل: ٣٤٠ موكلاً و٥١٠ قضايا تقريباً منذ ٢٠١٩.', created_at: '2026-11-27T10:25', updated_at: '2026-11-27T10:25' },
  { id: 'im2', workspace_id: 'aw1', workspace_name: 'مكتب الشريف للمحاماة والاستشارات القانونية', requested_by: 'u1', requested_by_name: 'أ. أحمد الشريف', requested_by_phone: '0100 111 2233', status: 'quoted', quoted_fee_egp: 750, notes: 'سجل ورقي مُصوَّر: ١٢٠ ملف موكل.', created_at: '2026-11-20T12:00', updated_at: '2026-11-21T09:15' },
  { id: 'im3', workspace_id: 'aw4', workspace_name: 'مكتب العدالة للمحاماة', requested_by: 'u7', requested_by_name: 'أ. وليد حسن علي', requested_by_phone: '0155 310 7742', status: 'done', quoted_fee_egp: 400, notes: 'اكتمل الاستيراد وتم التحقق مع المكتب.', created_at: '2026-10-05T10:00', updated_at: '2026-10-12T13:00' },
];
