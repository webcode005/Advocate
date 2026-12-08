import { MatterCategory, PracticeAreaItem, TestimonialItem } from '../types/legal';

export const ADVOCATE_ASSET_PATH =
  '/assets/aistudio/Screenshot_20261207-201906.Instagram_c34de266.png';

export const ADVOCATE_LOGO_PATH = '/assets/advocate-logo.png';

export const ADVOCATE_PROFILE = {
  displayName: 'Adv. Shivaam Sharma',
  fullName: 'Shivaam Sharma',
  designation: 'Advocate · Delhi High Court & NCR Trial Courts',
  hindiMotto: 'वकीलों के सम्मान को कभी झुकने नही दूंगा।',
  mottoTranslation: 'Dedicated to upholding the dignity of the Bar and principled courtroom advocacy.',
  instagramHandle: '@legaltiger_shivam1',
  instagramUrl: 'https://www.instagram.com/legaltiger_shivam1?jplx=MWR1bmhzNWVka2s5aw==',
  facebookName: 'Adv Shivam Sharma',
  facebookUrl: 'https://www.facebook.com/search/top/?q=Adv%20Shivam%20Sharma',
  chamberLocation: 'Chamber Complex, Tis Hazari & Delhi High Court Enclave, New Delhi',
  officeHours: 'Monday – Saturday, 09:00 AM – 08:00 PM IST',
  emergencyHours: 'Urgent Bail & Stay Filings by Prior Appointment',
  contactEmail: 'chambers@advshivaamsharma.in',
};

export const COURT_JURISDICTIONS: string[] = [
  'High Court of Delhi',
  'Tis Hazari Courts Complex',
  'Patiala House Courts',
  'Saket District Courts',
  'Rohini District Courts',
  'Dwarka District Courts',
  'Karkardooma Courts',
  'Supreme Court of India / Tribunals',
  'NCR District Courts (Noida / Gurugram / Faridabad)',
];

export const CHAMBER_TIME_SLOTS: {
  label: string;
  hour24: number;
  minute: number;
  period: 'Morning Prep' | 'Midday' | 'Evening Chamber';
}[] = [
  { label: '09:00 AM', hour24: 9, minute: 0, period: 'Morning Prep' },
  { label: '01:30 PM', hour24: 13, minute: 30, period: 'Midday' },
  { label: '04:30 PM', hour24: 16, minute: 30, period: 'Evening Chamber' },
  { label: '05:30 PM', hour24: 17, minute: 30, period: 'Evening Chamber' },
  { label: '06:30 PM', hour24: 18, minute: 30, period: 'Evening Chamber' },
  { label: '07:30 PM', hour24: 19, minute: 30, period: 'Evening Chamber' },
];

