/** Runs once when the server starts. */
export function register() {
  // Render's free plan stops a service after 15 minutes without a visit. RENDER is set by Render itself, so this is off everywhere else.
  if (!process.env.RENDER || !process.env.BETTER_AUTH_URL) return;
  const url = new URL("/login", process.env.BETTER_AUTH_URL); // a static page, so a ping costs no database query
  setInterval(() => {
    fetch(url, { cache: "no-store", signal: AbortSignal.timeout(30_000) })
      .then((res) => res.ok || console.warn(`Keep-alive ping to ${url} returned ${res.status}`))
      .catch((e) => console.warn(`Keep-alive ping to ${url} failed`, e));
  }, 10 * 60_000);
}
