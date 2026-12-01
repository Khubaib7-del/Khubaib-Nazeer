// Shared by the contact form and its API route.
export const CATEGORIES = ['Website', 'Web App', 'Android App', 'iOS App', 'AI / Automation', 'Other / Not sure yet'] as const;
export type Category = (typeof CATEGORIES)[number];

export const LIMITS = { name: 100, email: 200, details: 5000 };

export const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]{2,}$/;
