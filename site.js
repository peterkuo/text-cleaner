'use strict';

// Do not interrupt active text cleanup with an automatic reload.
function canApplyUpdate() {
  const input = document.getElementById('inputText');
  return !input || input.value.length === 0;
}

const installedMode = navigator.standalone === true ||
  matchMedia('(display-mode: standalone), (display-mode: minimal-ui)').matches;
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const button = document.getElementById('update');
  const status = document.getElementById('updateStatus');
  const workers = navigator.serviceWorker;
  workers.register('./sw.js', {updateViaCache:'none'})
    .catch(error => console.warn('Offline cache unavailable', error));

  function report(key) {
    status.dataset.text = key;
    status.textContent = messages[document.documentElement.lang][key];
  }

  if (!workers.controller) {
    workers.ready.then(reg => reg.active.postMessage(installedMode ? 'prime-installed' : 'prime-browser'))
      .catch(()=>{});
  }
  const hint = document.querySelector('[data-text="browserUpdates"]');
  if (installedMode && hint) {
    hint.dataset.text = 'updates';
    hint.textContent = messages[document.documentElement.lang].updates;
  }
  button.hidden = !installedMode;
  button.onclick = async () => {
    if (button.disabled) return;
    button.disabled = true;
    report('checking');
    const channel = new MessageChannel();
    let timer;
    try {
      const version = await new Promise((resolve, reject) => {
        timer = setTimeout(reject, 30000);
        channel.port1.onmessage = event => resolve(event.data);
        workers.ready.then(reg => {
          reg.active.postMessage('check-and-update', [channel.port2]);
        }).catch(reject);
      });
      if (!Number.isInteger(version)) throw Error('Update unavailable');
      if (version <= Number(RELEASE.slice(1))) report('latest');
      else {
        report('updated');
        if (document.visibilityState === 'visible' && document.querySelector('dialog').open &&
            canApplyUpdate()) location.reload();
      }
    } catch {
      report('updateFailed');
    } finally {
      clearTimeout(timer);
      channel.port1.close();
      button.disabled = false;
    }
  };
}

// Add R042 directory link only outside offline.html so strict offline link whitelist stays exact.
(() => {
  if (typeof document === 'undefined' || !document.querySelector) return;
  const labels = {
    en: 'More apps by TaiOne ↗', 'zh-TW': '查看 TaiOne 的其他應用程式 ↗', 'zh-CN': '查看 TaiOne 的其他应用 ↗',
    ja: 'TaiOne のほかのアプリを見る ↗', ko: 'TaiOne의 다른 앱 보기 ↗',
    es: 'Más aplicaciones de TaiOne ↗', pt: 'Mais apps de TaiOne ↗', fr: 'Autres applications de TaiOne ↗',
    de: 'Weitere Apps von TaiOne ↗', it: 'Altre app di TaiOne ↗', ru: 'Другие приложения TaiOne ↗',
    tr: 'TaiOne’ın diğer uygulamaları ↗', ar: 'تطبيقات أخرى من TaiOne ↗',
    hi: 'TaiOne के अन्य ऐप देखें ↗', bn: 'TaiOne-এর আরও অ্যাপ দেখুন ↗',
    id: 'Aplikasi lain dari TaiOne ↗', vi: 'Ứng dụng khác của TaiOne ↗', th: 'แอปอื่น ๆ ของ TaiOne ↗'
  };
  function mount() {
    const links = document.querySelector('.footer-links');
    const feedback = document.getElementById('feedback');
    if (!links || !feedback || document.getElementById('moreApps')) return;
    const link = document.createElement('a');
    link.id = 'moreApps';
    link.href = 'https://peterkuo.github.io/webApps/';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    const sync = () => {
      const lang = document.documentElement.lang;
      link.textContent = labels[lang] || labels.en;
    };
    sync();
    feedback.after(link);
    new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
})();

// Count public page visits only. Keep URL parameters and application data private.
(() => {
  const path = '/text-cleaner/';
  if (typeof window === 'undefined' || location.origin !== 'https://peterkuo.github.io' ||
      (location.pathname !== path && location.pathname !== path + 'index.html') ||
      window.top !== window.self || !navigator.onLine) return;

  function countVisit() {
    if (document.visibilityState !== 'visible' || document.prerendering) return;
    document.removeEventListener('visibilitychange', countVisit);
    if (!navigator.onLine) return;
    const endpoint = 'https://taione.goatcounter.com/count?p=' + path +
      '&t=text-cleaner&rnd=' + Math.random().toString(36).slice(2);
    fetch(endpoint, {
      mode: 'no-cors', credentials: 'omit', referrerPolicy: 'origin',
      cache: 'no-store'
    }).catch(() => {}); // A blocked counter must not affect the tool.
  }
  document.addEventListener('visibilitychange', countVisit);
  countVisit();
})();
// End page count.

(() => {
  if (typeof window === 'undefined' || location.origin !== 'https://peterkuo.github.io' ||
      !['/text-cleaner/', '/text-cleaner/index.html'].includes(location.pathname)) return;
  const labels = {
    en: 'Online page views only', 'zh-TW': '只統計線上頁面瀏覽', 'zh-CN': '仅统计在线页面浏览',
    ja: 'オンラインのページ閲覧のみ', ko: '온라인 페이지 조회만 집계',
    es: 'Solo visitas en línea', pt: 'Apenas visitas online', fr: 'Consultations en ligne uniquement',
    de: 'Nur Online-Seitenaufrufe', it: 'Solo visualizzazioni online', ru: 'Только просмотры онлайн',
    tr: 'Yalnızca çevrimiçi sayfa görüntülemeleri', ar: 'مشاهدات الصفحة عبر الإنترنت فقط',
    hi: 'केवल ऑनलाइन पेज व्यू', bn: 'শুধু অনলাইন পৃষ্ঠা দর্শন',
    id: 'Hanya kunjungan halaman daring', vi: 'Chỉ đếm lượt xem trực tuyến', th: 'นับเฉพาะการเข้าชมหน้าออนไลน์'
  };
  function notice() {
    const status = document.getElementById('updateStatus');
    if (!status) return;
    const note = document.createElement('small');
    note.dir = 'auto';
    note.style.display = 'block';
    note.style.overflowWrap = 'anywhere';
    function translate() {
      const lang = document.documentElement.lang.replace(/^zh-Hant.*$/, 'zh-TW').replace(/^zh-Hans.*$/, 'zh-CN');
      note.textContent = (labels[lang] || labels.en) + ' · GoatCounter';
    }
    translate();
    status.after(note);
    new MutationObserver(translate).observe(document.documentElement, {attributes:true, attributeFilter:['lang']});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', notice, {once:true});
  else notice();
})();
