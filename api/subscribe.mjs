// Sign-up endpoint for the website's opt-in forms (Vercel Function, no dependencies).
//
// POST /api/subscribe  { "email": "...", "list": "field-notes" | "create-and-sell" | "case-study-…", "company": "" }
//
// 1. Adds the person to Resend as a contact (fine if they're already there).
// 2. Sends the list's event to Resend, which starts that list's welcome automation:
//      field-notes      -> event "field_notes.subscribed"       -> Field Notes welcome email
//      create-and-sell  -> event "create_and_sell.waitlist_joined" -> Create & Sell waitlist email
//      case-study-trefiel        -> event "case_study.trefiel_requested"        -> Trefiel case study email
//      case-study-10k-customers  -> event "case_study.10k_customers_requested"  -> 10k Customers case study email
//      case-study-magic-marketer -> event "case_study.magic_marketer_requested" -> Magic Marketer case study email
//
// Needs the RESEND_API_KEY environment variable in Vercel (a "Sending access" or
// "Full access" key from resend.com/api-keys). "company" is a hidden honeypot field:
// bots fill it in, people never see it.

const LISTS = {
  "field-notes": "field_notes.subscribed",
  "create-and-sell": "create_and_sell.waitlist_joined",
  "case-study-trefiel": "case_study.trefiel_requested",
  "case-study-10k-customers": "case_study.10k_customers_requested",
  "case-study-magic-marketer": "case_study.magic_marketer_requested",
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const API = "https://api.resend.com";

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

async function resend(path, body, extraHeaders = {}) {
  return fetch(API + path, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
      ...extraHeaders,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  });
}

export async function POST(request) {
  let data;
  try {
    data = await request.json();
  } catch {
    return json(400, { ok: false, error: "Something went wrong. Please try again." });
  }

  const email = String(data?.email || "").trim().toLowerCase();
  const event = LISTS[data?.list];

  // Honeypot filled in: pretend it worked so bots learn nothing.
  if (data?.company) return json(200, { ok: true });
  if (!event) return json(400, { ok: false, error: "Something went wrong. Please try again." });
  if (!EMAIL.test(email) || email.length > 320) {
    return json(400, { ok: false, error: "Please check your email address." });
  }
  if (!process.env.RESEND_API_KEY) {
    console.error("subscribe: RESEND_API_KEY is not set");
    return json(500, { ok: false, error: "Sign-ups aren't working right now. Please try again later." });
  }

  try {
    // Create the contact. An "already exists" reply is fine: the event below still runs.
    const contact = await resend("/contacts", { email, unsubscribed: false });
    if (!contact.ok && contact.status !== 409 && contact.status !== 422) {
      console.error("subscribe: create contact failed", contact.status, await contact.text());
    }

    // Start the welcome automation. The idempotency key stops a double-click (or a
    // repeat sign-up within 24 hours) from sending the welcome email twice.
    const sent = await resend(
      "/events/send",
      { event, email },
      { "Idempotency-Key": `${event}/${email}` },
    );
    if (!sent.ok && sent.status !== 409) {
      console.error("subscribe: send event failed", sent.status, await sent.text());
      return json(502, { ok: false, error: "Sign-ups aren't working right now. Please try again later." });
    }

    return json(200, { ok: true });
  } catch (err) {
    console.error("subscribe: request to Resend failed", err);
    return json(502, { ok: false, error: "Sign-ups aren't working right now. Please try again later." });
  }
}
