import { TopicCategory } from '../types/blog';

export interface SectionColorTokens {
  text: string;
  underline: string;
  softBg: string;
  border: string;
  dot: string;
}

const SECTION_THEMES: Record<TopicCategory, SectionColorTokens> = {
  'AI Systems': {
    text: 'text-[#0052FF] dark:text-[#3B82F6]',
    underline: 'bg-[#0052FF] dark:bg-[#3B82F6]',
    softBg: 'bg-[#F4F4F6] dark:bg-[#0D1B33]',
    border: 'border-black/[0.12] dark:border-white/[0.14]',
    dot: 'bg-[#0052FF] dark:bg-[#3B82F6]',
  },
  Engineering: {
    text: 'text-[#4338CA] dark:text-[#818CF8]',
    underline: 'bg-[#4338CA] dark:bg-[#818CF8]',
    softBg: 'bg-[#F4F4F6] dark:bg-[#0D1B33]',
    border: 'border-black/[0.12] dark:border-white/[0.14]',
    dot: 'bg-[#4338CA] dark:bg-[#818CF8]',
  },
  Linux: {
    text: 'text-[#00875A] dark:text-[#30D158]',
    underline: 'bg-[#00875A] dark:bg-[#30D158]',
    softBg: 'bg-[#F4F4F6] dark:bg-[#0D1B33]',
    border: 'border-black/[0.12] dark:border-white/[0.14]',
    dot: 'bg-[#00875A] dark:bg-[#30D158]',
  },
  Silicon: {
    text: 'text-[#7C3AED] dark:text-[#C084FC]',
    underline: 'bg-[#7C3AED] dark:bg-[#C084FC]',
    softBg: 'bg-[#F4F4F6] dark:bg-[#0D1B33]',
    border: 'border-black/[0.12] dark:border-white/[0.14]',
    dot: 'bg-[#7C3AED] dark:bg-[#C084FC]',
  },
  Security: {
    text: 'text-[#0A0A0C] dark:text-[#E4E4E7]',
    underline: 'bg-[#0A0A0C] dark:bg-[#E4E4E7]',
    softBg: 'bg-[#F4F4F6] dark:bg-[#0D1B33]',
    border: 'border-black/[0.12] dark:border-white/[0.14]',
    dot: 'bg-[#0A0A0C] dark:bg-[#E4E4E7]',
  },
  Workflows: {
    text: 'text-[#0284C7] dark:text-[#38BDF8]',
    underline: 'bg-[#0284C7] dark:bg-[#38BDF8]',
    softBg: 'bg-[#F4F4F6] dark:bg-[#0D1B33]',
    border: 'border-black/[0.12] dark:border-white/[0.14]',
    dot: 'bg-[#0284C7] dark:bg-[#38BDF8]',
  },
};

export function getSectionTheme(section: TopicCategory): SectionColorTokens {
  return SECTION_THEMES[section] || SECTION_THEMES['AI Systems'];
}
