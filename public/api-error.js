(function () {
  const NETWORK_MSG =
    "There was a network request error, please ensure you're connected to the internet, while we check our end too";

  function isNetworkError(error) {
    if (!error) return false;
    const msg = (error.message || '').toLowerCase();
    return (
      error instanceof TypeError ||
      msg.includes('failed to fetch') ||
      msg.includes('networkerror') ||
      msg.includes('network request') ||
      msg === 'load failed'
    );
  }

  function ensureBannerContainer() {
    let banner = document.getElementById('networkErrorBanner');
    if (banner) return banner;

    banner = document.createElement('div');
    banner.id = 'networkErrorBanner';
    banner.className = 'network-error-banner hidden';
    banner.setAttribute('role', 'alert');
    banner.innerHTML = `
      <div class="network-error-banner__inner">
        <span class="material-symbols-outlined network-error-banner__icon">wifi_off</span>
        <p class="network-error-banner__text"></p>
        <button type="button" class="network-error-banner__close" aria-label="Dismiss">
          <span class="material-symbols-outlined">close</span>
        </button>
      </div>`;
    document.body.appendChild(banner);

    banner.querySelector('.network-error-banner__close').addEventListener('click', () => {
      banner.classList.add('hidden');
      // clear any pending auto-hide timer
      const tid = banner.dataset.timeoutId;
      if (tid) {
        clearTimeout(Number(tid));
        delete banner.dataset.timeoutId;
      }
    });

    return banner;
  }

  function showNetworkErrorBanner(customMessage, autoHideMs = 8000) {
    const banner = ensureBannerContainer();
    banner.querySelector('.network-error-banner__text').textContent = customMessage || NETWORK_MSG;
    banner.classList.remove('hidden');

    // clear previous timer
    const prev = banner.dataset.timeoutId;
    if (prev) {
      clearTimeout(Number(prev));
      delete banner.dataset.timeoutId;
    }

    if (autoHideMs && autoHideMs > 0) {
      const tid = setTimeout(() => {
        banner.classList.add('hidden');
        delete banner.dataset.timeoutId;
      }, autoHideMs);
      banner.dataset.timeoutId = String(tid);
    }
  }

  function handleFetchError(error, serverMessage) {
    if (isNetworkError(error)) {
      showNetworkErrorBanner();
      return NETWORK_MSG;
    }
    return serverMessage || (error && error.message) || 'Something went wrong. Please try again.';
  }

  window.CharisApi = {
    isNetworkError,
    showNetworkErrorBanner,
    handleFetchError,
    NETWORK_MSG,
  };
})();
