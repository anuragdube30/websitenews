import React from 'react';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';
import { ADContactBadge } from './ADContactBadge';
import type { ArticleSummary } from '@/types';

interface PublicLayoutProps {
  children: React.ReactNode;
  breakingNews?: ArticleSummary[];
}

export function PublicLayout({ children, breakingNews = [] }: PublicLayoutProps) {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7F8] dark:bg-[#0B0B0B] text-neutral-900 dark:text-white">
      <SiteHeader breakingNews={breakingNews} />
      <main className="flex-1 w-full">{children}</main>
      <SiteFooter />
      <ADContactBadge />
    </div>
  );
}
