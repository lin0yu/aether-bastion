/* 星穹防线 — 平台适配层（H5 / 微信 / 抖音 WebView） */
(function (AB) {
  const ua = (navigator.userAgent || '').toLowerCase();
  const P = {
    isWeChat: /micromessenger/i.test(ua),
    isDouyin: /aweme|bytedance|toutiao|douyin/i.test(ua),
    isMobile: /iphone|ipad|ipod|android|mobile/i.test(ua),
    isIOS: /iphone|ipad|ipod/i.test(ua),
    isStandalone: (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true,

    /** Copy is the most reliable fallback inside in-app webviews without SDK config. */
    async copy(text) {
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(text);
          return true;
        }
      } catch (e) { }
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        return ok;
      } catch (e) { return false; }
    },

    /**
     * Share entry. Uses the native share sheet when available, then platform bridges,
     * then clipboard. SDK-based WeChat/Douyin sharing needs a signed config from the
     * host page; see docs/wechat-douyin.md.
     */
    async share(text, url) {
      const shareUrl = url || location.href.split('?')[0];
      if (navigator.share) {
        try {
          await navigator.share({ title: '星穹防线 · AETHER BASTION', text, url: shareUrl });
          return 'native';
        } catch (e) {
          if (e && e.name === 'AbortError') return 'cancel';
        }
      }
      // Douyin mini-game / host bridge (if the host injected one)
      try {
        if (window.tt && typeof window.tt.shareAppMessage === 'function') {
          window.tt.shareAppMessage({ title: '星穹防线', desc: text, link: shareUrl });
          return 'tt';
        }
        // WeChat JS-SDK (requires wx.config from the host; silently falls through)
        if (window.wx && typeof window.wx.updateAppMessageShareData === 'function') {
          window.wx.updateAppMessageShareData({ title: '星穹防线', desc: text, link: shareUrl });
        }
      } catch (e) { }
      const ok = await P.copy(text + ' ' + shareUrl);
      return ok ? 'copy' : 'fail';
    },

    vibrate(ms) {
      try {
        if (window.tt && typeof window.tt.vibrateShort === 'function') { window.tt.vibrateShort({ type: 'light' }); return; }
        if (window.wx && typeof window.wx.vibrateShort === 'function') { window.wx.vibrateShort({ type: 'light' }); return; }
        if (navigator.vibrate) navigator.vibrate(ms || 12);
      } catch (e) { }
    },

    /** Keep the app stable when the host webview changes visibility. */
    onVisibility(handler) {
      document.addEventListener('visibilitychange', () => handler(document.hidden));
      window.addEventListener('pagehide', () => handler(true));
      window.addEventListener('pageshow', () => handler(false));
    },
  };

  AB.Platform = P;
})(window.AB);
