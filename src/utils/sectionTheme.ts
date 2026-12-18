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
    text: 'text-[#0052FF] dark:text-[#38BDF8]',
    underline: 'bg-[#0052FF] dark:bg-[#38BDF8]',
    softBg: 'bg-[#EFF6FF] dark:bg-[#0D1B33]',
    border: 'border-[#0052FF]/20 dark:border-[#38BDF8]/25',
    dot: 'bg-[#0052FF] dark:bg-[#38BDF8]',
  },
  Engineering: {
    text: 'text-[#6D28D9] dark:text-[#A78BFA]',
    underline: 'bg-[#6D28D9] dark:bg-[#A78BFA]',
    softBg: 'bg-[#F5F3FF] dark:bg-[#1A1438]',
    border: 'border-[#6D28D9]/20 dark:border-[#A78BFA]/25',
    dot: 'bg-[#6D28D9] dark:bg-[#A78BFA]',
  },
  Linux: {
    text: 'text-[#047857] dark:text-[#34D399]',
    underline: 'bg-[#047857] dark:bg-[#34D399]',
    softBg: 'bg-[#ECFDF5] dark:bg-[#08241C]',
    border: 'border-[#047857]/20 dark:border-[#34D399]/25',
    dot: 'bg-[#047857] dark:bg-[#34D399]',
  },
  Silicon: {
    text: 'text-[#B45309] dark:text-[#FBBF24]',
    underline: 'bg-[#D97706] dark:bg-[#FBBF24]',
    softBg: 'bg-[#FFFBEB] dark:bg-[#271C07]',
    border: 'border-[#D97706]/25 dark:border-[#FBBF24]/25',
    dot: 'bg-[#D97706] dark:bg-[#FBBF24]',
  },
  Security: {
    text: 'text-[#BE123C] dark:text-[#FB7185]',
    underline: 'bg-[#E11D48] dark:bg-[#FB7185]',
    softBg: 'bg-[#FFF1F2] dark:bg-[#2C0E18]',
    border: 'border-[#E11D48]/20 dark:border-[#FB7185]/25',
    dot: 'bg-[#E11D48] dark:bg-[#FB7185]',
  },
  Workflows: {
    text: 'text-[#0F766E] dark:text-[#2DD4BF]',
    underline: 'bg-[#0D9488] dark:bg-[#2DD4BF]',
    softBg: 'bg-[#F0FDFA] dark:bg-[#072624]',
    border: 'border-[#0D9488]/20 dark:border-[#2DD4BF]/25',
    dot: 'bg-[#0D9488] dark:bg-[#2DD4BF]',
  },
};

export function getSectionTheme(section: TopicCategory): SectionColorTokens {
  return SECTION_THEMES[section] || SECTION_THEMES['AI Systems'];
}
