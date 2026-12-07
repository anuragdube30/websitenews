import { MessageCircle } from 'lucide-react';
import { BRAND } from '@/lib/constants';

export function ADContactBadge() {
  return (
    <div className="fixed bottom-4 right-4 z-40 group flex items-center gap-2">
      {/* Accessible hover/focus tooltip */}
      <span
        role="tooltip"
        className="pointer-events-none opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 group-focus-within:opacity-100 group-focus-within:translate-x-0 transition-all duration-200 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-[#151515] text-white border border-[#D4A017]/50 shadow-lg whitespace-nowrap hidden sm:inline-block"
      >
        Contact Website Developer
      </span>

      <a
        href={BRAND.adWhatsAppUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Contact Website Developer"
        title="Contact Website Developer"
        className="inline-flex items-center gap-1.5 p-1 pr-2.5 rounded-full bg-[#0B0B0B]/95 border border-[#D4A017]/70 shadow-[0_4px_16px_rgba(0,0,0,0.45),0_0_12px_rgba(212,160,23,0.22)] hover:border-[#E8C66A] hover:shadow-[0_6px_20px_rgba(212,160,23,0.38)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E8C66A]"
      >
        <span className="w-8 h-8 rounded-full bg-[#0B0B0B] border border-[#D4A017] text-[#E8C66A] flex items-center justify-center font-monogram font-extrabold text-[11px] tracking-tight shadow-inner">
          A.D
        </span>
        <MessageCircle className="w-4 h-4 text-[#25D366] flex-shrink-0" aria-hidden="true" />
      </a>
    </div>
  );
}
