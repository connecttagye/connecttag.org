// The same source is bundled in components-bundle.js by scripts/build-site-seo.mjs.
(function setupPrivacy() {
  const key = 'ct_cookie_accepted';
  function stored() {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  let choice = stored();
  let generation = 0;
  // Explicit path -> analytics allowed. The static page builder reads this same list.
  const reviewed = new Map(Object.entries({
    "/about": false,
    "/blog/admob-ad-limit-policy-violations-app-ads-txt-guide": true,
    "/blog/adsense-ad-serving-limit-invalid-traffic-ads-txt-guide": true,
    "/blog/advanced-database-security-architecture": false,
    "/blog/android-accessibility-security-guide": false,
    "/blog/android-app-security-reverse-engineering": false,
    "/blog/android-deep-links-guide": false,
    "/blog/android-firewall-app-internet-control-soor-net-guide": false,
    "/blog/android-manifest-security-exported-components-guide": false,
    "/blog/android-mdm-kiosk-mode-guide": false,
    "/blog/android-usb-otg-serial-communication-guide": false,
    "/blog/api-security-guide": false,
    "/blog/app-privacy-policy-play-store-guide": false,
    "/blog/best-yemen-4g-modem-buying-guide": false,
    "/blog/caller-id-apps-privacy-risks-security-guide": false,
    "/blog/choosing-web-hosting": false,
    "/blog/cloudflare-pages-hosting-guide": false,
    "/blog/cloudflare-settings-optimization-guide": false,
    "/blog/cloudflare-waf-security-guide": false,
    "/blog/compose-multiplatform-shared-ui-android-ios-desktop-guide": true,
    "/blog/digital-marketing-importance": false,
    "/blog/e-wallet-impersonation-loan-gift-card-scam-guide": false,
    "/blog/factory-reset-data-recovery-secure-erasure-guide": false,
    "/blog/google-adsense-approval-guide-fix-low-value-content": true,
    "/blog/google-business-profile-guide": false,
    "/blog/google-play-integrity-api-android-security-guide": true,
    "/blog/how-to-check-yemen-4g-balance": false,
    "/blog/iis-hardening-guide": false,
    "/blog/iis-isapi-deployment-guide": false,
    "/blog/image-exif-metadata-privacy-risks-guide": false,
    "/blog/image-optimization-webp-avif-guide": false,
    "/blog/imei-number-check-guide": false,
    "/blog/": false,
    "/blog/ip-cctv-security-guide": false,
    "/blog/jetpack-compose-guide": false,
    "/blog/jetpack-compose-performance-recomposition-guide": false,
    "/blog/jwt-security-debugging-guide": false,
    "/blog/kmp-data-management-room-datastore": false,
    "/blog/kmp-expect-actual-coroutines-testing-guide": false,
    "/blog/kmp-mvi-architecture-state-guide": false,
    "/blog/kmp-vs-flutter-comparison": false,
    "/blog/lte-wifi-signal-rsrp-sinr-guide": false,
    "/blog/migrate-modded-whatsapp-to-official-app-ban-fix-guide": true,
    "/blog/modded-whatsapp-gold-plus-apk-malware-security-analysis": true,
    "/blog/offline-gps-yemen-emergency-guide": false,
    "/blog/phishing-links-fake-aid-ponzi-investment-scam-guide": false,
    "/blog/professional-logo-design-types-principles-file-formats-guide": true,
    "/blog/public-wifi-hotspot-security-evil-twin-mitm-guide": false,
    "/blog/pwa-service-worker-offline-web-guide": false,
    "/blog/seo-article-writing-guide": false,
    "/blog/small-business-accounting-guide": false,
    "/blog/smartphone-hardware-battery-diagnostics-guide": false,
    "/blog/technical-seo-audit-guide": false,
    "/blog/telecom-cell-id-mcc-mnc-e164-guide": false,
    "/blog/telegram-bot-webhook-security-guide": false,
    "/blog/ui-color-palette-wcag-guide": false,
    "/blog/visual-identity-mistakes-successful-rebranding-strategy-guide": true,
    "/blog/website-security-simple-steps": false,
    "/blog/whatsapp-telegram-hijacking-linked-devices-security-guide": false,
    "/blog/why-your-business-needs-app": false,
    "/blog/wireguard-vs-openvpn-ipsec-security-guide": false,
    "/blog/yemen-4g-app-balance-modem-guide": false,
    "/blog/yemen-4g-modem-settings-security-guide": false,
    "/blog/yemen-internet-comparison-4g-adsl-fiber": false,
    "/blog/yemen-telecom-companies-codes-services-guide": false,
    "/blog/yemen-telecom-ministry-guide": false,
    "/blog/zakat-calculation-accounting-guide": false,
    "/company/our-company": false,
    "/company/support/faq": false,
    "/": false
  }));
  const cleanSource = () => {
    try {
      if (!document.referrer) return true;
      const from = new URL(document.referrer);
      return from.origin !== location.origin || (!from.search && !from.hash);
    } catch { return false; }
  };
  const eligiblePath = () => reviewed.has(location.pathname) && cleanSource() &&
    location.origin === 'https://connecttag.org' &&
    location.href === location.origin + location.pathname &&
    !navigator.globalPrivacyControl &&
    marker('ct-editorial-ads') === 'ca-pub-5795447491202357';
  function permitted() {
    return choice === 'true' && stored() === 'true' && eligiblePath();
  }
  function stop() {
    generation++;
    signal('update', false);
    if (!active) return;
    active = false;
    // Remove the whole document, including scripts and timers already installed by third parties.
    if (choice !== 'true' && stored() === 'true') {
      location.replace(location.origin + location.pathname + '?privacy=essential');
    } else location.reload();
  }
  function recheck() {
    if ((active || loading) && !permitted()) stop();
  }
  let loading = false;
  let active = false;
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  function signal(event, allowed) {
    const status = allowed ? 'granted' : 'denied';
    gtag('consent', event, {
      ad_storage: status, ad_user_data: status, ad_personalization: status, analytics_storage: status
    });
  }
  signal('default', false);
  function loadScript(src) {
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.crossOrigin = 'anonymous';
    document.head.appendChild(script);
  }
  const marker = name => document.querySelector('meta[name="' + name + '"]')?.content;
  async function enableOptional() {
    const publisher = marker('ct-editorial-ads');
    const analytics = marker('ct-analytics');
    if (active || loading || !permitted()) return;
    const ticket = ++generation;
    const initial = location.href;
    loading = true;
    try {
      // Only a positive, first-party eligibility check may enable the two optional tags.
      const response = await fetch('/privacy/ads-eligibility', {
        credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', redirect: 'error'
      });
      if (response.status !== 204 || ticket !== generation || initial !== location.href || !permitted()) return;
      active = true;
      signal('update', true);
      if (reviewed.get(location.pathname) && analytics === 'G-932W653JW8') {
        gtag('js', new Date());
        gtag('config', analytics, {page_location: location.origin + location.pathname, page_referrer: ''});
        loadScript('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(analytics));
      }
      loadScript('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(publisher));
    } catch { /* The site works without optional tags. */ }
    finally { loading = false; }
  }
  class CookieConsent extends HTMLElement {
    connectedCallback() {
      if (choice !== 'true' && choice !== 'essential' && eligiblePath()) this.open(false);
      else enableOptional();
    }
    open(focus) {
      this.innerHTML = '<div class="ct-cookie-banner" role="dialog" dir="rtl" aria-labelledby="ct-privacy-heading">' +
        '<div class="ct-cookie-content"><div class="ct-cookie-text">' +
        '<p id="ct-privacy-heading">إعدادات الخصوصية</p>' +
        '<p>يمكنك السماح بملفات Google الاختيارية لقياس الزيارات وعرض الإعلانات على صفحات مختارة. يمكنك تغيير قرارك من أسفل أي صفحة. ' +
        '<a href="/privacy-policy">سياسة الخصوصية</a></p></div>' +
        '<div class="ct-cookie-actions" style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">' +
        '<button type="button" class="ct-cookie-btn" id="ct-accept-cookies">موافق على الكل</button>' +
        '<button type="button" class="ct-cookie-btn" id="ct-reject-cookies">الضرورية فقط</button>' +
        '</div></div></div>';
      const choose = value => {
        choice = value;
        try { localStorage.setItem(key, value); } catch {
          // Storage failures must never revive an older opt-in.
          choice = 'essential';
          try { localStorage.removeItem(key); } catch { /* blocked */ }
        }
        this.replaceChildren();
        if (focus) document.querySelector('[data-ct-privacy]')?.focus({preventScroll: true});
        if (choice === 'true') enableOptional();
        else stop();
      };
      this.querySelector('#ct-accept-cookies').onclick = () => choose('true');
      const essential = this.querySelector('#ct-reject-cookies');
      essential.onclick = () => choose('essential');
      if (focus) essential.focus({preventScroll: true});
    }
  }
  if (!customElements.get('cookie-consent')) customElements.define('cookie-consent', CookieConsent);
  const mounted = () => document.querySelector('cookie-consent') || document.body.appendChild(document.createElement('cookie-consent'));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mounted, {once: true});
  else mounted();
  document.addEventListener('click', event => {
    if (!event.target.closest?.('[data-ct-privacy]')) return;
    event.preventDefault();
    mounted().open(true);
  });
  window.addEventListener('storage', event => {
    if (event.key !== key && event.key !== null) return;
    choice = stored();
    if (choice !== 'true') stop();
  });
  window.addEventListener('pageshow', () => {
    if (stored() !== 'true') choice = stored();
    recheck();
  });
  window.addEventListener('hashchange', recheck);
  window.addEventListener('popstate', recheck);
  // Same-document history writes do not fire popstate.
  if (!reviewed.has(location.pathname)) return;
  for (const name of ['pushState', 'replaceState']) {
    const change = history[name];
    history[name] = function(...args) {
      const result = Reflect.apply(change, this, args);
      recheck();
      return result;
    };
  }
})();
