import { existsSync } from "node:fs";
import { join } from "node:path";

/** Resume buttons appear once public/resume.pdf exists. */
export const hasResume = () => existsSync(join(process.cwd(), "public", "resume.pdf"));
