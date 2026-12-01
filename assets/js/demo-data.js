/* ============================================================
   المترافع — البيانات التجريبية المحلية (نفس بيانات المعاينة)
   تُستخدم فقط في الوضع التجريبي عند غياب الـ API.
   ============================================================ */

export const DEMO_TODAY = '2026-12-01';

export const demoWorkspace = {
  id: 'demo', type: 'office', name: 'مكتب الشريف للمحاماة والاستشارات القانونية',
  role: 'owner',
};

export const demoMembers = [
  { id: 'm1', user_id: 'u1', full_name: 'أ. أحمد الشريف', phone: '0100 111 2233', role: 'owner', account_type: 'office_owner', seat_price_egp: 200, seat_payer: 'workspace', status: 'active' },
  { id: 'm2', user_id: 'u2', full_name: 'أ. منى خالد', phone: '0111 222 3344', role: 'lawyer', account_type: 'independent_lawyer', seat_price_egp: 100, seat_payer: 'workspace', status: 'active' },
  { id: 'm3', user_id: 'u3', full_name: 'أ. عمر فاروق', phone: '0122 333 4455', role: 'lawyer', account_type: 'independent_lawyer', seat_price_egp: 100, seat_payer: 'member', status: 'active' },
  { id: 'm4', user_id: 'u4', full_name: 'أ. سارة إبراهيم', phone: '0155 444 5566', role: 'lawyer', account_type: 'independent_lawyer', seat_price_egp: 100, seat_payer: 'workspace', status: 'active' },
  { id: 'm5', user_id: 'u5', full_name: 'هبة محمود — السكرتارية', phone: '0109 555 6677', role: 'secretary', account_type: 'secretary', seat_price_egp: 0, seat_payer: 'workspace', status: 'active' },
];

export const demoClients = [
  { id: 'c1', type: 'individual', full_name: 'محمود عبدالعزيز حسن', national_id: '2850•••••••342', commercial_register: null, phone: '0100 123 4567', whatsapp: '0100 123 4567', address: 'شارع الجمهورية — بني سويف', job: 'تاجر — محل أدوات كهربائية', code: 'C-1042', since: 'مارس 2023', cases_count: 4, balance: 12500, last_activity: 'جلسة اليوم 9:30 صباحاً', status: 'active' },
  { id: 'c2', type: 'individual', full_name: 'سارة محمد عبدالله', national_id: '2920•••••••518', commercial_register: null, phone: '0111 876 2043', whatsapp: '0111 876 2043', address: 'حي الزهور — بني سويف', job: 'موظفة', code: 'C-1087', since: 'يونيو 2025', cases_count: 2, balance: 6000, last_activity: 'أُضيف مستند قبل يومين', status: 'active' },
  { id: 'c3', type: 'company', full_name: 'شركة النيل للتجارة والتوريدات', national_id: null, commercial_register: '84512', phone: '0122 450 7789', whatsapp: '0122 450 7789', address: 'المنطقة الصناعية — بني سويف', job: 'شركة توريدات', code: 'C-1031', since: 'يناير 2024', cases_count: 7, balance: 38000, last_activity: 'اجتماع مراجعة أمس', status: 'active' },
  { id: 'c4', type: 'individual', full_name: 'منى خالد السيد', national_id: '2880•••••••904', commercial_register: null, phone: '0109 332 8810', whatsapp: '0109 332 8810', address: 'مدينة بني سويف الجديدة', job: 'ربة منزل', code: 'C-1063', since: 'سبتمبر 2025', cases_count: 1, balance: 0, last_activity: 'مكالمة متابعة قبل 3 أيام', status: 'active' },
  { id: 'c5', type: 'individual', full_name: 'حسين علي محمود', national_id: '2790•••••••266', commercial_register: null, phone: '0100 654 3321', whatsapp: '0100 654 3321', address: 'مركز الواسطى — بني سويف', job: 'صاحب مصنع', code: 'C-1018', since: 'نوفمبر 2022', cases_count: 5, balance: 9750, last_activity: 'توكيل ينتهي 28 ديسمبر', status: 'active' },
  { id: 'c6', type: 'company', full_name: 'شركة الدلتا للمقاولات', national_id: null, commercial_register: '91037', phone: '0155 208 6644', whatsapp: '0155 208 6644', address: 'كورنيش النيل — بني سويف', job: 'شركة مقاولات — قيد جديد', code: 'C-1094', since: 'ديسمبر 2026', cases_count: 0, balance: 0, last_activity: 'أُضيفت قبل ساعة', status: 'active' },
  { id: 'c7', type: 'individual', full_name: 'خالد عبدالرحمن سيد', national_id: '2830•••••••771', commercial_register: null, phone: '0127 990 1455', whatsapp: '0127 990 1455', address: 'حي مقبل — بني سويف', job: 'مهندس', code: 'C-1055', since: 'أبريل 2024', cases_count: 3, balance: 4200, last_activity: 'دفعة مسجلة قبل أسبوع', status: 'active' },
  { id: 'c8', type: 'individual', full_name: 'فاطمة الزهراء محمد', national_id: '2950•••••••103', commercial_register: null, phone: '0101 447 9026', whatsapp: '0101 447 9026', address: 'شارع صلاح سالم — بني سويف', job: 'طبيبة', code: 'C-1079', since: 'أغسطس 2025', cases_count: 2, balance: 0, last_activity: 'استشارة قبل أسبوعين', status: 'active' },
];

