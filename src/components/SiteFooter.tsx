import { Link } from 'react-router-dom';
import { Youtube, Instagram, Facebook } from 'lucide-react';
import { BRAND } from '@/lib/constants';
import { BrandLogo } from './BrandLogo';

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-12 border-t border-neutral-200 dark:border-[#D4A017]/30 bg-neutral-100 dark:bg-[#080808] text-neutral-800 dark:text-neutral-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand & About */}
          <div className="space-y-3">
            <BrandLogo showTagline />
            <p className="text-xs leading-relaxed text-neutral-600 dark:text-[#B8B8B8]">
              Indian television serial news, upcoming episode previews, exclusive behind-the-scenes
              set visits, celebrity interviews, and Bollywood coverage.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#202020] dark:text-white mb-3">
              Important Links
            </h3>
            <ul className="space-y-2 text-xs text-neutral-600 dark:text-[#B8B8B8]">
              <li>
                <Link to="/" className="hover:text-[#D4A017] dark:hover:text-[#E8C66A]">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/about-us" className="hover:text-[#D4A017] dark:hover:text-[#E8C66A]">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact-us" className="hover:text-[#D4A017] dark:hover:text-[#E8C66A]">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link
                  to="/privacy-policy"
                  className="hover:text-[#D4A017] dark:hover:text-[#E8C66A]"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  to="/terms-and-conditions"
                  className="hover:text-[#D4A017] dark:hover:text-[#E8C66A]"
                >
                  Terms &amp; Conditions
                </Link>
              </li>
            </ul>
          </div>

          {/* Categories */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#202020] dark:text-white mb-3">
              Categories
            </h3>
            <ul className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs text-neutral-600 dark:text-[#B8B8B8]">
              <li>
                <Link to="/tv-serials" className="hover:text-[#D4A017] dark:hover:text-[#E8C66A]">
                  TV Serials
                </Link>
              </li>
              <li>
                <Link
                  to="/upcoming-episodes"
                  className="hover:text-[#D4A017] dark:hover:text-[#E8C66A]"
                >
                  Upcoming Episodes
                </Link>
              </li>
              <li>
                <Link to="/bollywood" className="hover:text-[#D4A017] dark:hover:text-[#E8C66A]">
                  Bollywood
                </Link>
              </li>
              <li>
                <Link
                  to="/celebrity-news"
                  className="hover:text-[#D4A017] dark:hover:text-[#E8C66A]"
                >
                  Celebrity News
                </Link>
              </li>
              <li>
                <Link to="/bts" className="hover:text-[#D4A017] dark:hover:text-[#E8C66A]">
                  BTS
                </Link>
              </li>
              <li>
                <Link to="/trending" className="hover:text-[#D4A017] dark:hover:text-[#E8C66A]">
                  Trending
                </Link>
              </li>
            </ul>
          </div>

          {/* Social & Editorial Standards */}
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#202020] dark:text-white mb-3">
                Follow Us
              </h3>
              <div className="flex items-center gap-3">
                <a
                  href={BRAND.youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                  className="w-9 h-9 rounded-lg bg-[#FF0000] text-white flex items-center justify-center hover:opacity-90 transition-opacity"
                >
                  <Youtube className="w-4 h-4" />
                </a>
                <a
                  href={BRAND.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="w-9 h-9 rounded-lg bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white flex items-center justify-center hover:opacity-90 transition-opacity"
                >
                  <Instagram className="w-4 h-4" />
                </a>
                <a
                  href={BRAND.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="w-9 h-9 rounded-lg bg-[#1877F2] text-white flex items-center justify-center hover:opacity-90 transition-opacity"
                >
                  <Facebook className="w-4 h-4" />
                </a>
              </div>
            </div>

            <div className="pt-3 border-t border-neutral-200 dark:border-white/10 text-xs text-neutral-600 dark:text-[#B8B8B8] space-y-1.5">
              <p className="font-semibold text-[#202020] dark:text-white">
                Editorial &amp; Readers
              </p>
              <div className="flex flex-wrap gap-x-3 gap-y-1">
                <Link to="/interviews" className="hover:text-[#D4A017] dark:hover:text-[#E8C66A]">
                  Interviews
                </Link>
                <Link
                  to="/exclusive-videos"
                  className="hover:text-[#D4A017] dark:hover:text-[#E8C66A]"
                >
                  Videos
                </Link>
                <Link
                  to="/editorial-policy"
                  className="hover:text-[#D4A017] dark:hover:text-[#E8C66A]"
                >
                  Editorial Policy
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Legal Bar */}
      <div className="border-t border-neutral-200 dark:border-white/10 bg-neutral-200/70 dark:bg-[#050505]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-neutral-600 dark:text-[#B8B8B8]">
          <p>&copy; {year} {BRAND.name}. All Rights Reserved.</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/disclaimer" className="hover:text-[#D4A017] dark:hover:text-[#E8C66A]">
              Disclaimer
            </Link>
            <Link
              to="/editorial-policy"
              className="hover:text-[#D4A017] dark:hover:text-[#E8C66A]"
            >
              Editorial Policy
            </Link>
            <Link to="/privacy-policy" className="hover:text-[#D4A017] dark:hover:text-[#E8C66A]">
              Privacy
            </Link>
            <a href="/rss.xml" className="hover:text-[#D4A017] dark:hover:text-[#E8C66A]">
              RSS
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
