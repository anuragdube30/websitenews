import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  AlertCircle,
  Youtube,
  Instagram,
  Facebook,
  ShieldCheck,
} from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { BRAND } from '@/lib/constants';
import { PublicLayout } from '@/components/PublicLayout';
import { SEOHead } from '@/components/SEOHead';

function StaticShell({
  title,
  description,
  canonicalPath,
  children,
  afterContent,
}: {
  title: string;
  description: string;
  canonicalPath: string;
  children: React.ReactNode;
  afterContent?: React.ReactNode;
}) {
  return (
    <PublicLayout>
      <SEOHead title={title} description={description} canonicalPath={canonicalPath} />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="rounded-2xl bg-white dark:bg-[#151515] border border-neutral-200 dark:border-[#FFB52E]/30 p-6 sm:p-10 shadow-sm">
          <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-neutral-900 dark:text-white mb-2">
            {title}
          </h1>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#D98200] dark:text-[#FFB52E] mb-6">
            {BRAND.name} &bull; {BRAND.tagline}
          </p>
          <div className="space-y-4 text-sm sm:text-base leading-relaxed text-neutral-700 dark:text-neutral-300">
            {children}
          </div>
        </div>
        {afterContent}
      </div>
    </PublicLayout>
  );
}

export function AboutUsPage() {
  return (
    <StaticShell
      title="About Us"
      description="Learn about TELLY SHINE ENTERTAINMENT — Indian television and entertainment news publication."
      canonicalPath="/about-us"
    >
      <p>
        <strong>{BRAND.name}</strong> is a dedicated Indian television and entertainment digital
        publication delivering timely news, upcoming episode previews, exclusive behind-the-scenes
        (BTS) set coverage, celebrity interviews, and Bollywood stories.
      </p>
      <p>
        Our mission is simple: <em>{BRAND.tagline}</em> — bringing fans closer to the shows,
        actors, and creative teams they love through responsible, engaging, and reader-friendly
        editorial coverage.
      </p>
      <h2 className="text-xl font-bold text-neutral-900 dark:text-white pt-3">
        What We Cover
      </h2>
      <ul className="list-disc pl-6 space-y-1.5">
        <li>Indian TV Serial news, cast updates, and TRP insights</li>
        <li>Upcoming Episode previews &amp; promo breakdowns</li>
        <li>Exclusive Behind The Scenes (BTS) &amp; set visit features</li>
        <li>Bollywood announcements, celebrity interviews, and event highlights</li>
        <li>Original entertainment video features on our official YouTube channel</li>
      </ul>
      <h2 className="text-xl font-bold text-neutral-900 dark:text-white pt-3">
        Official Channels
      </h2>
      <div className="flex flex-wrap gap-3 pt-1">
        <a
          href={BRAND.youtubeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FF0000]/15 text-[#FF0000] font-semibold text-xs"
        >
          <Youtube className="w-4 h-4" /> Official YouTube
        </a>
        <a
          href={BRAND.instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#E1306C]/15 text-[#E1306C] font-semibold text-xs"
        >
          <Instagram className="w-4 h-4" /> Instagram
        </a>
        <a
          href={BRAND.facebookUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1877F2]/15 text-[#1877F2] font-semibold text-xs"
        >
          <Facebook className="w-4 h-4" /> Facebook
        </a>
      </div>
    </StaticShell>
  );
}

export function ContactUsPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [feedback, setFeedback] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('submitting');
    setFeedback('');
    try {
      const res = await apiFetch<{ message: string }>('/api/public/contact', {
        method: 'POST',
        body: JSON.stringify({ name, email, subject, message, website }),
      });
      setStatus('success');
      setFeedback(res.message);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setStatus('error');
      setFeedback(err instanceof ApiError ? err.message : 'Unable to submit message.');
    }
  };

  const founderSection = (
    <section
      aria-labelledby="founder-profile-heading"
      className="rounded-2xl bg-white dark:bg-[#151515] border border-neutral-200 dark:border-[#D4A017]/35 p-6 sm:p-10 shadow-sm text-center"
    >
      <div className="mx-auto w-36 h-36 sm:w-44 sm:h-44 rounded-full p-1 bg-gradient-to-br from-[#D4A017] via-[#E8C66A] to-[#B8860B] shadow-md transition-transform duration-300 hover:scale-[1.03]">
        <div className="w-full h-full rounded-full overflow-hidden bg-neutral-100 dark:bg-[#0B0B0B]">
          <img
            src="/images/founder-sachin-dubey.jpg"
            alt="Sachin Dubey — Founder & Creator of TELLY SHINE ENTERTAINMENT"
            className="w-full h-full object-cover object-[50%_18%]"
          />
        </div>
      </div>

      <h2
        id="founder-profile-heading"
        className="mt-6 font-editorial text-2xl sm:text-3xl font-bold text-neutral-900 dark:text-white"
      >
        Sachin Dubey
      </h2>
      <p className="mt-1.5 text-xs sm:text-sm font-bold uppercase tracking-[0.18em] text-[#B8860B] dark:text-[#E8C66A]">
        Founder &amp; Creator
      </p>

      <div
        aria-hidden="true"
        className="w-16 h-0.5 mx-auto my-5 rounded-full bg-gradient-to-r from-[#D4A017] to-[#E8C66A]"
      />

      <div className="max-w-2xl mx-auto space-y-4 text-sm sm:text-base leading-relaxed text-neutral-700 dark:text-neutral-300">
        <p>
          Sachin Dubey is the visionary Founder &amp; Creator of TELLY SHINE ENTERTAINMENT, a digital
          entertainment platform dedicated to bringing audiences closer to the exciting world of
          Indian television, Bollywood and celebrity entertainment.
        </p>
        <p>
          Driven by a passion for entertainment and digital storytelling, Sachin aims to create a
          platform where viewers can discover the latest television updates, exclusive
          behind-the-scenes moments, celebrity stories and engaging entertainment content.
        </p>
        <p>
          Through TELLY SHINE ENTERTAINMENT, his vision is to connect entertainment enthusiasts
          with interesting stories, fresh updates and memorable moments from the entertainment
          industry.
        </p>
        <p>
          His commitment to creativity, engaging content and digital innovation continues to shape
          the vision of TELLY SHINE ENTERTAINMENT.
        </p>
        <p className="pt-2 font-bold text-neutral-900 dark:text-[#E8C66A]">
          TELLY SHINE ENTERTAINMENT &ndash; Your Daily Dose of Entertainment.
        </p>
      </div>
    </section>
  );

  return (
    <StaticShell
      title="Contact Us"
      description="Contact the TELLY SHINE ENTERTAINMENT editorial desk."
      canonicalPath="/contact-us"
      afterContent={founderSection}
    >
      <p>
        Have a news tip, press release, correction request, or collaboration inquiry? Reach out to{' '}
        <strong>{BRAND.name}</strong> using the form below or via our official channels.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 my-4">
        <a
          href={BRAND.youtubeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="p-4 rounded-xl bg-neutral-100 dark:bg-[#1C1C1C] border border-neutral-200 dark:border-white/10 hover:border-[#D4A017]"
        >
          <Youtube className="w-5 h-5 text-[#FF0000] mb-2" />
          <p className="text-xs font-bold uppercase text-neutral-500">YouTube</p>
          <p className="text-sm font-bold mt-1">@TellyShineofficial456</p>
        </a>
        <a
          href={BRAND.instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="p-4 rounded-xl bg-neutral-100 dark:bg-[#1C1C1C] border border-neutral-200 dark:border-white/10 hover:border-[#D4A017]"
        >
          <Instagram className="w-5 h-5 text-[#E1306C] mb-2" />
          <p className="text-xs font-bold uppercase text-neutral-500">Instagram</p>
          <p className="text-sm font-bold mt-1">Official Instagram Reel</p>
        </a>
        <a
          href={BRAND.facebookUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="p-4 rounded-xl bg-neutral-100 dark:bg-[#1C1C1C] border border-neutral-200 dark:border-white/10 hover:border-[#D4A017]"
        >
          <Facebook className="w-5 h-5 text-[#1877F2] mb-2" />
          <p className="text-xs font-bold uppercase text-neutral-500">Facebook</p>
          <p className="text-sm font-bold mt-1">Official Facebook Page</p>
        </a>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 pt-2">
        {/* Spam honeypot (hidden from human visitors) */}
        <div className="hidden" aria-hidden="true">
          <label htmlFor="contact-website">Website</label>
          <input
            id="contact-website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your Name"
            className="px-4 py-3 rounded-xl bg-neutral-100 dark:bg-[#1C1C1C] border border-neutral-300 dark:border-white/15 text-sm focus:outline-none focus:border-[#FFB52E]"
          />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Your Email"
            className="px-4 py-3 rounded-xl bg-neutral-100 dark:bg-[#1C1C1C] border border-neutral-300 dark:border-white/15 text-sm focus:outline-none focus:border-[#FFB52E]"
          />
        </div>
        <input
          type="text"
          required
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Subject"
          className="w-full px-4 py-3 rounded-xl bg-neutral-100 dark:bg-[#1C1C1C] border border-neutral-300 dark:border-white/15 text-sm focus:outline-none focus:border-[#FFB52E]"
        />
        <textarea
          required
          rows={5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Write your message..."
          className="w-full px-4 py-3 rounded-xl bg-neutral-100 dark:bg-[#1C1C1C] border border-neutral-300 dark:border-white/15 text-sm focus:outline-none focus:border-[#FFB52E]"
        />
        <button
          type="submit"
          disabled={status === 'submitting'}
          className="px-6 py-3 rounded-xl bg-[#FFB52E] text-[#0B0B0B] text-sm font-extrabold hover:bg-[#e59f1f] cursor-pointer disabled:opacity-60"
        >
          {status === 'submitting' ? 'Sending...' : 'Send Message'}
        </button>

        {feedback && (
          <div
            className={`flex items-center gap-2 text-xs font-semibold p-3 rounded-lg ${
              status === 'success'
                ? 'bg-emerald-500/15 text-emerald-500'
                : 'bg-rose-500/15 text-rose-500'
            }`}
          >
            {status === 'success' ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <AlertCircle className="w-4 h-4" />
            )}
            <span>{feedback}</span>
          </div>
        )}
      </form>
    </StaticShell>
  );
}

export function PrivacyPolicyPage() {
  return (
    <StaticShell
      title="Privacy Policy"
      description="Privacy Policy for TELLY SHINE ENTERTAINMENT."
      canonicalPath="/privacy-policy"
    >
      <p>
        {BRAND.name} respects visitor privacy. This Privacy Policy describes what information is
        collected when you browse our website, subscribe to our newsletter, submit a comment, or
        contact our editorial team.
      </p>
      <h2 className="text-lg font-bold text-neutral-900 dark:text-white pt-2">
        Information We Collect
      </h2>
      <ul className="list-disc pl-6 space-y-1">
        <li>Email addresses voluntarily submitted through the Newsletter form.</li>
        <li>Name, email, and message details submitted via Comments or Contact Us forms.</li>
        <li>Theme preference stored locally in your browser (`localStorage`).</li>
      </ul>
      <h2 className="text-lg font-bold text-neutral-900 dark:text-white pt-2">
        How We Use Information
      </h2>
      <p>
        Submitted contact and newsletter details are used solely to deliver requested entertainment
        updates or respond to editorial inquiries. We never sell subscriber email addresses to third
        parties.
      </p>
    </StaticShell>
  );
}

export function TermsPage() {
  return (
    <StaticShell
      title="Terms and Conditions"
      description="Terms and Conditions for using TELLY SHINE ENTERTAINMENT."
      canonicalPath="/terms-and-conditions"
    >
      <p>
        By accessing and reading {BRAND.name}, you agree to comply with these Terms and Conditions.
      </p>
      <h2 className="text-lg font-bold text-neutral-900 dark:text-white pt-2">
        Content &amp; Intellectual Property
      </h2>
      <p>
        All original editorial articles, written episode recaps, graphics, and site design
        elements published on {BRAND.name} are protected for informational and personal reading use.
        Automated scraping or republication without attribution is prohibited.
      </p>
      <h2 className="text-lg font-bold text-neutral-900 dark:text-white pt-2">
        User Comments
      </h2>
      <p>
        Comments submitted on articles undergo editorial moderation. Defamatory, abusive, or spam
        submissions will be rejected or removed.
      </p>
    </StaticShell>
  );
}

export function DisclaimerPage() {
  return (
    <StaticShell
      title="Disclaimer"
      description="Editorial disclaimer for TELLY SHINE ENTERTAINMENT."
      canonicalPath="/disclaimer"
    >
      <p>
        All entertainment news, upcoming episode previews, interviews, and behind-the-scenes reports
        published on {BRAND.name} are compiled for informational and entertainment purposes.
      </p>
      <p>
        Television schedules, storylines, and broadcast dates are subject to change by respective
        production houses and broadcasters. All third-party show titles and trademarks belong to
        their respective owners.
      </p>
    </StaticShell>
  );
}

export function EditorialPolicyPage() {
  return (
    <StaticShell
      title="Editorial Policy"
      description="Editorial standards and fact-checking principles at TELLY SHINE ENTERTAINMENT."
      canonicalPath="/editorial-policy"
    >
      <div className="flex items-center gap-2 text-[#D98200] dark:text-[#FFB52E] font-semibold">
        <ShieldCheck className="w-5 h-5" />
        <span>Commitment to Accurate Entertainment Journalism</span>
      </div>
      <p>
        Our newsroom distinguishes clearly between confirmed broadcaster announcements, upcoming
        episode previews, and behind-the-scenes entertainment reporting.
      </p>
      <p>
        If any published update requires factual clarification or correction, readers and
        representatives may notify our desk through the{' '}
        <Link to="/contact-us" className="text-[#FFB52E] underline">
          Contact Us
        </Link>{' '}
        page for prompt review.
      </p>
    </StaticShell>
  );
}

export function NotFoundPage() {
  return (
    <PublicLayout>
      <SEOHead title="404 - Page Not Found" noIndex />
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <p className="font-monogram text-6xl font-extrabold text-[#FFB52E] mb-3">404</p>
        <h1 className="font-editorial text-2xl sm:text-3xl font-bold mb-3">Page Not Found</h1>
        <p className="text-sm text-neutral-600 dark:text-[#B8B8B8] mb-6">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link
          to="/"
          className="inline-block px-6 py-3 rounded-lg bg-[#FFB52E] text-[#0B0B0B] text-sm font-bold"
        >
          Back to Homepage
        </Link>
      </div>
    </PublicLayout>
  );
}
