import { SITE_NAME } from "./constants";

const DEFAULT_SITE_URL = "https://meet-mayank-gangwar.vercel.app";

export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim() || DEFAULT_SITE_URL;
  return raw.replace(/\/+$/, "");
}

export const SITE_URL = getSiteUrl();

export const SEO_DEFAULTS = {
  siteName: SITE_NAME,
  ownerName: "Mayank Gangwar",
  title: "Meet Mayank Gangwar | Book a Personal or Business Meeting",
  description:
    "Connect with Mayank Gangwar for business meetings, startup discussions, collaborations and personal meetings. Request and track your appointment online.",
  ogImagePath: "/og-image.png",
  ogImageAlt: "Meet Mayank Gangwar — Book a Personal or Business Meeting Online",
  locale: "en_US",
  language: "en",
} as const;

export const PORTAL_FAQ_ITEMS = [
  {
    q: "Are appointments confirmed automatically right after submitting?",
    a: "No. Every appointment starts in PENDING status and is manually reviewed by Mayank to verify availability before changing to CONFIRMED, DECLINED, or CANCELLED.",
  },
  {
    q: "What types of meetings can I request on this portal?",
    a: "You can request a Business Meeting, Startup Discussion, Collaboration, Partnership, Networking session, Personal Meeting, or another focused 1-on-1 conversation.",
  },
  {
    q: "Can I submit a request if my schedule is flexible?",
    a: "Yes. Preferred Date and Preferred Time (IST) are optional. If your timing is open, leave either field blank and share your general availability inside the Meeting Agenda.",
  },
  {
    q: "How do I track my appointment status online?",
    a: "Copy your unique Booking ID (format MG-YYYYMMDD-XXXXXX) shown after submission and enter it in the Booking Status Lookup on the home page or at /status.",
  },
  {
    q: "Is the live camera photo mandatory?",
    a: "No, it is completely optional. When live photo capture is enabled by the administrator, you may optionally take a photo with explicit consent. Your booking works normally without a photo.",
  },
  {
    q: "What happens for Online vs Offline meetings?",
    a: "For Online meetings, virtual call details are coordinated after confirmation. For Offline meetings, exact venue and time details are confirmed directly via WhatsApp or email.",
  },
] as const;

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function buildHomeJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": `${SITE_URL}/#person`,
        name: SEO_DEFAULTS.ownerName,
        url: SITE_URL,
        description:
          "Mayank Gangwar accepts 1-on-1 appointment requests for business meetings, startup discussions, collaborations, partnerships, networking, and personal meetings.",
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SEO_DEFAULTS.siteName,
        description: SEO_DEFAULTS.description,
        inLanguage: SEO_DEFAULTS.language,
        publisher: {
          "@id": `${SITE_URL}/#person`,
        },
      },
      {
        "@type": "ImageObject",
        "@id": `${SITE_URL}/#primaryimage`,
        url: `${SITE_URL}${SEO_DEFAULTS.ogImagePath}`,
        contentUrl: `${SITE_URL}${SEO_DEFAULTS.ogImagePath}`,
        width: 1200,
        height: 630,
        caption: SEO_DEFAULTS.ogImageAlt,
      },
      {
        "@type": "WebPage",
        "@id": `${SITE_URL}/#webpage`,
        url: SITE_URL,
        name: SEO_DEFAULTS.title,
        description: SEO_DEFAULTS.description,
        inLanguage: SEO_DEFAULTS.language,
        isPartOf: {
          "@id": `${SITE_URL}/#website`,
        },
        about: {
          "@id": `${SITE_URL}/#person`,
        },
        primaryImageOfPage: {
          "@id": `${SITE_URL}/#primaryimage`,
        },
        breadcrumb: {
          "@id": `${SITE_URL}/#breadcrumb`,
        },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${SITE_URL}/#breadcrumb`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: SITE_URL,
          },
        ],
      },
      {
        "@type": "FAQPage",
        "@id": `${SITE_URL}/#faq`,
        mainEntity: PORTAL_FAQ_ITEMS.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.a,
          },
        })),
      },
    ],
  };
}

export function buildStatusJsonLd() {
  const statusUrl = `${SITE_URL}/status`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${statusUrl}#webpage`,
        url: statusUrl,
        name: "Check Booking Status | Meet Mayank Gangwar",
        description:
          "Track the status of your appointment request with Mayank Gangwar using your unique Booking ID.",
        inLanguage: SEO_DEFAULTS.language,
        isPartOf: {
          "@id": `${SITE_URL}/#website`,
        },
        breadcrumb: {
          "@id": `${statusUrl}#breadcrumb`,
        },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${statusUrl}#breadcrumb`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: SITE_URL,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Check Booking Status",
            item: statusUrl,
          },
        ],
      },
    ],
  };
}
