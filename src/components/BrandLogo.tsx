interface BrandLogoProps {
  size?: number;
  className?: string;
}

/**
 * Publication emblem derived directly from the site favicon geometry (`T/`).
 */
export function BrandLogoMark({ size = 88, className = '' }: BrandLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="techjournal logo mark"
      className={className}
    >
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="6"
        className="fill-[#0A0A0C] dark:fill-[#0D1C36] stroke-black/15 dark:stroke-white/20"
        strokeWidth="1.5"
      />
      <path d="M16 21H36V25.5H28.5V46H23.5V25.5H16V21Z" fill="#FFFFFF" />
      <path
        d="M44.5 21H48.5L38.5 46H34.5L44.5 21Z"
        className="fill-[#0052FF] dark:fill-[#3B82F6]"
      />
    </svg>
  );
}
