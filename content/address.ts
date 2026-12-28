import { site } from "./site";

/** Where the site lives. Vercel fills this in by itself; `site.url` wins once there is a custom address. */
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const address = (site.url || (vercel ? `https://${vercel}` : "http://localhost:3000")).replace(/\/$/, "");
