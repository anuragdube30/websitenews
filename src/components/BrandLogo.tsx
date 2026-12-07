import { Link } from 'react-router-dom';
import { BRAND } from '@/lib/constants';

interface BrandLogoProps {
  compact?: boolean;
  showTagline?: boolean;
  className?: string;
}

export function BrandLogo({ compact = false, showTagline = false, className = '' }: BrandLogoProps) {
  return (
    <Link
      to="/"
      className={`inline-flex items-center gap-3 group focus:outline-none ${className}`}
      aria-label={BRAND.name}
    >
      {/* Keep original TS monogram crisp & legible in both light and dark modes */}
      <div className="relative flex-shrink-0 rounded-xl bg-[#0B0B0B] border border-[#D4A017]/55 px-1.5 py-1 shadow-sm transition-transform duration-200 group-hover:scale-[1.03]">
        <img
          src="/images/ts-logo.svg"
          alt="TS Monogram"
          className={`${compact ? 'h-7 w-10' : 'h-10 w-14 sm:h-11 sm:w-16'} object-contain`}
        />
      </div>

      <div className="flex flex-col leading-none">
        <span
          className="font-monogram font-extrabold tracking-wider text-base sm:text-xl bg-gradient-to-r from-[#B8860B] via-[#D4A017] to-[#E8C66A] dark:from-[#D4A017] dark:via-[#E8C66A] dark:to-[#D4A017] bg-clip-text text-transparent"
          style={{ WebkitBackgroundClip: 'text' }}
        >
          TELLY SHINE
        </span>
        <span className="font-sans font-extrabold tracking-[0.24em] text-[10px] sm:text-xs text-[#202020] dark:text-[#F3F4F6] mt-1">
          ENTERTAINMENT
        </span>
        {showTagline && (
          <span className="font-editorial italic text-xs sm:text-sm text-neutral-600 dark:text-[#B8B8B8] mt-1.5">
            {BRAND.tagline}
          </span>
        )}
      </div>
    </Link>
  );
}