export const PRACTICE_AREAS: PracticeAreaItem[] = [
  {
    id: 'criminal-defense',
    index: '01.',
    category: MatterCategory.CRIMINAL,
    group: 'Litigation',
    title: 'Criminal Defense, Bail & Quashing Petitions',
    summary:
      'Strategic defense from pre-arrest anticipatory bail through full sessions trial, cross-examination, and High Court quashing petitions under BNSS and BNS.',
    keyProceedings: [
      'Anticipatory & Regular Bail Applications',
      'FIR Quashing & Criminal Revisions',
      'Trial Defense & Witness Cross-Examination',
      'Economic Offences & White-Collar Defense',
    ],
    forums: 'High Court of Delhi · Sessions & Magisterial Courts',
    featured: true,
  },
  {
    id: 'civil-property',
    index: '02.',
    category: MatterCategory.CIVIL_PROPERTY,
    group: 'Litigation',
    title: 'Civil Litigation, Title & Property Disputes',
    summary:
      'Decisive representation in immovable property disputes, partition suits, permanent injunctions, landlord-tenant eviction proceedings, and commercial recovery.',
    keyProceedings: [
      'Partition & Declaration of Title Suits',
      'Urgent Ad-Interim Injunctions (Order 39)',
      'Specific Performance of Agreements',
      'Summary Recovery Suits (Order 37)',
    ],
    forums: 'Original Side, Delhi High Court · Civil Judges',
  },
  {
    id: 'constitutional-writs',
    index: '03.',
    category: MatterCategory.CONSTITUTIONAL,
    group: 'Litigation',
    title: 'Constitutional Writs & Appellate Advocacy',
    summary:
      'Challenging arbitrary administrative orders, unlawful detention, and municipal or regulatory actions through Article 226 writ jurisdiction and statutory appeals.',
    keyProceedings: [
      'Article 226 & 227 Writ Petitions',
      'Regular First & Second Appeals',
      'Regulatory & Licensing Stay Applications',
      'Public Authority Compliance Matters',
    ],
    forums: 'High Court of Delhi · Appellate Tribunals',
  },
  {
    id: 'matrimonial-family',
    index: '04.',
    category: MatterCategory.MATRIMONIAL,
    group: 'Advisory',
    title: 'Matrimonial, Custody & Family Settlements',
    summary:
      'Discreet, structured counsel for contested and mutual-consent divorce proceedings, maintenance defense, domestic violence proceedings, and mediated family settlements.',
    keyProceedings: [
      'Contested & Mutual-Consent Divorce',
      'Child Custody & Visitation Petitions',
      'Maintenance & Alimony Defense',
      'Mediated Settlement Agreements',
    ],
    forums: 'Principal Family Courts · Delhi High Court',
  },
  {
    id: 'corporate-commercial',
    index: '05.',
    category: MatterCategory.CORPORATE,
    group: 'Advisory',
    title: 'Commercial Contracts, NI Act & Arbitration',
    summary:
      'Preventive contract drafting, Section 138 cheque dishonour litigation, MSME recovery claims, and domestic arbitration for founders and mid-market enterprises.',
    keyProceedings: [
      'Section 138 NI Act Prosecution & Defense',
      'Commercial Contract Drafting & Notices',
      'Domestic Arbitration & Section 9 Relief',
      'MSME Facilitation & Debt Recovery',
    ],
    forums: 'Commercial Courts · Arbitral Tribunals',
    featured: true,
  },
];

export const CHAMBER_WORKFLOW = [
  {
    step: '01.',
    title: 'Conflict-of-Interest Screening',
    detail:
      'Every prospective intake is screened against opposing party records before privileged facts are reviewed.',
  },
  {
    step: '02.',
    title: 'Encrypted Brief Examination',
    detail:
      'Chronology, statutory timelines, and supporting document fingerprints are audited prior to the first conference.',
  },
  {
    step: '03.',
    title: 'Structured Case Strategy',
    detail:
      'Clients receive a plain-language roadmap covering relief sought, court forum, documentation, and fee scope.',
  },
  {
    step: '04.',
    title: 'Disciplined Court Representation',
    detail:
      'Timely drafting, verified filings, and proactive hearing updates after every date before the Bench.',
  },
];

export const CLIENT_PERSPECTIVES: TestimonialItem[] = [
  {
    id: 't-1',
    quote:
      'Our family faced an urgent commercial injunction threat over an ancestral Rohini property with only 72 hours before listing. Adv. Shivaam Sharma organized the complete title chronology overnight, argued the stay application decisively, and secured status-quo protection on the first hearing.',
    author: 'Rajeshwar Malhotra',
    role: 'Managing Partner',
    organization: 'Malhotra Precision Components, New Delhi',
    matterType: 'Civil Property Injunction',
    outcome: 'Interim stay granted on Day 1 hearing',
  },
  {
    id: 't-2',
    quote:
      'After a disputed supplier invoice escalated into parallel Section 138 notices across two NCR districts, the chamber audited every ledger entry, drafted a watertight reply, and resolved the entire dispute through structured settlement within six weeks without disrupting operations.',
    author: 'Neha Kulkarni',
    role: 'Director of Operations',
    organization: 'Vanguard Logistics & Warehousing Pvt. Ltd.',
    matterType: 'Commercial & NI Act Defense',
    outcome: 'Full withdrawal via mediated settlement in 6 weeks',
  },
];
