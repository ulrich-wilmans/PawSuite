export const INVOICE_STATUS = {
  DRAFT: 'draft',
  SENT: 'sent',
  PAID: 'paid',
  OVERDUE: 'overdue',
};

export const JOB_STATUS = {
  SCHEDULED: 'scheduled',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  NO_SHOW: 'no-show',
};

export const FREQUENCIES = [
  { value: 'daily', label: 'Daily', defaultCount: 7 },
  { value: 'weekly', label: 'Weekly', defaultCount: 4 },
  { value: 'biweekly', label: 'Biweekly', defaultCount: 2 },
  { value: 'monthly', label: 'Monthly', defaultCount: 3 },
];

export const SERVICE_UNITS = [
  'per walk',
  'per hour',
  'per day',
  'per night',
  'per visit',
  'flat fee',
];

export const DEFAULT_SERVICES = [
  {
    emoji: '🐕',
    name: 'Dog Walk',
    description: 'Standard neighbourhood walk',
    rate: 150,
    unit: 'per walk',
    vatApplicable: true,
    isActive: true,
  },
  {
    emoji: '🏠',
    name: 'Pet Sitting',
    description: 'In-home pet sitting visit',
    rate: 250,
    unit: 'per visit',
    vatApplicable: true,
    isActive: true,
  },
  {
    emoji: '🌙',
    name: 'Overnight Stay',
    description: 'Overnight care at the client home',
    rate: 450,
    unit: 'per night',
    vatApplicable: true,
    isActive: true,
  },
  {
    emoji: '🚪',
    name: 'Home Visit',
    description: 'Quick check-in home visit',
    rate: 120,
    unit: 'per visit',
    vatApplicable: true,
    isActive: true,
  },
];

export const DEFAULT_COMPANY = {
  businessName: '',
  tradingName: '',
  regNumber: '',
  email: '',
  phone: '',
  address: '',
  vatNumber: '',
  logo: '',
  defaultVatRate: 15,
  paymentTermsDays: 14,
  bankName: '',
  accountNumber: '',
  branchCode: '',
  accountType: '',
  invoicePrefix: 'INV',
  invoiceAccent: '#1A3557',
};

export const DEFAULT_PREFERENCES = {
  theme: 'system', // system | light | dark
  currencySymbol: 'R',
  locale: 'en-ZA',
  dateFormat: 'DD/MM/YYYY', // or YYYY-MM-DD
  firstDayOfWeek: 1, // 0 = Sunday, 1 = Monday
  defaultDueDays: 14,
  autoSaveDrafts: true,
};

export const UNDO_WINDOW_MS = 5000;
export const AUTOSAVE_INTERVAL_MS = 30000;
export const TOAST_DURATION_MS = 3000;
export const TIMELINE_MIN_DURATION_DEFAULT = 20; // minutes
export const ACTIVE_CLIENT_WINDOW_DAYS = 60;

export const STATUS_BADGE_CLASSES = {
  paid: 'bg-[#DCFCE7] text-[#166534] dark:bg-[#14532D] dark:text-[#4ADE80]',
  sent: 'bg-[#DBEAFE] text-[#1E40AF] dark:bg-[#1E3A5F] dark:text-[#60A5FA]',
  overdue: 'bg-[#FEE2E2] text-[#991B1B] dark:bg-[#450A0A] dark:text-[#F87171]',
  draft: 'bg-[#F0F2F5] text-[#4A5568] dark:bg-[#1C2636] dark:text-[#8A95A3]',
  scheduled: 'bg-[#DBEAFE] text-[#1E40AF] dark:bg-[#1E3A5F] dark:text-[#60A5FA]',
  completed: 'bg-[#DCFCE7] text-[#166534] dark:bg-[#14532D] dark:text-[#4ADE80]',
  cancelled: 'bg-[#F0F2F5] text-[#4A5568] dark:bg-[#1C2636] dark:text-[#8A95A3]',
  'no-show': 'bg-[#FEE2E2] text-[#991B1B] dark:bg-[#450A0A] dark:text-[#F87171]',
};

export const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: 'LayoutDashboard' },
  { to: '/schedule', label: 'Schedule', icon: 'CalendarDays' },
  { to: '/invoices', label: 'Invoices', icon: 'FileText' },
  { to: '/clients', label: 'Clients', icon: 'Users' },
  { to: '/services', label: 'Services', icon: 'Tag' },
  { to: '/templates', label: 'Templates', icon: 'Repeat' },
  { to: '/analytics', label: 'Analytics', icon: 'BarChart3' },
  { to: '/settings', label: 'Settings', icon: 'Settings' },
];

export const BACKUP_VERSION = '1.0';
