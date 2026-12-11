// Fetches a restaurant menu page from Cloudflare's network for sites that block GitHub's servers.
// Usage: GET https://<worker>/?url=https://www.danicola.cz/denni-menu
const ALLOWED = ["www.jidlolit.cz", "www.danicola.cz"]; // not an open proxy

export default {
  async fetch(request) {
    const target = new URL(request.url).searchParams.get("url");
    if (!URL.canParse(target) || !ALLOWED.includes(new URL(target).hostname)) {
      return new Response("not allowed", { status: 403 });
    }
    return fetch(target, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; menicko-litomysl/1.0)",
        "Accept-Language": "cs-CZ,cs;q=0.9",
      },
    });
  },

  // Cron triggers in wrangler.toml: starts the GitHub workflow on time, because GitHub's own
  // schedule runs hours late or not at all. GITHUB_TOKEN is a Worker secret (Actions: write).
  async scheduled(event, env) {
    const hour = Number(new Intl.DateTimeFormat("en", { timeZone: "Europe/Prague", hour: "numeric", hourCycle: "h23" })
      .format(event.scheduledTime));
    if (hour !== 7 && hour !== 11) return;
    const res = await fetch(
      "https://api.github.com/repos/mPetrus/menicko-litomysl/actions/workflows/update.yml/dispatches",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.GITHUB_TOKEN}`,
          Accept: "application/vnd.github+json",
          "User-Agent": "menicko-proxy",
        },
        body: JSON.stringify({ ref: "main" }),
      },
    );
    if (!res.ok) throw new Error(`workflow dispatch failed: ${res.status} ${await res.text()}`);
  },
};
