// Notifications for the store on an iPhone's Home Screen. It caches nothing.
const open = (d) => (d.url && d.url.startsWith("/") && !d.url.startsWith("//") ? d.url : d.live_stream_id || d.type === "live_stream" ? "/live.html" : d.type === "quiz" ? "/quiz.html" : (d.type === "channel_post" || d.type === "channel_comment") && d.post_id ? "/channel.html?p=" + encodeURIComponent(d.post_id) + (d.type === "channel_comment" ? "&c=" + encodeURIComponent(d.comment_id || "") : "") : d.book_id || d.bookId ? "/book.html?id=" + encodeURIComponent(d.book_id || d.bookId) : "/");
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("push", (e) => {
  let m = {}; try { m = e.data.json(); } catch { /* shown with the name alone */ }
  const n = m.notification || {}, d = m.data || {};
  e.waitUntil(self.registration.showNotification(n.title || d.title || "أحمر", { body: n.body || d.body || "", icon: "/assets/logo-192.png", lang: "ar", dir: "auto", ...(n.tag && { tag: n.tag, renotify: true }), data: { to: open(d) } }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close(); const to = e.notification.data?.to || "/";
  e.waitUntil((async () => { const [w] = await self.clients.matchAll({ type: "window" }); if (w) { await w.focus(); return w.navigate(to); } return self.clients.openWindow(to); })());
});
