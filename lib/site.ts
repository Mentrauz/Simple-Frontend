// Contact details, section links and the site address.

// Vercel sets this at build time. Read it on the server only: it is not sent to the browser.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL
export const SITE_URL = host ? `https://${host}` : "http://localhost:3000"

export const ADDRESS = "11soumyasingh2@gmail.com"
export const EMAIL = `mailto:${ADDRESS}`
export const LINKEDIN = "https://www.linkedin.com/in/mentrauz-soumyasingh/"

export const LINKS = [
  ["Work", "/#work"],
  ["Playground", "/#playground"],
  ["About", "/#about"],
  ["Contact", "/#contact"],
] as const
