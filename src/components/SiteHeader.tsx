import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Flame,
  Home,
  Menu,
  Moon,
  Search,
  Sun,
  X,
  Youtube,
  Instagram,
  Facebook,
} from 'lucide-react';
import { BRAND, MAIN_NAV_ITEMS } from '@/lib/constants';
import { apiFetch } from '@/lib/api';
import { useTheme } from '@/context/ThemeContext';
import { BrandLogo } from './BrandLogo';
import type { ArticleSummary } from '@/types';

interface SiteHeaderProps {
  breakingNews?: ArticleSummary[];
}

interface SearchSuggestions {
  articles: Array<{
    id: string;
    title: string;
    slug: string;
    category: { name: string; slug: string };
  }>;
  categories: Array<{ id: string; name: string; slug: string }>;
  tags: Array<{ id: string; name: string; slug: string }>;
}

export function SiteHeader({ breakingNews = [] }: SiteHeaderProps) {
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openMobileDropdown, setOpenMobileDropdown] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<SearchSuggestions | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 60);
    }
  }, [searchOpen]);

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSuggestions(null);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await apiFetch<SearchSuggestions>(
          `/api/public/search/suggestions?q=${encodeURIComponent(q)}`,
        );
        setSuggestions(res);
      } catch {
        setSuggestions(null);
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setSearchOpen(false);
    setSuggestions(null);
    navigate(`/search?q=${encodeURIComponent(q)}`);
  };

  return (
    <header className="w-full border-b border-neutral-200 dark:border-[#FFB52E]/25 bg-white dark:bg-[#0B0B0B]">
      {/* A. Top Breaking News Bar */}
      <div className="bg-neutral-100 dark:bg-[#080808] border-b border-neutral-200 dark:border-white/10">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-10 flex items-center justify-between gap-3">
          {/* Breaking Label + Ticker */}
          <div className="flex items-center gap-2.5 min-w-0 flex-1 overflow-hidden">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-bold uppercase tracking-wider bg-[#F23559] text-white flex-shrink-0">
              <Flame className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden xs:inline">Latest Updates</span>
              <span className="xs:hidden">Breaking</span>
            </span>

            <div className="relative overflow-hidden flex-1 min-w-0">
              {breakingNews.length > 0 ? (
                <div className="animate-ticker whitespace-nowrap text-xs font-medium text-neutral-800 dark:text-neutral-200">
                  {[...breakingNews, ...breakingNews].map((item, idx) => (
                    <span key={`${item.id}-${idx}`} className="inline-flex items-center">
                      <Link
                        to={`/${item.category.slug}/${item.slug}`}
                        className="hover:text-[#D98200] dark:hover:text-[#FFB52E] transition-colors px-3"
                      >
                        {item.title}
                      </Link>
                      <span className="text-[#FFB52E]/60" aria-hidden="true">
                        |
                      </span>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-neutral-600 dark:text-[#B8B8B8] truncate">
                  {BRAND.name} — {BRAND.tagline}
                </p>
              )}
            </div>
          </div>

          {/* Right Socials + Theme Toggle */}
          <div className="flex items-center gap-2.5 flex-shrink-0">
            <div className="hidden sm:flex items-center gap-1.5">
              <a
                href={BRAND.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Official YouTube Channel"
                className="p-1.5 rounded-md text-neutral-600 dark:text-neutral-300 hover:text-[#FF0000] transition-colors"
              >
                <Youtube className="w-4 h-4" />
              </a>
              <a
                href={BRAND.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Official Instagram"
                className="p-1.5 rounded-md text-neutral-600 dark:text-neutral-300 hover:text-[#E1306C] transition-colors"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a
                href={BRAND.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Official Facebook"
                className="p-1.5 rounded-md text-neutral-600 dark:text-neutral-300 hover:text-[#1877F2] transition-colors"
              >
                <Facebook className="w-4 h-4" />
              </a>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full bg-neutral-200 dark:bg-[#1C1C1C] border border-neutral-300 dark:border-[#FFB52E]/40 text-xs font-semibold text-neutral-800 dark:text-white cursor-pointer hover:border-[#FFB52E] transition-colors"
            >
              <Sun
                className={`w-3.5 h-3.5 ${
                  theme === 'light' ? 'text-[#D98200]' : 'text-neutral-400'
                }`}
              />
              <span className="w-6 h-3.5 rounded-full bg-neutral-400/40 dark:bg-[#FFB52E]/25 relative flex items-center px-0.5">
                <span
                  className={`w-2.5 h-2.5 rounded-full bg-[#FFB52E] transition-transform duration-200 ${
                    theme === 'dark' ? 'translate-x-2.5' : 'translate-x-0'
                  }`}
                />
              </span>
              <Moon
                className={`w-3.5 h-3.5 ${
                  theme === 'dark' ? 'text-[#FFB52E]' : 'text-neutral-500'
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* B. Main Brand Header */}
      <div className="bg-white dark:bg-[#0B0B0B]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-3 sm:py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <BrandLogo />
            <div className="hidden md:block h-10 w-px bg-neutral-300 dark:bg-white/15" />
            <p className="hidden md:block font-editorial italic text-base text-neutral-700 dark:text-[#E5E5E5] whitespace-nowrap">
              {BRAND.tagline}
            </p>
          </div>

          {/* Mobile Menu & Search Triggers */}
          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Search articles"
              className="p-2.5 rounded-lg bg-neutral-100 dark:bg-[#151515] border border-neutral-200 dark:border-white/15 text-neutral-800 dark:text-white"
            >
              <Search className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="p-2.5 rounded-lg bg-[#FFB52E] text-[#0B0B0B] font-bold"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
        <p className="md:hidden px-4 pb-2.5 font-editorial italic text-xs text-neutral-600 dark:text-[#B8B8B8]">
          {BRAND.tagline}
        </p>
      </div>

      {/* C. Main Navigation Bar (Desktop) */}
      <nav
        aria-label="Primary Navigation"
        className="hidden lg:block bg-neutral-900 dark:bg-[#151515] border-t border-neutral-800 dark:border-white/10"
      >
        <div className="max-w-7xl mx-auto px-4 flex items-center justify-between gap-2">
          <ul className="flex items-center flex-wrap gap-0.5 py-1.5">
            {MAIN_NAV_ITEMS.map((item) => {
              const hasDropdown = Boolean(item.dropdown && item.dropdown.length > 0);
              return (
                <li key={item.label} className="relative group">
                  <NavLink
                    to={item.to}
                    end={item.to === '/'}
                    className={({ isActive }) =>
                      `inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                        isActive
                          ? 'bg-[#FFB52E] text-[#0B0B0B]'
                          : 'text-neutral-200 hover:text-[#FFB52E] hover:bg-white/5'
                      }`
                    }
                  >
                    {item.label === 'Home' && <Home className="w-3.5 h-3.5" aria-hidden="true" />}
                    <span>{item.label}</span>
                    {hasDropdown && (
                      <ChevronDown className="w-3 h-3 opacity-75" aria-hidden="true" />
                    )}
                  </NavLink>

                  {hasDropdown && item.dropdown && (
                    <div className="invisible opacity-0 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100 transition-all duration-150 absolute left-0 top-full pt-1 z-50 min-w-[210px]">
                      <div className="rounded-xl bg-[#151515] border border-[#FFB52E]/35 shadow-2xl py-1.5">
                        {item.dropdown.map((sub) =>
                          sub.to.startsWith('http') ? (
                            <a
                              key={sub.label}
                              href={sub.to}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block px-4 py-2 text-xs font-medium text-neutral-200 hover:bg-[#FFB52E] hover:text-[#0B0B0B] transition-colors"
                            >
                              {sub.label}
                            </a>
                          ) : (
                            <Link
                              key={sub.label}
                              to={sub.to}
                              className="block px-4 py-2 text-xs font-medium text-neutral-200 hover:bg-[#FFB52E] hover:text-[#0B0B0B] transition-colors"
                            >
                              {sub.label}
                            </Link>
                          ),
                        )}
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="Toggle search bar"
            className="p-2 rounded-lg text-neutral-200 hover:text-[#FFB52E] hover:bg-white/5 transition-colors cursor-pointer"
          >
            {searchOpen ? <X className="w-4 h-4" /> : <Search className="w-4 h-4" />}
          </button>
        </div>
      </nav>

      {/* Expandable Search Bar with Live Autocomplete */}
      {searchOpen && (
        <div className="border-t border-neutral-200 dark:border-[#FFB52E]/30 bg-neutral-50 dark:bg-[#151515]">
          <div className="max-w-3xl mx-auto px-4 py-3 relative">
            <form onSubmit={handleSearchSubmit} className="flex gap-2">
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search TV serials, upcoming episodes, actors, Bollywood, tags..."
                className="flex-1 px-4 py-2.5 rounded-lg text-sm bg-white dark:bg-[#0B0B0B] border border-neutral-300 dark:border-white/15 text-neutral-900 dark:text-white focus:outline-none focus:border-[#FFB52E]"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg text-sm font-bold bg-[#FFB52E] text-[#0B0B0B] hover:bg-[#e59f1f] transition-colors cursor-pointer"
              >
                Search
              </button>
            </form>

            {suggestions &&
              (suggestions.articles.length > 0 ||
                suggestions.categories.length > 0 ||
                suggestions.tags.length > 0) && (
                <div className="mt-2 rounded-xl bg-white dark:bg-[#1C1C1C] border border-neutral-200 dark:border-[#FFB52E]/30 shadow-xl p-3 space-y-3">
                  {suggestions.articles.length > 0 && (
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#D98200] dark:text-[#FFB52E] mb-1.5">
                        Articles
                      </p>
                      <ul className="space-y-1">
                        {suggestions.articles.map((art) => (
                          <li key={art.id}>
                            <Link
                              to={`/${art.category.slug}/${art.slug}`}
                              onClick={() => setSearchOpen(false)}
                              className="block px-2.5 py-1.5 rounded-lg text-sm text-neutral-800 dark:text-neutral-100 hover:bg-[#FFB52E]/15"
                            >
                              <span className="font-semibold">{art.title}</span>
                              <span className="ml-2 text-xs text-neutral-500">
                                ({art.category.name})
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {suggestions.categories.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1 border-t border-neutral-200 dark:border-white/10">
                      {suggestions.categories.map((cat) => (
                        <Link
                          key={cat.id}
                          to={`/${cat.slug}`}
                          onClick={() => setSearchOpen(false)}
                          className="px-2.5 py-1 rounded-full text-xs font-semibold bg-[#FFB52E]/15 text-[#D98200] dark:text-[#FFB52E]"
                        >
                          {cat.name}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}
          </div>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-80 max-w-[86vw] h-full bg-white dark:bg-[#151515] border-r border-neutral-200 dark:border-[#FFB52E]/30 overflow-y-auto p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-neutral-200 dark:border-white/10">
                <BrandLogo compact />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-2 rounded-lg text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/10"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <ul className="mt-4 space-y-1">
                {MAIN_NAV_ITEMS.map((item) => {
                  const hasDropdown = Boolean(item.dropdown && item.dropdown.length > 0);
                  const isOpen = openMobileDropdown === item.label;
                  return (
                    <li key={item.label} className="border-b border-neutral-100 dark:border-white/5 pb-1">
                      <div className="flex items-center justify-between">
                        <Link
                          to={item.to}
                          onClick={() => setMobileMenuOpen(false)}
                          className="flex-1 py-2.5 px-2 text-sm font-semibold text-neutral-900 dark:text-white hover:text-[#FFB52E]"
                        >
                          {item.label}
                        </Link>
                        {hasDropdown && (
                          <button
                            type="button"
                            onClick={() =>
                              setOpenMobileDropdown(isOpen ? null : item.label)
                            }
                            aria-label={`Toggle ${item.label} submenu`}
                            className="p-2 text-neutral-500 dark:text-neutral-300"
                          >
                            <ChevronDown
                              className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                            />
                          </button>
                        )}
                      </div>
                      {hasDropdown && isOpen && item.dropdown && (
                        <ul className="pl-4 pb-2 space-y-1">
                          {item.dropdown.map((sub) => (
                            <li key={sub.label}>
                              {sub.to.startsWith('http') ? (
                                <a
                                  href={sub.to}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="block py-1.5 text-xs text-neutral-600 dark:text-[#B8B8B8] hover:text-[#FFB52E]"
                                >
                                  {sub.label}
                                </a>
                              ) : (
                                <Link
                                  to={sub.to}
                                  onClick={() => setMobileMenuOpen(false)}
                                  className="block py-1.5 text-xs text-neutral-600 dark:text-[#B8B8B8] hover:text-[#FFB52E]"
                                >
                                  {sub.label}
                                </Link>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="pt-5 mt-5 border-t border-neutral-200 dark:border-white/10">
              <p className="text-xs font-semibold text-neutral-500 dark:text-[#B8B8B8] mb-3">
                Follow Us
              </p>
              <div className="flex items-center gap-3">
                <a
                  href={BRAND.youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2.5 rounded-lg bg-[#FF0000]/15 text-[#FF0000]"
                  aria-label="YouTube"
                >
                  <Youtube className="w-5 h-5" />
                </a>
                <a
                  href={BRAND.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2.5 rounded-lg bg-[#E1306C]/15 text-[#E1306C]"
                  aria-label="Instagram"
                >
                  <Instagram className="w-5 h-5" />
                </a>
                <a
                  href={BRAND.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2.5 rounded-lg bg-[#1877F2]/15 text-[#1877F2]"
                  aria-label="Facebook"
                >
                  <Facebook className="w-5 h-5" />
                </a>
              </div>
            </div>
          </aside>
        </div>
      )}
    </header>
  );
}
