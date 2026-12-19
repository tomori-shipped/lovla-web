/* Lovla site analytics: page visits and App Store button taps.
   No cookies, no session recording, nothing linked to a Lovla account.
   Works for every page and every future blog post automatically:
   any link to Lovla's App Store page is counted as a download button. */
(function () {
  var CFG = {
    key: "phc_oFT9KtWPjj6mQB866mjFcWxBU8YtnecHe7RcY4xWwRp9",
    site: "lovla",
    appId: "6758548454",
    // App Store Connect provider ID. When set, blog buttons carry an Apple
    // campaign token so App Store Connect reports downloads from them.
    providerId: "",
    spa: true
  };
  if (window.__appTrack) return;
  window.__appTrack = true;
  if (navigator.globalPrivacyControl === true) return;

  !function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="init capture register register_once unregister opt_out_capturing opt_in_capturing has_opted_out_capturing reset get_distinct_id get_session_id".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);

  window.posthog.init(CFG.key, {
    api_host: "/t-relay",
    ui_host: "https://us.posthog.com",
    persistence: "sessionStorage",
    person_profiles: "identified_only",
    autocapture: false,
    capture_pageview: CFG.spa ? "history_change" : true,
    capture_pageleave: false,
    disable_session_recording: true,
    disable_surveys: true,
    capture_dead_clicks: false,
    capture_performance: false,
    advanced_disable_flags: true
  });
  window.posthog.register({ site: CFG.site });

  function pageInfo() {
    var p = location.pathname.replace(/\/index\.html$/, "/").replace(/\.html$/, "");
    var m = p.match(/^\/blog\/([^\/]+)\/?$/);
    var type = m ? "blog_post" : /^\/blog\/?$/.test(p) ? "blog_index" : p === "/" ? "home" : "other";
    return { path: p, type: type, slug: m ? m[1] : null };
  }
  function isDownloadLink(a) {
    if (!a || !a.href) return false;
    return a.href.indexOf("apps.apple.com") > -1 && a.href.indexOf("id" + CFG.appId) > -1 && a.href.indexOf("see-all=reviews") === -1;
  }
  function placement(a) {
    if (a.closest("header, nav")) return "navigation";
    if (a.closest("footer")) return "footer";
    return "content";
  }
  function campaign(info) {
    return info.type === "blog_post" || info.type === "blog_index" ? "blog" : "site";
  }
  function onClick(e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href*="apps.apple.com"]') : null;
    if (!isDownloadLink(a)) return;
    var info = pageInfo();
    var links = Array.prototype.filter.call(document.querySelectorAll('a[href*="apps.apple.com"]'), isDownloadLink);
    var label = (a.getAttribute("aria-label") || a.textContent || "").replace(/\s+/g, " ").trim().slice(0, 80);
    if (CFG.providerId) {
      try {
        var u = new URL(a.href);
        u.searchParams.set("pt", CFG.providerId);
        u.searchParams.set("ct", campaign(info));
        u.searchParams.set("mt", "8");
        a.href = u.toString();
      } catch (err) {}
    }
    window.posthog.capture("app_store_click", {
      app: CFG.site,
      page_path: info.path,
      page_type: info.type,
      blog_slug: info.slug,
      button_index: links.indexOf(a) + 1,
      button_count: links.length,
      button_label: label,
      placement: placement(a),
      campaign: campaign(info)
    }, { transport: "sendBeacon", send_instantly: true });
  }
  document.addEventListener("click", onClick, true);
  document.addEventListener("auxclick", function (e) { if (e.button === 1) onClick(e); }, true);
})();
