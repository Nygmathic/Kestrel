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
    text: 'text-[#D91E4E] dark:text-[#DF748E]',
    underline: 'bg-[#D91E4E] dark:bg-[#DF748E]',
    softBg: 'bg-[#D91E4E]/[0.06] dark:bg-[#DF748E]/[0.08]',
    border: 'border-[#D91E4E]/20 dark:border-[#DF748E]/25',
    dot: 'bg-[#D91E4E] dark:bg-[#DF748E]',
  },
  Engineering: {
    text: 'text-[#4F46E5] dark:text-[#8E98E6]',
    underline: 'bg-[#4F46E5] dark:bg-[#8E98E6]',
    softBg: 'bg-[#4F46E5]/[0.06] dark:bg-[#8E98E6]/[0.08]',
    border: 'border-[#4F46E5]/20 dark:border-[#8E98E6]/25',
    dot: 'bg-[#4F46E5] dark:bg-[#8E98E6]',
  },
  Linux: {
    text: 'text-[#0D8A5F] dark:text-[#55B890]',
    underline: 'bg-[#0D8A5F] dark:bg-[#55B890]',
    softBg: 'bg-[#0D8A5F]/[0.07] dark:bg-[#55B890]/[0.08]',
    border: 'border-[#0D8A5F]/20 dark:border-[#55B890]/25',
    dot: 'bg-[#0D8A5F] dark:bg-[#55B890]',
  },
  Silicon: {
    text: 'text-[#C26A0A] dark:text-[#D9A24B]',
    underline: 'bg-[#C26A0A] dark:bg-[#D9A24B]',
    softBg: 'bg-[#C26A0A]/[0.07] dark:bg-[#D9A24B]/[0.08]',
    border: 'border-[#C26A0A]/20 dark:border-[#D9A24B]/25',
    dot: 'bg-[#C26A0A] dark:bg-[#D9A24B]',
  },
  Security: {
    text: 'text-[#0E7490] dark:text-[#54B4C7]',
    underline: 'bg-[#0E7490] dark:bg-[#54B4C7]',
    softBg: 'bg-[#0E7490]/[0.07] dark:bg-[#54B4C7]/[0.08]',
    border: 'border-[#0E7490]/20 dark:border-[#54B4C7]/25',
    dot: 'bg-[#0E7490] dark:bg-[#54B4C7]',
  },
  Workflows: {
    text: 'text-[#B82973] dark:text-[#D478A8]',
    underline: 'bg-[#B82973] dark:bg-[#D478A8]',
    softBg: 'bg-[#B82973]/[0.06] dark:bg-[#D478A8]/[0.08]',
    border: 'border-[#B82973]/20 dark:border-[#D478A8]/25',
    dot: 'bg-[#B82973] dark:bg-[#D478A8]',
  },
};

export function getSectionTheme(section: TopicCategory): SectionColorTokens {
  return SECTION_THEMES[section] || SECTION_THEMES['AI Systems'];
}