export const demoCases = [
  { id: 'k1', client_id: 'c1', case_number: '4521', case_year: 2025, subject: 'تعويض عن إتلاف محل تجاري', type_label: 'مدني — تعويض', court: 'محكمة بني سويف الابتدائية', circuit: 'الدائرة 3 مدني كلي', opponent: 'شركة النيل للتأمين', status: 'judged', status_label: 'صدر الحكم', assigned_name: 'أ. أحمد الشريف', claim_amount: 250000, filed_date: '2026-10-12' },
  { id: 'k2', client_id: 'c1', case_number: '2330', case_year: 2025, subject: 'نزاع على عقد توريد', type_label: 'تجاري', court: 'محكمة الجيزة الابتدائية', circuit: 'الدائرة 2 تجاري', opponent: 'شركة الأهرام للملابس الجاهزة', status: 'judged', status_label: 'صدر الحكم', assigned_name: 'أ. عمر فاروق', claim_amount: 96000, filed_date: '2026-10-05' },
  { id: 'k3', client_id: 'c2', case_number: '1187', case_year: 2026, subject: 'مطالبة بأجور ومستحقات مالية', type_label: 'عمال — مطالبة بأجور', court: 'محكمة الجيزة الابتدائية', circuit: 'الدائرة 7 عمال', opponent: 'شركة الأهرام للملابس الجاهزة', status: 'active', status_label: 'جارية — بانتظار جلسة', assigned_name: 'أ. منى خالد', claim_amount: 96000, filed_date: '2026-10-05' },
  { id: 'k4', client_id: 'c1', case_number: '987', case_year: 2026, subject: 'مطالبة بقيمة شيكات', type_label: 'تجاري', court: 'محكمة بني سويف الابتدائية', circuit: 'الدائرة 5 تجاري', opponent: 'سامح رمضان علي', status: 'active', status_label: 'بانتظار جلسة', assigned_name: 'أ. أحمد الشريف', claim_amount: 64000, filed_date: '2026-11-18' },
  { id: 'k5', client_id: 'c4', case_number: '764', case_year: 2026, subject: 'نفقة — أحوال شخصية', type_label: 'أحوال شخصية', court: 'محكمة الأسرة ببني سويف', circuit: 'دائرة الأسرة 2', opponent: 'خالد السيد — الزوج', status: 'active', status_label: 'جارية', assigned_name: 'أ. سارة إبراهيم', claim_amount: 48000, filed_date: '2026-09-21' },
  { id: 'k6', client_id: 'c3', case_number: '1520', case_year: 2025, subject: 'منازعة عقد توريد', type_label: 'تجاري', court: 'محكمة بني سويف الابتدائية', circuit: 'الدائرة 4 تجاري', opponent: 'شركة الدلتا للمقاولات', status: 'active', status_label: 'جارية — مرافعة', assigned_name: 'أ. أحمد الشريف', claim_amount: 210000, filed_date: '2026-08-30' },
];

