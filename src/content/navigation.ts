/* Header, drawer and footer navigation (copy from the legacy site, unchanged). */

export interface MenuLink {
  label: string;
  description?: string;
  href: string;
  external?: boolean;
}

export interface MenuGroup {
  heading: string;
  links: MenuLink[];
  /** Two-column group spanning two grid columns (Solutions mega menu). */
  wide?: boolean;
}

export interface MenuFeature {
  title: string;
  text: string;
  cta: MenuLink;
}

export interface NavMenu {
  kind: 'menu';
  id: string;
  label: string;
  top: string;
  variant: 'dropdown' | 'mega';
  className?: string;
  links?: MenuLink[];
  groups?: MenuGroup[];
  feature?: MenuFeature;
}

export interface NavLink {
  kind: 'link';
  label: string;
  href: string;
  top: string;
}

export type NavEntry = NavMenu | NavLink;

const CAREERS = 'https://www.sofscript.com/open-positions/';

export const SOLUTIONS: MenuLink[] = [
  { label: 'Hospital operations', description: 'Registration, scheduling, admissions and discharge on one patient record.', href: '/solutions/hospital-operations' },
  { label: 'Clinical documentation and EMR', description: 'Notes, orders and prescriptions captured at the point of care.', href: '/solutions/clinical-documentation' },
  { label: 'Laboratory and diagnostics', description: 'Sample tracking, analyser integration and quality control.', href: '/solutions/laboratory' },
  { label: 'Pharmacy and inventory', description: 'Stock, dispensing and replenishment, validated at every step.', href: '/solutions/pharmacy-inventory' },
  { label: 'Billing and revenue', description: 'Charges captured where care happens; claims and payments in one place.', href: '/solutions/billing-revenue' },
  { label: 'Interoperability and digital health', description: 'ABDM and ABHA, HL7 and FHIR, and certified information security.', href: '/solutions/interoperability' },
];

export const PRODUCTS = {
  hmis: { label: 'CAREWORKS® HMIS', description: 'Hospital management information system', href: '/products/hmis' },
  lis: { label: 'CAREWORKS® LIS', description: 'Laboratory information system', href: '/products/lis' },
  lite: { label: 'CAREWORKS® LITE', description: 'Lightweight HMS for up to 30 beds', href: '/products/lite' },
  totem: { label: 'totEM by CAREWORKS®', description: 'EMR for outpatient, inpatient and nursing', href: '/products/totem' },
  slate: { label: 'Slate by CAREWORKS®', description: 'Tablet-based clinical documentation', href: '/products/slate' },
  mobile: { label: 'CAREWORKS™ Mobile', description: 'Apps for patients, doctors and hospitals', href: '/products/mobile' },
  basket: { label: 'Inventory Basket', description: 'Android app for pharmacy dispensing', href: '/products/inventory-basket' },
} satisfies Record<string, MenuLink>;

/** Order used by the drawer and the footer. */
export const PRODUCT_ORDER: MenuLink[] = [PRODUCTS.hmis, PRODUCTS.lis, PRODUCTS.mobile, PRODUCTS.totem, PRODUCTS.slate, PRODUCTS.basket, PRODUCTS.lite];

export const MAIN_NAV: NavEntry[] = [
  {
    kind: 'menu',
    id: 'm-about',
    label: 'About us',
    top: 'about',
    variant: 'dropdown',
    links: [
      { label: 'Company overview', description: 'Our story since 1996', href: '/about' },
      { label: 'Certifications', description: 'ISO and ABDM', href: '/about' },
      { label: 'Clients', description: 'Hospitals in India and Kuwait', href: '/about' },
      { label: 'Careers', description: 'Open positions on sofscript.com', href: CAREERS, external: true },
    ],
  },
  {
    kind: 'menu',
    id: 'm-solutions',
    label: 'Solutions',
    top: 'solutions',
    variant: 'mega',
    className: 'menu--sol',
    groups: [{ heading: 'Solutions by workflow', links: SOLUTIONS, wide: true }],
    feature: {
      title: 'Not sure where to start?',
      text: 'Tell us your bed count and specialties; we will map the right modules.',
      cta: { label: 'Talk to an expert', href: '/contact' },
    },
  },
  {
    kind: 'menu',
    id: 'm-products',
    label: 'Products',
    top: 'products',
    variant: 'mega',
    groups: [
      { heading: 'Core systems', links: [PRODUCTS.hmis, PRODUCTS.lis, PRODUCTS.lite] },
      { heading: 'Clinical documentation', links: [PRODUCTS.totem, PRODUCTS.slate] },
      { heading: 'Mobile and operations', links: [PRODUCTS.mobile, PRODUCTS.basket] },
    ],
    feature: {
      title: 'The CAREWORKS® suite',
      text: 'Seven products that share one patient record.',
      cta: { label: 'All products', href: '/products' },
    },
  },
  { kind: 'link', label: 'Industries', href: '/industries', top: 'industries' },
  { kind: 'link', label: 'Resources', href: '/resources', top: 'resources' },
  { kind: 'link', label: 'Contact us', href: '/contact', top: 'contact' },
];

export const CONTACT = {
  phone: '+91 22 4019 2626',
  phoneHref: 'tel:+912240192626',
  info: 'info@sofscript.com',
  inquiry: 'inquiry@sofscript.com',
};
