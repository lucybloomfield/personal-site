// Pitch form endpoint for collaborate.html and work-with-me.html (Vercel Function, no dependencies).
//
// POST /api/pitch  { "name", "email", "type", "organisation", "link", "budget", "message", "company" }
//
// Emails the pitch to Lucy through Resend, with Reply-To set to the sender so a
// reply goes straight back to them.
//
// Environment variables (Vercel project settings):
//   RESEND_API_KEY  - the same key api/subscribe.mjs uses
//   PITCH_TO_EMAIL  - the inbox pitches go to (kept out of this public repo)
//   PITCH_FROM      - optional; defaults to an address on the verified domain
// "company" is a hidden honeypot field: bots fill it in, people never see it.

const TYPES = ["1:1 strategy", "Brand partnership", "Speaking", "Guest workshop (program, mastermind or membership)", "Podcast guest", "Media or press", "Something else"];
// Collaboration pitches must come with a paid budget; the 1:1 application form sends none.
const BUDGETS = ["Under $1,000", "$1,000 to $2,500", "$2,500 to $5,000", "$5,000 to $10,000", "$10,000+"];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const FROM = process.env.PITCH_FROM || "Lucy Bloomfield website <website@lucybloomfield.com.au>";

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

const clean = (v, max) => String(v ?? "").trim().slice(0, max);
const escape = (s) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export async function POST(request) {
  let data;
  try {
    data = await request.json();
  } catch {
    return json(400, { ok: false, error: "Something went wrong. Please try again." });
  }

  if (data?.company) return json(200, { ok: true });

  const name = clean(data?.name, 120);
  const email = clean(data?.email, 320).toLowerCase();
  const type = TYPES.includes(data?.type) ? data.type : "Something else";
  const organisation = clean(data?.organisation, 160);
  const link = clean(data?.link, 300);
  const message = clean(data?.message, 5000);
  const budget = BUDGETS.includes(data?.budget) ? data.budget : "";

  if (!name || !message) return json(400, { ok: false, error: "Please add your name and a short pitch." });
  if (!EMAIL.test(email)) return json(400, { ok: false, error: "Please check your email address." });
  if (type !== "1:1 strategy" && !budget)
    return json(400, { ok: false, error: "I only take on paid collaborations, so please choose a budget." });
  if (!process.env.RESEND_API_KEY || !process.env.PITCH_TO_EMAIL) {
    console.error("pitch: RESEND_API_KEY or PITCH_TO_EMAIL is not set");
    return json(500, { ok: false, error: "The form isn't working right now. Please try again later." });
  }

  const rows = [
    ["Type", type],
    ["Name", name],
    ["Email", email],
    ["Organisation", organisation || "—"],
    ["Link", link || "—"],
    ...(budget ? [["Budget (AUD)", budget]] : []),
  ];
  const text = rows.map(([k, v]) => `${k}: ${v}`).join("\n") + `\n\n${message}`;
  const html =
    `<table>${rows.map(([k, v]) => `<tr><td><b>${k}</b></td><td>${escape(v)}</td></tr>`).join("")}</table>` +
    `<p style="white-space:pre-wrap">${escape(message)}</p>`;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: FROM,
        to: [process.env.PITCH_TO_EMAIL],
        reply_to: email,
        subject: `New pitch: ${type} from ${name}${organisation ? ` (${organisation})` : ""}`,
        text,
        html,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      console.error("pitch: send failed", res.status, await res.text());
      return json(502, { ok: false, error: "The form isn't working right now. Please try again later." });
    }
    return json(200, { ok: true });
  } catch (err) {
    console.error("pitch: request to Resend failed", err);
    return json(502, { ok: false, error: "The form isn't working right now. Please try again later." });
  }
}