export const demoCaseTimeline = {
  k1: [
    { id: 't1', event_date: '2026-10-12', title: 'إنشاء القضية وقيدها', description: 'قُيدت الصحيفة وسُددت الرسوم القضائية، واستُلم التوكيل العام من الموكل وأُرفق بالملف.', final: false },
    { id: 't2', event_date: '2026-11-02', title: 'تحديد أول جلسة', description: 'حُددت جلسة 16 نوفمبر أمام الدائرة 3 مدني كلي، وتم إعلان الشركة الخصم بالصحيفة.', final: false },
    { id: 't3', event_date: '2026-11-16', title: 'تأجيل للاطلاع والمستندات', description: 'أجّلت المحكمة الدعوى لجلسة 1 ديسمبر للاطلاع وتبادل المستندات بين الطرفين.', final: false },
    { id: 't4', event_date: '2026-11-23', title: 'تقديم مذكرة الدفاع', description: 'أُودعت مذكرة الدفاع وحافظة مستندات (4 مستندات) بقلم كتاب المحكمة.', final: false },
    { id: 't5', event_date: '2026-11-30', title: 'صدور الحكم — لصالح الموكل', description: 'حُكم بتعويض 180,000 جنيه والمصروفات لصالح الموكل. آخر ميعاد للطعن: الخميس 10 ديسمبر 2026.', final: true },
  ],
};

export const demoDocuments = {
  k1: [
    { id: 'd1', name: 'صحيفة الدعوى المُعلنة', mime_type: 'application/pdf', size_bytes: 962560, created_at: '2026-10-12', source: 'upload' },
    { id: 'd2', name: 'التوكيل العام 1874/ب — 2025', mime_type: 'application/pdf', size_bytes: 522240, created_at: '2026-10-12', source: 'upload' },
    { id: 'd3', name: 'محضر إثبات حالة — إتلاف المحل التجاري', mime_type: 'application/pdf', size_bytes: 1153433, created_at: '2026-10-14', source: 'upload' },
    { id: 'd4', name: 'حافظة مستندات: فواتير البضاعة التالفة (4 مستندات)', mime_type: 'application/pdf', size_bytes: 2411724, created_at: '2026-11-23', source: 'upload' },
    { id: 'd5', name: 'مذكرة الدفاع المُودعة', mime_type: 'application/msword', size_bytes: 122880, created_at: '2026-11-23', source: 'upload' },
    { id: 'd6', name: 'صورة الحكم — 30 نوفمبر 2026', mime_type: 'image/jpeg', size_bytes: 798720, created_at: '2026-12-01', source: 'scan' },
  ],
};

/* كشف حساب الموكل الأول — حركات برصيد جارٍ (نفس أرقام المعاينة) */
export const demoStatement = {
  c1: {
    agreements: [{ id: 'a1', total_egp: 25000, notes: 'أتعاب متفق عليها عند فتح ملف قضية 4521', case_id: 'k1' }],
    entries: [
      { id: 'l1', entry_date: '2026-10-12', entry_type: 'fee_charge', notes: 'أتعاب متفق عليها عند فتح الملف', amount_egp: 25000, running_balance: 25000 },
      { id: 'l2', entry_date: '2026-10-12', entry_type: 'fee_payment', notes: 'دفعة مقدمة من الموكل — نقداً', amount_egp: 10000, running_balance: 15000 },
      { id: 'l3', entry_date: '2026-11-02', entry_type: 'expense', notes: 'مصروفات إعلان ومحضرين', amount_egp: 850, running_balance: 15850 },
      { id: 'l4', entry_date: '2026-11-23', entry_type: 'fee_payment', notes: 'دفعة ثانية — تحويل بنكي', amount_egp: 7500, running_balance: 8350 },
      { id: 'l5', entry_date: '2026-11-30', entry_type: 'expense', notes: 'مصروفات استخراج صورة الحكم', amount_egp: 300, running_balance: 8650 },
    ],
    totals: { charged_total: 25000, paid_total: 17500, expenses_total: 1150, reimbursements_total: 0, fees_outstanding: 7500, expenses_outstanding: 1150, balance: 8650 },
  },
};

