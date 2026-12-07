import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthProvider } from '@/context/AuthContext';
import { HomePage } from '@/pages/public/HomePage';
import { CategoryPage } from '@/pages/public/CategoryPage';
import { ArticleDetailPage } from '@/pages/public/ArticleDetailPage';
import { SearchPage } from '@/pages/public/SearchPage';
import {
  AboutUsPage,
  ContactUsPage,
  DisclaimerPage,
  EditorialPolicyPage,
  NotFoundPage,
  PrivacyPolicyPage,
  TermsPage,
} from '@/pages/public/StaticPages';

// Lazy-load admin routes so public readers do not download TipTap or Admin CMS bundles
const AdminLoginPage = lazy(() =>
  import('@/pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage })),
);
const AdminDashboardPage = lazy(() =>
  import('@/pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })),
);
const AdminArticlesPage = lazy(() =>
  import('@/pages/admin/AdminArticlesPage').then((m) => ({ default: m.AdminArticlesPage })),
);
const AdminCategoriesPage = lazy(() =>
  import('@/pages/admin/AdminCategoriesTagsPage').then((m) => ({ default: m.AdminCategoriesPage })),
);
const AdminTagsPage = lazy(() =>
  import('@/pages/admin/AdminCategoriesTagsPage').then((m) => ({ default: m.AdminTagsPage })),
);
const AdminMediaPage = lazy(() =>
  import('@/pages/admin/AdminMediaPage').then((m) => ({ default: m.AdminMediaPage })),
);
const AdminVideosPage = lazy(() =>
  import('@/pages/admin/AdminVideosPage').then((m) => ({ default: m.AdminVideosPage })),
);
const AdminCommentsPage = lazy(() =>
  import('@/pages/admin/AdminCommentsNewsletterPage').then((m) => ({
    default: m.AdminCommentsPage,
  })),
);
const AdminNewsletterPage = lazy(() =>
  import('@/pages/admin/AdminCommentsNewsletterPage').then((m) => ({
    default: m.AdminNewsletterPage,
  })),
);
const AdminUsersPage = lazy(() =>
  import('@/pages/admin/AdminUsersSettingsPage').then((m) => ({ default: m.AdminUsersPage })),
);
const AdminSettingsPage = lazy(() =>
  import('@/pages/admin/AdminUsersSettingsPage').then((m) => ({ default: m.AdminSettingsPage })),
);

function AdminFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0B0B0B] text-white">
      <div className="text-sm font-semibold text-[#FFB52E]">Loading editorial workspace...</div>
    </div>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Suspense fallback={<AdminFallback />}>
            <Routes>
              {/* Public Core & Static Pages */}
              <Route path="/" element={<HomePage />} />
              <Route path="/search" element={<SearchPage />} />
              <Route path="/about-us" element={<AboutUsPage />} />
              <Route path="/contact-us" element={<ContactUsPage />} />
              <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
              <Route path="/terms-and-conditions" element={<TermsPage />} />
              <Route path="/disclaimer" element={<DisclaimerPage />} />
              <Route path="/editorial-policy" element={<EditorialPolicyPage />} />

              {/* Admin Panel Routes */}
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/admin/articles" element={<AdminArticlesPage />} />
              <Route path="/admin/categories" element={<AdminCategoriesPage />} />
              <Route path="/admin/tags" element={<AdminTagsPage />} />
              <Route path="/admin/media" element={<AdminMediaPage />} />
              <Route path="/admin/videos" element={<AdminVideosPage />} />
              <Route path="/admin/comments" element={<AdminCommentsPage />} />
              <Route path="/admin/newsletter" element={<AdminNewsletterPage />} />
              <Route path="/admin/users" element={<AdminUsersPage />} />
              <Route path="/admin/settings" element={<AdminSettingsPage />} />

              {/* Discontinued Category & Topic Routes (404/410) */}
              <Route path="/spoilers" element={<NotFoundPage />} />
              <Route path="/spoilers/*" element={<NotFoundPage />} />
              <Route path="/spoiler" element={<NotFoundPage />} />
              <Route path="/spoiler/*" element={<NotFoundPage />} />
              <Route path="/written-updates" element={<NotFoundPage />} />
              <Route path="/written-updates/*" element={<NotFoundPage />} />
              <Route path="/written-update" element={<NotFoundPage />} />
              <Route path="/written-update/*" element={<NotFoundPage />} />
              <Route path="/today-episode-highlights" element={<NotFoundPage />} />
              <Route path="/today-episode-highlights/*" element={<NotFoundPage />} />
              <Route path="/weekly-recaps" element={<NotFoundPage />} />
              <Route path="/weekly-recaps/*" element={<NotFoundPage />} />
              <Route path="/tag/spoilers" element={<NotFoundPage />} />
              <Route path="/tag/spoiler" element={<NotFoundPage />} />
              <Route path="/tag/written-updates" element={<NotFoundPage />} />
              <Route path="/tag/written-update" element={<NotFoundPage />} />

              {/* Tag, Category & SEO Article Routes */}
              <Route path="/tag/:tagSlug" element={<CategoryPage tagMode />} />
              <Route path="/:categorySlug" element={<CategoryPage />} />
              <Route path="/:categorySlug/:articleSlug" element={<ArticleDetailPage />} />

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
