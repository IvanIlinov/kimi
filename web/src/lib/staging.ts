const STAGING_API = 'https://staging-82-148-234-108.sslip.io';

export const isStaging = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '') === STAGING_API;
