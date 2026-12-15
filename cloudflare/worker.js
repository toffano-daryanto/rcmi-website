// Serves the site files; forwards Firebase's sign-in helper pages (/__/auth/*, /__/firebase/*)
// to rcmi-website.firebaseapp.com so Google sign-in works on our own domain (no third-party cookies needed).
const FIREBASE = "https://rcmi-website.firebaseapp.com";
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname === "www.resincarmodel.com") { url.hostname = "resincarmodel.com"; return Response.redirect(url.toString(), 301); }
    if (url.pathname === "/__/geo") {
      return new Response(JSON.stringify({ c: (request.cf && request.cf.country) || "" }), { headers: { "content-type": "application/json", "cache-control": "no-store" } });
    }
    if (url.pathname.startsWith("/__/auth/") || url.pathname.startsWith("/__/firebase/")) {
      return fetch(new Request(FIREBASE + url.pathname + url.search, request));
    }
    return env.ASSETS.fetch(request);
  }
};