export const demoPoas = [
  { id: 'p1', client_id: 'c1', poa_number: 'عام 1874/ب لسنة 2025', notary_office: 'مكتب الشهر العقاري ببني سويف', issue_date: '2025-10-08', type: 'general', status: 'active', cases_count: 4 },
  { id: 'p2', client_id: 'c5', poa_number: 'خاص 932/أ لسنة 2026', notary_office: 'مكتب الشهر العقاري بالواسطى', issue_date: '2026-01-15', type: 'special', status: 'expiring', expiry_note: 'ينتهي 28 ديسمبر 2026', cases_count: 5 },
  { id: 'p3', client_id: 'c2', poa_number: 'عام 2210/ج لسنة 2026', notary_office: 'مكتب الشهر العقاري ببني سويف', issue_date: '2026-09-02', type: 'general', status: 'active', cases_count: 2 },
];

export const demoRoll = [
  { id: 'h1', hearing_date: '2026-12-01', hearing_time: '09:30', case_id: 'k1', case_label: '4521 لسنة 2025', subject: 'تعويض عن إتلاف محل تجاري — مدني', client_name: 'محمود عبدالعزيز حسن', court: 'بني سويف الابتدائية — الدائرة 3 مدني كلي', assigned_name: 'أ. أحمد الشريف', purpose: 'استلام صورة الحكم ومتابعة التنفيذ' },
  { id: 'h2', hearing_date: '2026-12-01', hearing_time: '12:00', case_id: 'k2', case_label: '2330 لسنة 2025', subject: 'نزاع على عقد توريد — تجاري', client_name: 'محمود عبدالعزيز حسن', court: 'الجيزة الابتدائية — الدائرة 2 تجاري', assigned_name: 'أ. عمر فاروق', purpose: 'استلام صورة الحكم من قلم الكتاب' },
  { id: 'h3', hearing_date: '2026-12-03', hearing_time: '10:00', case_id: 'k3', case_label: '1187 لسنة 2026', subject: 'مطالبة بأجور ومستحقات — عمال', client_name: 'سارة محمد عبدالله', court: 'الجيزة الابتدائية — الدائرة 7 عمال', assigned_name: 'أ. منى خالد', purpose: 'مرافعة — المذكرة جاهزة' },
  { id: 'h4', hearing_date: '2026-12-04', hearing_time: '11:30', case_id: 'k5', case_label: '764 لسنة 2026', subject: 'نفقة — أحوال شخصية', client_name: 'منى خالد السيد', court: 'محكمة الأسرة ببني سويف', assigned_name: 'أ. سارة إبراهيم', purpose: 'تقديم مستندات الدخل' },
  { id: 'h5', hearing_date: '2026-12-07', hearing_time: '09:00', case_id: 'k6', case_label: '1520 لسنة 2025', subject: 'منازعة عقد توريد — تجاري', client_name: 'شركة النيل للتجارة والتوريدات', court: 'بني سويف الابتدائية — الدائرة 4 تجاري', assigned_name: 'أ. أحمد الشريف', purpose: 'المذكرة جاهزة ومُودعة' },
  { id: 'h6', hearing_date: '2026-12-14', hearing_time: '09:00', case_id: 'k4', case_label: '987 لسنة 2026', subject: 'مطالبة بقيمة شيكات — تجاري', client_name: 'محمود عبدالعزيز حسن', court: 'بني سويف الابتدائية — الدائرة 5 تجاري', assigned_name: 'أ. أحمد الشريف', purpose: 'أول جلسة — إعلان الخصم تم' },
];

export const demoDeadlines = [
  { id: 'dl1', case_id: 'k1', case_label: '4521 لسنة 2025', type: 'appeal', type_label: 'آخر ميعاد لطعن — تعويض', due_date: '2026-12-10', days_remaining: 9, status: 'open' },
  { id: 'dl2', case_id: 'k4', case_label: '987 لسنة 2026', type: 'hearing_prep', type_label: 'أول جلسة — مطالبة بقيمة شيكات', due_date: '2026-12-14', days_remaining: 13, status: 'open' },
  { id: 'dl3', case_id: null, case_label: 'توكيلات', type: 'poa', type_label: 'انتهاء توكيل الموكل حسين علي محمود — يُجدَّد قبل نهاية الشهر', due_date: '2026-12-28', days_remaining: 27, status: 'open' },
];

