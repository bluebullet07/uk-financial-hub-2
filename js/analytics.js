// ==========================================================================
// Cookie choice and Google Analytics
// Google Analytics only loads after a visitor accepts it.
// ==========================================================================

(() => {
  const GA_ID = 'G-XB9H4BQPPR';
  const STORAGE_KEY = 'analyticsChoice';
  let banner = null;
  let analyticsLoaded = false;

  // Browsers can block storage. Then the choice lasts for this page only.
  function savedChoice() {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch {
      return null;
    }
  }

  function saveChoice(choice) {
    try {
      localStorage.setItem(STORAGE_KEY, choice);
    } catch {
      // Nothing to do: the banner will ask again next time
    }
  }

  function startAnalytics() {
    window[`ga-disable-${GA_ID}`] = false;
    // Previews and local copies must not count as visits
    if (analyticsLoaded || !/(^|\.)ukfinanceshub\.com$/.test(location.hostname)) return;
    analyticsLoaded = true;

    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    });

    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
    document.head.appendChild(script);
  }

  function stopAnalytics() {
    window[`ga-disable-${GA_ID}`] = true;
    // Delete the cookies set on earlier visits. They sit on the bare domain.
    const domain = location.hostname.replace(/^www\./, '');
    document.cookie.split('; ').map(cookie => cookie.split('=')[0]).forEach(name => {
      if (!/^_ga(_|$)/.test(name)) return;
      document.cookie = `${name}=; max-age=0; path=/`;
      document.cookie = `${name}=; max-age=0; path=/; domain=.${domain}`;
    });
  }

  function choose(choice) {
    saveChoice(choice);
    if (choice === 'accepted') startAnalytics();
    else stopAnalytics();
    banner.remove();
    banner = null;
  }

  function showBanner() {
    if (banner) return;
    banner = document.createElement('section');
    banner.className = 'cookie-banner';
    banner.setAttribute('aria-label', 'Cookie choice');
    banner.innerHTML = `
      <p>Can we use Google Analytics cookies to count visits and see which pages help? The numbers you type into calculators are never sent. We'll remember your choice on this device. <a href="/privacy.html#cookies">Read more</a></p>
      <div class="cookie-banner-buttons">
        <button type="button" class="btn" data-choice="rejected">Reject</button>
        <button type="button" class="btn" data-choice="accepted">Accept</button>
      </div>`;
    banner.addEventListener('click', event => {
      const { choice } = event.target.dataset;
      if (choice) choose(choice);
    });
    document.body.appendChild(banner);
  }

  // "Cookie choices" buttons reopen the banner so a choice can be changed
  document.addEventListener('click', event => {
    if (!event.target.closest('.cookie-choices')) return;
    showBanner();
    banner.querySelector('button').focus();
  });

  const choice = savedChoice();
  if (choice === 'accepted') startAnalytics();
  else {
    // Also clears cookies left from before the site asked
    stopAnalytics();
    if (choice !== 'rejected') showBanner();
  }
})();
