// Set in .env.production and .env.server. Without it the website runs as a demo, with no server.
export const USE_SERVER = import.meta.env.VITE_USE_SERVER === 'true'
