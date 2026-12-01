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
