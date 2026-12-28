import { contact } from "@/content/site";
import { checkMessage } from "@/content/message";

/*
 * Sends a message from the contact form to my inbox, through Resend (https://resend.com).
 * It needs RESEND_API_KEY; README.md explains how to get one. Without it the form offers to
 * open the visitor's own email app instead.
 */

/** A few messages per visitor are plenty. Kept in memory, so it is a speed bump, not a wall. */
const LIMIT = 5;
const WINDOW = 10 * 60 * 1000;
const recent = new Map<string, number[]>();

function tooMany(visitor: string) {
  const now = Date.now();
  for (const [key, times] of recent) if (now - times[times.length - 1] > WINDOW) recent.delete(key);
  const times = (recent.get(visitor) ?? []).filter((t) => now - t < WINDOW);
  if (times.length >= LIMIT) return true;
  recent.set(visitor, [...times, now]);
  return false;
}

const reply = (status: number, code: string) => Response.json({ code }, { status });

export async function POST(request: Request) {
  // only real JSON, which other websites can't send here without asking
  if (!request.headers.get("content-type")?.startsWith("application/json")) return reply(415, "invalid");
  if (Number(request.headers.get("content-length") ?? 0) > 40_000) return reply(413, "invalid");

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return reply(400, "invalid");
  }
  if (!body || typeof body !== "object") return reply(400, "invalid");

  // people never see this field, so only robots fill it in; let them think it worked
  if (body.website) return reply(200, "sent");

  const { message, errors } = checkMessage(body);
  if (Object.keys(errors).length) return reply(400, "invalid");

  const key = process.env.RESEND_API_KEY;
  if (!key) return reply(503, "off");
  if (tooMany(request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown")) return reply(429, "busy");

  try {
    const sent = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM || "Portfolio <onboarding@resend.dev>",
        to: [process.env.CONTACT_TO || contact.email],
        reply_to: message.email,
        subject: `Portfolio message from ${message.name}`,
        text: `${message.message}\n\n${message.name}\n${message.email}`,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (sent.ok) return reply(200, "sent");
    console.error("Resend refused the message:", sent.status, await sent.text());
  } catch (error) {
    console.error("Could not reach Resend:", error);
  }
  return reply(502, "failed");
}
