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
    text: 'text-[#1E40AF] dark:text-[#60A5FA]',
    underline: 'bg-[#1E40AF] dark:bg-[#60A5FA]',
    softBg: 'bg-[#F4F5F7] dark:bg-[#111620]',
    border: 'border-[#0F1419]/10 dark:border-[#E6EDF5]/10',
    dot: 'bg-[#1E40AF] dark:bg-[#60A5FA]',
  },
  Engineering: {
    text: 'text-[#0F4C81] dark:text-[#7DD3FC]',
    underline: 'bg-[#0F4C81] dark:bg-[#7DD3FC]',
    softBg: 'bg-[#F4F5F7] dark:bg-[#111620]',
    border: 'border-[#0F1419]/10 dark:border-[#E6EDF5]/10',
    dot: 'bg-[#0F4C81] dark:bg-[#7DD3FC]',
  },
  Linux: {
    text: 'text-[#0F766E] dark:text-[#5EEAD4]',
    underline: 'bg-[#0F766E] dark:bg-[#5EEAD4]',
    softBg: 'bg-[#F4F5F7] dark:bg-[#111620]',
    border: 'border-[#0F1419]/10 dark:border-[#E6EDF5]/10',
    dot: 'bg-[#0F766E] dark:bg-[#5EEAD4]',
  },
  Silicon: {
    text: 'text-[#4338CA] dark:text-[#A5B4FC]',
    underline: 'bg-[#4338CA] dark:bg-[#A5B4FC]',
    softBg: 'bg-[#F4F5F7] dark:bg-[#111620]',
    border: 'border-[#0F1419]/10 dark:border-[#E6EDF5]/10',
    dot: 'bg-[#4338CA] dark:bg-[#A5B4FC]',
  },
  Security: {
    text: 'text-[#334155] dark:text-[#CBD5E1]',
    underline: 'bg-[#334155] dark:bg-[#CBD5E1]',
    softBg: 'bg-[#F4F5F7] dark:bg-[#111620]',
    border: 'border-[#0F1419]/10 dark:border-[#E6EDF5]/10',
    dot: 'bg-[#334155] dark:bg-[#CBD5E1]',
  },
  Workflows: {
    text: 'text-[#1D4ED8] dark:text-[#93C5FD]',
    underline: 'bg-[#1D4ED8] dark:bg-[#93C5FD]',
    softBg: 'bg-[#F4F5F7] dark:bg-[#111620]',
    border: 'border-[#0F1419]/10 dark:border-[#E6EDF5]/10',
    dot: 'bg-[#1D4ED8] dark:bg-[#93C5FD]',
  },
};

export function getSectionTheme(section: TopicCategory): SectionColorTokens {
  return SECTION_THEMES[section] || SECTION_THEMES['AI Systems'];
}
