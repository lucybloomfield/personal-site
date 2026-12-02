// DataFast bot traffic tracking (https://datafa.st/docs/bot-traffic-tracking)
//
// AI assistants, search engines and training crawlers fetch the raw HTML and never run
// the DataFast browser script, so this Vercel Routing Middleware reports their page
// requests to DataFast from the server instead. Human visitors are untouched.
//
// It never changes a response: it only fires a background report, then the page is
// served exactly as before. Any failure (DataFast slow, down, rejecting) is ignored.

const WEBSITE_ID = "dfid_rIoPOWcxVZrWQAJnQQcKE"; // public site ID, same as the browser script
const ENDPOINT = "https://datafa.st/api/ai-crawls";

// Cheap pre-filter so ordinary browsers never trigger a report. DataFast does the real
// classification (provider, agent, category, IP verification) on its side.
const CRAWLER_UA =
  /bot\b|bot\/|crawl|spider|slurp|fetcher|scraper|preview|gptbot|chatgpt|oai-searchbot|claude|anthropic|perplexity|google-extended|googleother|gemini|bingbot|bingpreview|applebot|amazonbot|bytespider|ccbot|cohere|diffbot|duckassist|meta-externalagent|meta-externalfetcher|facebookexternalhit|mistral|youbot|timpibot|petalbot|yandex|baiduspider|semrush|ahrefs|mj12bot|dotbot|ia_archiver/i;

export const config = {
  // Pages, robots.txt, sitemap.xml and llms.txt, but not static assets (css, js, images, fonts, video).
  matcher: ["/((?!.*\\.(?:css|js|mjs|map|png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|otf|mp4|webm|mp3|pdf|zip)$).*)"],
};

export default function middleware(request, context) {
  try {
    if (request.method !== "GET" && request.method !== "HEAD") return;
    const userAgent = request.headers.get("user-agent") || "";
    if (!userAgent || !CRAWLER_UA.test(userAgent)) return;

    const url = new URL(request.url);
    const ip = (request.headers.get("x-real-ip") || request.headers.get("x-forwarded-for") || "").split(",")[0].trim();
    const body = {
      websiteId: WEBSITE_ID,
      domain: url.hostname,
      href: url.origin + url.pathname, // no query string
      ai: { userAgent, source: "server_middleware", ...(ip ? { ip } : {}) },
    };

    const report = fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(1500),
    }).catch(() => {});

    if (context && typeof context.waitUntil === "function") context.waitUntil(report);

    // Continue to the page as normal (same as next() from @vercel/functions), adding a
    // header so it's easy to confirm tracking with: curl -I -A "GPTBot/1.2" https://www.lucybloomfield.com.au/
    return new Response(null, { headers: { "x-middleware-next": "1", "x-datafast-bot": "reported" } });
  } catch {
    // Never let analytics break the site.
  }
  // Returning nothing lets Vercel serve the page as normal.
}
