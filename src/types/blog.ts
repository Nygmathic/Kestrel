export type TopicCategory =
  | 'AI Systems'
  | 'Engineering'
  | 'Linux'
  | 'Silicon'
  | 'Security'
  | 'Workflows';

export type NavSection = 'AI Systems' | 'Engineering' | 'Linux' | 'Silicon' | 'Security';

export type RouteView =
  | { type: 'home' }
  | { type: 'section'; section: NavSection }
  | { type: 'article'; slug: string }
  | { type: 'bookmarks' }
  | { type: 'series' }
  | { type: 'archive' }
  | { type: 'lab-gear' }
  | { type: 'about' }
  | { type: 'privacy' }
  | { type: 'terms' }
  | { type: 'compose'; editSlug?: string };

export interface HardwareSpec {
  label: string;
  value: string;
}

export interface BenchmarkRow {
  label: string;
  value: number;
  note?: string;
}

export interface LabGearItem {
  id: string;
  name: string;
  category: TopicCategory;
  role: 'Production' | 'Bench Reference' | 'Field Kit';
  platform: string;
  specs: string;
  notes: string;
  reviewSlug?: string;
}

export interface MarginNote {
  id: string;
  marker: string;
  title: string;
  body: string;
}

export interface Footnote {
  id: string;
  number: number;
  text: string;
  href?: string;
}

export interface PostFrontmatter {
  title: string;
  slug: string;
  date: string; // ISO YYYY-MM-DD
  lastmod?: string;
  section: TopicCategory;
  desk?: string;
  kind?: string;
  tags: string[];
  summary: string;
  series?: string;
  seriesOrder?: number;
  draft?: boolean;
  featured?: 'lead' | 'secondary';
  coverImage?: string;
  coverCaption?: string;
  coverAlt?: string;
  specs?: HardwareSpec[];
}

export interface Post extends PostFrontmatter {
  id: string;
  body: string;
  pullQuote?: string;
  marginNotes?: MarginNote[];
  footnotes?: Footnote[];
  isUserCreated?: boolean;
}

export interface TocItem {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface SeriesCollection {
  id: string;
  title: string;
  kicker: string;
  description: string;
  posts: Post[];
}
