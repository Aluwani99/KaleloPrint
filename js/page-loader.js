/* PAGE-LOADER.JS — Kalelo Print
   Loads shared components into every page.
   Inner pages (/pages/**) use navigation-pages.html + footer-pages.html
   which have real absolute hrefs.
*/
(function(){
  'use strict';
  var path  = window.location.pathname;
  var segs  = path.replace(/\/$/,'').split('/').filter(Boolean);
  var depth = Math.max(segs.length - 1, 0);
  var pre   = depth > 0 ? '../'.repeat(depth) : './';

  var isInnerPage = path.indexOf('/pages/') !== -1;
  var navFile     = isInnerPage ? 'navigation-pages.html' : 'navigation.html';
  var footerFile  = isInnerPage ? 'footer-pages.html'     : 'footer.html';

  function load(id, file){
    var el = document.getElementById(id);
    if(!el) return Promise.resolve();
    return fetch(pre + 'components/' + file)
      .then(function(r){ return r.ok ? r.text() : ''; })
      .then(function(h){ if(h) el.innerHTML = h; })
      .catch(function(e){ console.warn('[KP loader]', file, e.message); });
  }

  Promise.all([
    load('c-topbar',     'topbar.html'),
    load('c-navigation', navFile),
    load('c-modals',     'modals.html'),
    load('c-cart',       'cart-sidebar.html'),
    load('c-wa',         'whatsapp.html'),
    load('c-footer',     footerFile),
  ]).then(function(){
    document.dispatchEvent(new Event('kp:ready'));
  });
})();
