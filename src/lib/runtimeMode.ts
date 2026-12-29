// Set NEXT_PUBLIC_USE_SERVER=true when running with the Express server backend.
// Without it the website runs as a standalone demo with sample data kept in the browser.
export const USE_SERVER = process.env.NEXT_PUBLIC_USE_SERVER === 'true'
