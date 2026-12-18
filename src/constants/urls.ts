// Centralized URLs for external navigation & environment constants
export const PROD_REDIRECT_URL = "https://web.flockngo.com";
export const UAT_REDIRECT_URL = "https://uat.flockngo.com";
export const DEV_REDIRECT_URL = "https://dev.flockngo.com";

// The one public address of this site. events.flockngo.com redirects (301) here,
// so canonical links, Open Graph, JSON-LD and the sitemap must all use it.
export const SITE_URL = "https://flockngo.com";

export const DEFAULT_REDIRECT_URL =
  import.meta.env.VITE_REDIRECT_URL ||
  (import.meta.env.MODE === "release" || import.meta.env.MODE === "staging" || import.meta.env.MODE === "uat"
    ? UAT_REDIRECT_URL
    : import.meta.env.MODE === "development"
      ? DEV_REDIRECT_URL
      : PROD_REDIRECT_URL);

// FLOC-2680: links to the web app and the marketing site follow the build's environment, so the dev site never sends
// people to production. Production builds set VITE_REDIRECT_URL=https://web.flockngo.com, so its links stay the same.
export const LOGIN_URL = `${DEFAULT_REDIRECT_URL}/login`;
// The marketing site. Only production has one today; another environment can point elsewhere with VITE_MARKETING_URL.
export const MARKETING_URL = (import.meta.env.VITE_MARKETING_URL || "https://new.flockngo.com").replace(/\/+$/, "");

// Links from the API that the Join buttons may open: our own sites (flockngo.com and its subdomains, such as
// web, dev and uat) and our invite-link domains (Dynalinks today, Firebase page.link for older links).
const ALLOWED_LINK_DOMAINS = ["flockngo.com"];
const ALLOWED_LINK_HOSTS = ["flockngo.dynalinks.app", "flockngo.page.link"];

// True only for an https link whose host is one of ours, so a changed link cannot send people to another site.
export const isAllowedExternalUrl = (url: string): boolean => {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:") return false;
  const host = parsed.hostname.toLowerCase();
  return (
    ALLOWED_LINK_HOSTS.includes(host) ||
    ALLOWED_LINK_DOMAINS.some((domain) => host === domain || host.endsWith(`.${domain}`))
  );
};

export const handleExternalRedirect = (url?: string | null) => {
  const targetUrl = url && url.trim() && isAllowedExternalUrl(url) ? url : DEFAULT_REDIRECT_URL;
  window.location.href = targetUrl;
};
