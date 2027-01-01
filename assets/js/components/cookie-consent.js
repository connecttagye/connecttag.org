// The same source is bundled in components-bundle.js by scripts/build-site-seo.mjs.
(function setupPrivacy() {
  const key = 'ct_cookie_accepted';
  let choice = null;
  try { choice = localStorage.getItem(key); } catch { /* storage may be disabled */ }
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
    script.crossOrigin = 'anonymous';
    document.head.appendChild(script);
  }
  const marker = name => document.querySelector('meta[name="' + name + '"]')?.content;
  async function enableOptional() {
    const publisher = marker('ct-editorial-ads');
    const analytics = marker('ct-analytics');
    if (active || loading || choice !== 'true' || !publisher || location.search || location.hash) return;
    if (location.hostname !== 'connecttag.org' || navigator.globalPrivacyControl) return;
    loading = true;
    try {
      // Only a positive, first-party eligibility check may enable the two optional tags.
      const response = await fetch('/privacy/ads-eligibility', {
        credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', redirect: 'error'
      });
      if (response.status !== 204 || choice !== 'true' || location.search || location.hash) return;
      active = true;
      signal('update', true);
      if (analytics) {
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
      if (choice !== 'true' && choice !== 'essential' && marker('ct-editorial-ads')) this.open(false);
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
        try { localStorage.setItem(key, value); } catch { /* applies only to this page */ }
        this.replaceChildren();
        if (focus) document.querySelector('[data-ct-privacy]')?.focus({preventScroll: true});
        if (value === 'true') enableOptional();
        else {
          signal('update', false);
          if (active) location.reload();
        }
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
    choice = event.newValue;
    if (choice !== 'true' && active) { signal('update', false); location.reload(); }
  });
})();