export const demoTasks = [
  { id: 'tk1', title: 'إيداع مذكرة الدفاع — قضية 4521', type: 'memo_filing', case_label: '4521 لسنة 2025', assignee_name: 'أ. أحمد الشريف', due_at: '2026-12-01T09:00', priority: 2, status: 'done', status_label: 'تمت', mine: true },
  { id: 'tk2', title: 'دفع رسوم الطعن — قضية 986 لسنة 2024', type: 'payment', case_label: '986 لسنة 2024', assignee_name: 'أ. عمر فاروق', due_at: '2026-11-30T12:00', priority: 1, status: 'in_progress', status_label: 'متأخرة', is_overdue: true, mine: false },
  { id: 'tk3', title: 'استلام صورة الحكم — قضية 2330', type: 'pickup', case_label: '2330 لسنة 2025', assignee_name: 'أ. أحمد الشريف', due_at: '2026-12-01T14:00', priority: 2, status: 'new', status_label: 'اليوم', mine: true },
  { id: 'tk4', title: 'إعلان الخصم بصحيفة قضية 987', type: 'announcement', case_label: '987 لسنة 2026', assignee_name: 'أ. منى خالد', due_at: '2026-12-05T10:00', priority: 2, status: 'in_progress', status_label: 'جارية', mine: false },
  { id: 'tk5', title: 'مراجعة حافظة مستندات قضية 1187', type: 'review', case_label: '1187 لسنة 2026', assignee_name: 'أ. أحمد الشريف', due_at: '2026-12-02T11:00', priority: 3, status: 'new', status_label: 'غداً', mine: true },
];

export const demoNotifications = [
  { id: 'n1', type: 'judgment', title: 'صدر الحكم في قضية 4521 لسنة 2025', body: 'لصالح الموكل محمود عبدالعزيز حسن بتعويض 180,000 جنيه والمصروفات — وسُجّل آخر ميعاد للطعن: الخميس 10 ديسمبر.', created_at: '2026-12-01T10:05', read_at: null },
  { id: 'n2', type: 'document', title: 'مستند جديد في قضية 1187 لسنة 2026', body: 'أ. منى خالد أضافت مستنداً جديداً (كشف حساب بنكي — 2025) إلى ملف الموكلة سارة محمد عبدالله.', created_at: '2026-12-01T09:40', read_at: null },
  { id: 'n3', type: 'task_overdue', title: 'مهمة تجاوزت موعدها', body: 'مهمة «دفع رسوم الطعن» تجاوزت موعدها — مسندة إلى أ. عمر فاروق وتحتاج متابعة فورية.', created_at: '2026-12-01T08:15', read_at: null },
  { id: 'n4', type: 'client', title: 'موكل جديد في السجل', body: 'السكرتارية سجّلت موكلاً جديداً: شركة الدلتا للمقاولات (سجل تجاري 91037) وفُتح لها ملف شامل بانتظار أول قضية.', created_at: '2026-11-30T16:20', read_at: '2026-11-30T18:00' },
];

export const demoEntries = [
  { serial: '٩٤', when: 'اليوم — 10:05 صباحاً', html: '<b>صدر الحكم في قضية 4521 لسنة 2025</b> لصالح الموكل محمود عبدالعزيز حسن بتعويض 180,000 جنيه والمصروفات — وسُجّل آخر ميعاد للطعن: الخميس 10 ديسمبر.' },
  { serial: '٩٣', when: 'اليوم — 9:40 صباحاً', html: '<b>أ. منى خالد</b> أضافت مستنداً جديداً إلى قضية 1187 لسنة 2026 (كشف حساب بنكي — 2025) وأرفقته بملف الموكلة سارة محمد عبدالله.' },
  { serial: '٩٢', when: 'اليوم — 8:15 صباحاً', html: '<b>تنبيه تلقائي:</b> مهمة «دفع رسوم الطعن» تجاوزت موعدها — مسندة إلى أ. عمر فاروق وتحتاج متابعة فورية.' },
  { serial: '٩١', when: 'أمس — 4:20 مساءً', html: '<b>السكرتارية</b> سجّلت موكلاً جديداً: شركة الدلتا للمقاولات (سجل تجاري 91037) وفُتح لها ملف شامل بانتظار أول قضية.' },
];

export const demoFinanceSummary = {
  total_outstanding_balance: 86400,
  collected_this_month: 47500,
  charged_this_month: 31200,
  expenses_this_month: 4950,
};

export const demoStats = { activeCases: 128, weekHearings: 14, overdueTasks: 3, clientsTotal: 86 };
