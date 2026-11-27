export type BillingTier = 'essential' | 'growth' | 'premium';

export interface SubscriptionTier {
	price: number;
	services: string[];
}

export type Subscriptions = Partial<Record<BillingTier, SubscriptionTier>>;

export interface PaymentInfo {
	method: string;
	details: string;
	terms: string;
	fromEmail?: string;
}

export interface MonthlyBillingConfig {
	tier: BillingTier;
	priceOverride?: number;
	price?: number; // Support direct "price" key in json
	billingStartMonth?: string;
	billingEndMonth?: string;
	email: string;
	companyName: string;
	address: string;
	// `notes` keyed by billing cycle (YYYY-MM) for historical notes per month
	notes?: Record<string, string | string[]>;
	additionalInvoiceItems?: Record<string, AdditionalInvoiceItem | AdditionalInvoiceItem[]>;
}

export interface AdditionalInvoiceItem {
	amount: number;
	description: string;
}

export interface AdHocInvoiceConfig {
	invoiceNumber: string;
	invoiceDate: string;
	dueDate: string;
	items: InvoiceItem[];
	note?: string | string[];
}

export interface SiteConfig {
	name: string;
	url: string;
	blogRss?: string;
	monthlyBilling?: MonthlyBillingConfig;
	adHocBilling?: AdHocInvoiceConfig[];
	[key: string]: any;
}

export interface SitesJsonData {
	subscriptions: Subscriptions;
	paymentInfo: PaymentInfo;
	sites: SiteConfig[];
	enhancements?: Record<string, string[]>;
}

export interface BlogPostBilling {
	title: string;
	url: string;
	date: string;
	views: number;
	socialLinks: string[];
}

export interface SocialReferrerBilling {
	source: string;
	clicks: number;
}

export interface FormCompletion {
	submitAt: string;
	formName: string;
	email: string;
}

export interface InvoiceItem {
	description: string;
	amount: number;
}

export interface BillingSummary {
	billableSiteCount: number;
	selectedSiteCount: number;
	allSitesRecurringTotal: number;
	selectedSitesRecurringTotal: number;
	allSitesAdditionalTotal: number;
	selectedSitesAdditionalTotal: number;
	allSitesTotal: number;
	selectedSitesTotal: number;
}

export interface InvoiceData {
	invoiceNumber: string;
	invoiceDate: string;
	dueDate: string;
	billingMonth: string; // YYYY-MM
	companyName: string;
	address: string;
	email: string;
	siteName: string;
	siteUrl: string;
	ga4PropertyId?: string;
	healthCheckId?: string;
	gscSiteUrl?: string;
	showSiteHealth?: boolean;
	showBillingCycle?: boolean;
	tier: BillingTier | 'ad hoc';
	items: InvoiceItem[];
	totalOwed: number;
	paymentInfo: PaymentInfo;
	posts: BlogPostBilling[];
	socialReferrers: SocialReferrerBilling[];
	formCompletions?: FormCompletion[];
	enhancements?: string[];
	note?: string | string[]; // Optional custom note field passed down from site config
}

export interface GeneratedInvoiceResult {
	siteName: string;
	pdfPath: string; // File URL path for viewing/download
	email: string;
	success: boolean;
	message?: string;
	invoiceData?: InvoiceData;
}
