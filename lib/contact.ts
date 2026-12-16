/**
 * The contact button in Magdalena's note links to her LinkedIn profile only.
 * The URL comes from the CONTACT_LINKEDIN_URL environment variable (read at build time) and must be a
 * LinkedIn personal profile address. Anything else, including an email address or phone number, is ignored
 * and the button is hidden.
 */
const LINKEDIN_PROFILE = /^https:\/\/(?:[a-z]{2,3}\.)?linkedin\.com\/in\/[A-Za-z0-9\-_%]{3,100}\/?$/;

export function linkedinUrl(raw: string | undefined): string | null {
  const v = (raw ?? "").trim();
  return LINKEDIN_PROFILE.test(v) ? v : null;
}
