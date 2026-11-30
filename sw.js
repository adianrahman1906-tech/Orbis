// Orbis service worker: ব্যাকগ্রাউন্ড পুশ নোটিফিকেশন + ক্লিকে সরাসরি চ্যাট খোলা
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

// ইনস্টলের শর্ত মেটাতে একটা সাধারণ fetch হ্যান্ডলার (কিছু বদলায় না, নেটওয়ার্ক থেকেই আসে)
self.addEventListener("fetch", () => {});

self.addEventListener("push", (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; }
  catch (e) { d = { title: "Orbis", body: event.data ? event.data.text() : "" }; }

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      // অ্যাপ খোলা থাকলে ভেতরেই মেসেজ দেখা যায়, তাই সিস্টেম নোটিফিকেশন লাগে না
      if (list.some((c) => c.visibilityState === "visible")) return;
      return self.registration.showNotification(d.title || "Orbis", {
        body: d.body || "",
        tag: d.chatId || d.open || "orbis",
        renotify: true,
        icon: "icon-192.png",
        badge: "icon-192.png",
        data: { chatId: d.chatId, open: d.open },
      });
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const target = data.chatId || data.open;
  const url = new URL("./", self.registration.scope);
  if (target) url.searchParams.set("open", target);

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if ("focus" in c) {
          c.postMessage({ type: "open-chat", chatId: target });
          return c.focus();
        }
      }
      return self.clients.openWindow(url.href);
    })
  );
});
