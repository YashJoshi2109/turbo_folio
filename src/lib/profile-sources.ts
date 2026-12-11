/**
 * Owner-supplied profile text that cannot be fetched automatically (LinkedIn is login/captcha
 * walled; Kaggle only exposes its bio publicly). Anything placed here is indexed by the Copilot
 * and the Recruiter Match as real evidence, so paste only text that is true and that you wrote
 * or that appears on your own public profile.
 *
 * How to add content:
 *   1. Copy your LinkedIn About / Experience / Skills text, or your Kaggle bio / competitions /
 *      notebooks text.
 *   2. Add one object per section below. `id` must be unique and URL-safe (e.g. 'linkedin-about').
 *   3. Run `npx tsc --noEmit`, then `npx tsx scripts/eval-copilot.ts` and
 *      `npx tsx scripts/recruiter-sanity.ts` to confirm nothing regressed.
 * Chunks are indexed as `manual-<id>` with source label "<source> · <title>".
 */
export type ManualProfileSection = {
  id: string;
  source: 'LinkedIn' | 'Kaggle' | 'Other';
  title: string;
  text: string;
  href: string;
};

export const manualProfileSections: ManualProfileSection[] = [];
