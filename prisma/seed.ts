import crypto from 'node:crypto';
import dotenv from 'dotenv';
import { prisma } from '../server/lib/prisma.js';

dotenv.config();

async function main() {
  console.log('Seeding TELLY SHINE ENTERTAINMENT database...');

  // 1. Site Settings (verified brand metadata only)
  const settingsData = [
    { key: 'site_name', value: 'TELLY SHINE ENTERTAINMENT', group: 'general' },
    { key: 'tagline', value: 'Your Daily Dose of Entertainment.', group: 'general' },
    { key: 'youtube_url', value: 'https://www.youtube.com/@TellyShineofficial456', group: 'social' },
    {
      key: 'instagram_url',
      value: 'https://www.instagram.com/reel/DgEwYTao2bY/?jplx=MWljNm5hZ3E4Y3B3Nw==',
      group: 'social',
    },
    { key: 'facebook_url', value: 'https://www.facebook.com/share/1DzvVUqAEb/', group: 'social' },
    { key: 'whatsapp_number', value: '+91 83690 20464', group: 'social' },
    {
      key: 'default_seo_title',
      value: 'TELLY SHINE ENTERTAINMENT | Your Daily Dose of Entertainment.',
      group: 'seo',
    },
    {
      key: 'default_meta_description',
      value:
        'TELLY SHINE ENTERTAINMENT — Indian Television Serials, Upcoming Episodes, Exclusive BTS, Celebrity Interviews, Bollywood & Entertainment News.',
      group: 'seo',
    },
    { key: 'breaking_banner_enabled', value: 'true', group: 'general' },
  ];

  for (const s of settingsData) {
    await prisma.siteSetting.upsert({
      where: { key: s.key },
      create: s,
      update: { value: s.value, group: s.group },
    });
  }

  // 2. Categories matching the editorial navigation structure
  const primaryCategories = [
    {
      name: 'TV Serials',
      slug: 'tv-serials',
      description: 'Latest Indian television serial news, TRP reports, cast changes, and prime-time drama.',
      sortOrder: 1,
      children: [
        { name: 'Star Plus Shows', slug: 'star-plus-shows', sortOrder: 1 },
        { name: 'Colors TV Shows', slug: 'colors-tv-shows', sortOrder: 2 },
        { name: 'Sony & Zee TV', slug: 'sony-zee-tv', sortOrder: 3 },
      ],
    },
    {
      name: 'Upcoming Episodes',
      slug: 'upcoming-episodes',
      description: 'Confirmed upcoming episode tracks, promo breakdowns, and new story arcs.',
      sortOrder: 2,
      children: [],
    },
    {
      name: 'Bollywood',
      slug: 'bollywood',
      description: 'Film announcements, box office highlights, premieres, and Hindi cinema coverage.',
      sortOrder: 3,
      children: [
        { name: 'Film Announcements', slug: 'film-announcements', sortOrder: 1 },
        { name: 'Events & Premieres', slug: 'events-premieres', sortOrder: 2 },
      ],
    },
    {
      name: 'Celebrity News',
      slug: 'celebrity-news',
      description: 'Star lifestyle, social media buzz, red-carpet appearances, and TV celeb updates.',
      sortOrder: 4,
      children: [],
    },
    {
      name: 'Interviews',
      slug: 'interviews',
      description: 'Candid conversations with television leads, directors, and Bollywood stars.',
      sortOrder: 5,
      children: [],
    },
    {
      name: 'Behind The Scenes',
      slug: 'bts',
      description: 'Exclusive on-set shooting photographs, off-camera masti, and studio location visits.',
      sortOrder: 6,
      children: [
        { name: 'Set Visits', slug: 'set-visits', sortOrder: 1 },
        { name: 'Off-Screen Masti', slug: 'off-screen-masti', sortOrder: 2 },
      ],
    },
    {
      name: 'Exclusive Videos',
      slug: 'exclusive-videos',
      description: 'Video segments, promo reactions, and exclusive YouTube features from Telly Shine.',
      sortOrder: 7,
      children: [],
    },
    {
      name: 'Trending',
      slug: 'trending',
      description: 'Most-read entertainment stories, viral fan moments, and top trending topics.',
      sortOrder: 8,
      children: [],
    },
  ];

  const categoryMap = new Map<string, string>();

  for (const cat of primaryCategories) {
    const parent = await prisma.category.upsert({
      where: { slug: cat.slug },
      create: {
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        sortOrder: cat.sortOrder,
        showInNav: true,
      },
      update: {
        name: cat.name,
        description: cat.description,
        sortOrder: cat.sortOrder,
      },
    });
    categoryMap.set(cat.slug, parent.id);

    for (const child of cat.children) {
      const childCat = await prisma.category.upsert({
        where: { slug: child.slug },
        create: {
          name: child.name,
          slug: child.slug,
          parentId: parent.id,
          sortOrder: child.sortOrder,
          showInNav: true,
        },
        update: {
          name: child.name,
          parentId: parent.id,
          sortOrder: child.sortOrder,
        },
      });
      categoryMap.set(child.slug, childCat.id);
    }
  }

  // 3. Non-login editorial byline user (locked with random hash and isActive: false; real admin is created via setup:admin)
  let author = await prisma.user.findFirst({ where: { role: 'ADMIN', isActive: true } });
  if (!author) {
    author = await prisma.user.upsert({
      where: { email: 'desk@tellyshine.internal' },
      create: {
        name: 'Telly Shine Editorial Desk',
        email: 'desk@tellyshine.internal',
        // Locked byline record — cannot sign in
        passwordHash: `LOCKED:${crypto.randomBytes(32).toString('hex')}`,
        role: 'EDITOR',
        isActive: false,
        bio: 'Official Entertainment Newsroom at TELLY SHINE ENTERTAINMENT.',
      },
      update: {},
    });
  }

  // 4. Tags
  const tagNames = [
    'Yeh Rishta Kya Kehlata Hai',
    'Anupamaa',
    'TRP Report',
    'On-Set BTS',
    'Bollywood',
    'Upcoming Twist',
    'Celebrity Interview',
    'Reality Show',
    'Star Cast',
  ];
  const tagMap = new Map<string, string>();
  for (const name of tagNames) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const t = await prisma.tag.upsert({
      where: { slug },
      create: { name, slug },
      update: {},
    });
    tagMap.set(name, t.id);
  }

  // 5. Initial Editorial Articles (only inserted if slug does not already exist)
  const now = Date.now();
  const initialArticles = [
    {
      title: 'Yeh Rishta Kya Kehlata Hai: Abhira and Armaan Face an Unexpected Crossroads After Family Revelation',
      slug: 'yrkkh-abhira-armaan-unexpected-crossroads-family-revelation',
      subtitle: 'High-voltage drama unfolds inside the Poddar house as hidden truths come to light.',
      excerpt:
        'A shocking revelation changes the dynamics between Abhira and Armaan in the upcoming track of Yeh Rishta Kya Kehlata Hai, leaving fans eager for the next episode.',
      categorySlug: 'tv-serials',
      featuredImageUrl: '/images/editorial-tv-serial.svg',
      featuredImageAlt: 'Indian television family drama emotional confrontation scene',
      featuredImageCaption: 'Dramatic prime-time sequence preview from the upcoming television week.',
      isFeatured: true,
      isTrending: true,
      isBreaking: true,
      viewsCount: 18420,
      tags: ['Yeh Rishta Kya Kehlata Hai', 'Upcoming Twist'],
      hoursAgo: 2,
      contentHtml: `<p>Prime-time television viewers are in for an emotional rollercoaster this week as <strong>Yeh Rishta Kya Kehlata Hai</strong> prepares to unveil one of its biggest turning points of the season.</p>
<h2>What Sparks the New Rift?</h2>
<p>Following days of quiet tension inside the Poddar mansion, a crucial piece of evidence resurfaces during a family celebration. While Armaan tries to shield Abhira from harsh accusations, unspoken misunderstandings create new distance between the couple.</p>
<blockquote>"The upcoming episodes test not just love, but loyalty and trust within the entire household."</blockquote>
<h3>Key Highlights Coming Next</h3>
<ul>
<li>Abhira makes a bold decision regarding her career and independence.</li>
<li>Armaan uncovers who leaked confidential family documents.</li>
<li>A surprise guest entry shifts the balance of power in the house.</li>
</ul>
<p>Stay tuned to <strong>TELLY SHINE ENTERTAINMENT</strong> for latest TV serial news, promo breakdowns, and exclusive on-set insights.</p>`,
    },
    {
      title: 'Behind The Scenes: Inside the Festive Maha-Episode Shoot with Full Cast Masti and Set Decor',
      slug: 'bts-festive-maha-episode-shoot-cast-masti-set-decor',
      subtitle: 'Exclusive on-set coverage capturing candid laughter, rehearsal rituals, and golden lighting setups.',
      excerpt:
        'Go behind the camera with the production crew and lead actors during a marathon festive maha-episode shoot packed with music, rehearsals, and candid moments.',
      categorySlug: 'bts',
      featuredImageUrl: '/images/editorial-bts.svg',
      featuredImageAlt: 'Behind the scenes film crew and actors on television serial set',
      featuredImageCaption: 'On-set production team preparing lighting rigs for the maha-episode dance sequence.',
      isFeatured: true,
      isTrending: true,
      isBreaking: false,
      viewsCount: 12950,
      tags: ['On-Set BTS', 'Star Cast'],
      hoursAgo: 5,
      contentHtml: `<p>While viewers witness intense dramatic confrontations on screen, the atmosphere between takes on set tells a completely different story of camaraderie and non-stop energy.</p>
<h2>Morning Call Time to Midnight Pack-Up</h2>
<p>Our on-set correspondents observed the lighting and camera crew transforming the main courtyard set with marigold garlands, warm tungsten practicals, and steady-cam tracks for a continuous three-minute celebration shot.</p>
<ul>
<li>Lead co-stars shared homemade snacks between lighting resets.</li>
<li>Choreographers ran three quick step-throughs before the final single-take master shot.</li>
<li>Costume stylists coordinated jewel-toned ethnic ensembles to match the golden set palette.</li>
</ul>
<p>Watch our video coverage on the official <strong>TELLY SHINE ENTERTAINMENT</strong> YouTube channel for full BTS clips.</p>`,
    },
    {
      title: 'Bollywood Weekend Roundup: Major Film Announcements, Red Carpet Glam & Upcoming Teasers',
      slug: 'bollywood-weekend-roundup-film-announcements-red-carpet',
      subtitle: 'Everything making headlines in Hindi cinema and celebrity fashion this week.',
      excerpt:
        'From big-banner production announcements to show-stopping red-carpet appearances, catch every verified Bollywood update in one editorial digest.',
      categorySlug: 'bollywood',
      featuredImageUrl: '/images/editorial-bollywood.svg',
      featuredImageAlt: 'Bollywood red carpet premiere spotlight backdrop',
      featuredImageCaption: 'Glitz, spotlights, and major theatrical slate announcements.',
      isFeatured: true,
      isTrending: true,
      isBreaking: false,
      viewsCount: 14100,
      tags: ['Bollywood'],
      hoursAgo: 10,
      contentHtml: `<p>Mumbai’s entertainment calendar lit up this week with back-to-back trailer launches, music previews, and stylish red-carpet galas.</p>
<h2>Theatrical Slate & Music Launches</h2>
<p>Leading production houses confirmed release windows for two multi-starrer action dramas and a nostalgic romantic comedy scheduled for the upcoming festive quarter.</p>
<p>Meanwhile, independent filmmakers drew praise at special screenings for grounded storytelling and fresh ensemble casting.</p>`,
    },
    {
      title: 'Exclusive Interview: Television Leads Talk About Fan Love, Daily Shoot Schedules & Dream Roles',
      slug: 'exclusive-interview-television-leads-fan-love-shoot-schedules',
      subtitle: 'A candid sit-down on handling 12-hour shifts, social media love, and staying grounded.',
      excerpt:
        'In a heart-to-heart conversation with Telly Shine Entertainment, popular television actors open up about memorable fan edits and challenging emotional scenes.',
      categorySlug: 'interviews',
      featuredImageUrl: '/images/editorial-interview.svg',
      featuredImageAlt: 'Exclusive studio celebrity interview backdrop',
      featuredImageCaption: 'Telly Shine Exclusive — Studio Spotlight Interview.',
      isFeatured: false,
      isTrending: false,
      isBreaking: false,
      viewsCount: 8420,
      tags: ['Celebrity Interview', 'Star Cast'],
      hoursAgo: 20,
      contentHtml: `<p>Stepping away from packed shoot schedules for a relaxed studio chat, the cast reflected on what makes television audiences connect so deeply with daily characters.</p>
<blockquote>"Even after a twelve-hour shift, reading thoughtful fan messages gives our entire unit renewed energy."</blockquote>
<p>Watch more celebrity interactions and exclusive clips on our YouTube channel.</p>`,
    },
    {
      title: 'Celebrity News: TV & Film Stars Shine in Classic Black-and-Gold Couture at Mumbai Awards Gala',
      slug: 'celebrity-news-stars-shine-black-gold-couture-mumbai-awards',
      subtitle: 'Best-dressed celebrity moments and candid backstage interactions from the star-studded night.',
      excerpt:
        'Gold embroidery, structured velvet silhouettes, and timeless elegance dominated the red carpet as television and film icons gathered under one roof.',
      categorySlug: 'celebrity-news',
      featuredImageUrl: '/images/editorial-bollywood.svg',
      featuredImageAlt: 'Celebrity black and gold red carpet fashion',
      featuredImageCaption: 'Best red-carpet looks from the annual entertainment awards evening.',
      isFeatured: false,
      isTrending: false,
      isBreaking: false,
      viewsCount: 9150,
      tags: ['Bollywood', 'Star Cast'],
      hoursAgo: 26,
      contentHtml: `<p>Black-and-gold couture emerged as the undisputed theme of the evening as television favourites and film stars walked the carpet with effortless grace.</p>
<p>Stylists leaned into classic Indian handloom accents paired with sharp modern tailoring, earning applause from fashion watchers across social platforms.</p>`,
    },
    {
      title: 'Upcoming Episodes Preview: Major Leap & Fresh Character Entries Coming Next Week',
      slug: 'upcoming-episodes-preview-major-leap-fresh-character-entries',
      subtitle: 'What to expect as prime-time storylines fast-forward into an all-new dramatic phase.',
      excerpt:
        'Makers are introducing fresh faces and new locations next week as several popular dramas gear up for high-stakes narrative turns.',
      categorySlug: 'upcoming-episodes',
      featuredImageUrl: '/images/editorial-written-update.svg',
      featuredImageAlt: 'Upcoming television episodes preview',
      featuredImageCaption: 'Next Week Preview — New Entries & Storyline Shifts.',
      isFeatured: false,
      isTrending: false,
      isBreaking: false,
      viewsCount: 7310,
      tags: ['Upcoming Twist'],
      hoursAgo: 32,
      contentHtml: `<p>Creative teams across leading Hindi television channels are refreshing story arcs with crisp pacing and compelling antagonists.</p>
<p>Bookmark our Upcoming Episodes hub for verified episode previews updated every evening.</p>`,
    },
  ];

  for (const item of initialArticles) {
    const categoryId = categoryMap.get(item.categorySlug);
    if (!categoryId) continue;

    const existing = await prisma.article.findFirst({
      where: { categoryId, slug: item.slug },
    });
    if (existing) continue;

    const publishedAt = new Date(now - item.hoursAgo * 60 * 60 * 1000);
    const created = await prisma.article.create({
      data: {
        title: item.title,
        slug: item.slug,
        subtitle: item.subtitle,
        excerpt: item.excerpt,
        contentHtml: item.contentHtml,
        featuredImageUrl: item.featuredImageUrl,
        featuredImageAlt: item.featuredImageAlt,
        featuredImageCaption: item.featuredImageCaption,
        status: 'PUBLISHED',
        isFeatured: item.isFeatured,
        isTrending: item.isTrending,
        isBreaking: item.isBreaking,
        viewsCount: item.viewsCount,
        readingTimeMinutes: 3,
        seoTitle: item.title,
        metaDescription: item.excerpt,
        publishedAt,
        categoryId,
        authorId: author.id,
      },
    });

    for (const tagName of item.tags) {
      const tagId = tagMap.get(tagName);
      if (tagId) {
        await prisma.articleTag.create({
          data: { articleId: created.id, tagId },
        });
      }
    }
  }

  // 6. Ensure any legacy Spoilers / Written Updates categories and articles are archived (non-destructive)
  const discontinuedCategories = await prisma.category.findMany({
    where: {
      OR: [
        {
          slug: {
            in: [
              'spoilers',
              'spoiler',
              'written-updates',
              'written-update',
              'today-episode-highlights',
              'weekly-recaps',
            ],
          },
        },
        {
          parent: {
            slug: { in: ['spoilers', 'written-updates'] },
          },
        },
      ],
    },
    select: { id: true },
  });

  if (discontinuedCategories.length > 0) {
    const discontinuedIds = discontinuedCategories.map((c) => c.id);
    await prisma.category.updateMany({
      where: { id: { in: discontinuedIds } },
      data: { showInNav: false },
    });
    await prisma.article.updateMany({
      where: { categoryId: { in: discontinuedIds } },
      data: {
        status: 'ARCHIVED',
        isFeatured: false,
        isTrending: false,
        isBreaking: false,
        scheduledFor: null,
      },
    });
  }

  console.log('Seed completed successfully.');
}

main()
  .catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
