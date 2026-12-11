/* 托马斯学习馆 · 可选访问统计 */
(function () {
  'use strict';
  if (window.location.origin !== 'https://thomasweek.top' || window.thomasAnalyticsReady) return;
  window.thomasAnalyticsReady = true;
  var preferenceKey = 'thomas-analytics-consent-v1';
  var vendorUrl = 'https://hm.baidu.com/hm.js?68537cedc55c8c361ec01790979278f1';
  var policyUrl = '/privacy/index.html';
  var loaded = false;
  var panel = null;
  var choice = readChoice();
  function readChoice() {
    try {
      var record = JSON.parse(window.localStorage.getItem(preferenceKey));
      if (record && (record.choice === 'allow' || record.choice === 'deny') && record.until > Date.now()) return record.choice;
    } catch (e) {}
    return null;
  }
  function store(value) {
    try { window.localStorage.setItem(preferenceKey, JSON.stringify({choice:value, until:Date.now()+180*86400000})); } catch (e) {}
  }
  function enable() {
    if (loaded || choice !== 'allow') return;
    loaded = true;
    window._hmt = window._hmt || [];
    var script = document.createElement('script');
    script.async = true;
    script.src = vendorUrl;
    script.referrerPolicy = 'strict-origin-when-cross-origin';
    document.head.appendChild(script);
  }
  function track(label) {
    if (!loaded || choice !== 'allow') return;
    window._hmt.push(['_trackEvent','campus_contact','click',label]);
  }
  function node(tag, text, cls) {
    var el = document.createElement(tag);
    if (text) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  }
  function button(text, handler) {
    var el = node('button',text,'thomas-privacy-button');
    el.type = 'button';
    el.addEventListener('click',handler);
    return el;
  }
  function hidePanel() {
    if (panel) { panel.remove(); panel = null; }
  }
  function select(value) {
    var wasLoaded = loaded;
    choice = value;
    store(value);
    hidePanel();
    if (value === 'allow') { enable(); return; }
    if (wasLoaded) {
      // Stop page-level event collection immediately and reload with the opt-out saved.
      // The previously loaded vendor script must not survive a withdrawal.
      try {
        if (window._hmt) window._hmt.push(['_setAutoTracking',false]);
        document.cookie.split(';').forEach(function (item) {
          var name = item.split('=')[0].trim();
          if (/^Hm_(?:lvt|lpvt|cv|vt)_68537cedc55c8c361ec01790979278f1$/i.test(name)) {
            document.cookie = name+'=; Max-Age=0; Path=/; Secure; SameSite=Lax';
            document.cookie = name+'=; Max-Age=0; Path=/; Domain=.thomasweek.top; Secure; SameSite=Lax';
          }
        });
      } catch (e) {}
      window.location.reload();
    }
  }
  function showPanel(focus) {
    if (panel) { if (focus) panel.focus(); return; }
    panel = node('section',null,'thomas-privacy-panel');
    panel.setAttribute('aria-label','网站统计设置');
    panel.tabIndex = -1;
    var info = node('div',null,'thomas-privacy-info');
    info.appendChild(node('strong','网站访问统计'));
    var detail = node('p','经您同意后，本站使用百度统计了解访问来源、课程关注度和咨询入口点击情况。拒绝不影响浏览或咨询。未满14周岁的访客请由监护人决定。');
    var link = node('a','隐私说明');
    link.href = policyUrl;
    detail.appendChild(document.createTextNode(' '));
    detail.appendChild(link);
    info.appendChild(detail);
    panel.appendChild(info);
    var actions = node('div',null,'thomas-privacy-actions');
    actions.appendChild(button('不同意统计',function(){select('deny');}));
    actions.appendChild(button('同意统计',function(){select('allow');}));
    panel.appendChild(actions);
    var main = document.querySelector('main');
    if (main && main.parentNode) main.parentNode.insertBefore(panel,main);
    else document.body.appendChild(panel);
    if (focus) panel.focus();
  }
  var style = node('style');
  style.textContent = '.thomas-privacy-panel{box-sizing:border-box;width:100%;max-width:1120px;margin:16px auto;padding:16px 24px;display:flex;align-items:center;justify-content:space-between;gap:16px;background:#fff;border:1px solid #dfdcd5;border-radius:12px;color:#342c26;font:inherit}.thomas-privacy-info{min-width:0}.thomas-privacy-info strong{font-size:15px}.thomas-privacy-info p{font-size:13px;line-height:1.65;margin:8px 0 0}.thomas-privacy-info a{color:var(--teal-deep,#285c50);text-decoration:underline}.thomas-privacy-actions{display:flex;gap:8px;flex-wrap:wrap;flex-shrink:0}.thomas-privacy-button{font:inherit;font-size:13px;padding:10px 14px;border:1px solid #81766b;border-radius:8px;background:#fff;color:#342c26;cursor:pointer;min-height:44px}.thomas-privacy-button:focus-visible,.thomas-privacy-setting:focus-visible{outline:2px solid #286858;outline-offset:3px}.thomas-privacy-setting{font:inherit;color:inherit;background:none;border:0;padding:4px 0;text-decoration:underline;cursor:pointer;text-align:left}.thomas-privacy-footer{display:flex;align-items:center;gap:16px;flex-wrap:wrap}@media(max-width:720px){.thomas-privacy-panel{width:calc(100% - 32px);padding:16px;align-items:stretch;flex-direction:column}.thomas-privacy-actions>*{flex:1;min-width:112px}}';
  document.head.appendChild(style);
  var foot = document.querySelector('.foot-bottom') || document.querySelector('footer');
  if (foot) {
    var settings = node('span',null,'thomas-privacy-footer');
    var policy = node('a','隐私说明'); policy.href=policyUrl;
    var toggle = node('button','统计设置','thomas-privacy-setting'); toggle.type='button';
    toggle.addEventListener('click',function(){showPanel(true); if(panel)panel.scrollIntoView({block:'nearest'});});
    settings.appendChild(policy); settings.appendChild(toggle); foot.appendChild(settings);
  }
  document.addEventListener('click',function(e){
    var target=e.target && e.target.closest ? e.target.closest('a[href],button[data-copy]') : null;
    if (!target) return;
    var href=target.getAttribute('href')||'';
    if (/^tel:/i.test(href)) {
      var n=href.replace(/\D/g,'');
      if(n==='17771744867')track('preschool_phone');
      else if(n==='18672315287')track('english_phone');
      else track('other_public_contact');
    } else if (target.hasAttribute('data-copy')) track('copy_campus_address');
    else if (/^https:\/\/(?:www\.)?amap\.com\//i.test(href) || /^https:\/\/map\.baidu\.com\//i.test(href)) track('map_navigation');
    else if (/^(?:\.\.\/|\/)?contact\.html(?:#.*)?$/.test(href)) track('contact_page_link');
  },true);
  window.addEventListener('storage',function(e){
    if(e.key!==preferenceKey && e.key!==null)return;
    var next=readChoice();
    if(loaded && next!=='allow'){choice=next;window.location.reload();}
    else if(next==='allow'){choice=next;hidePanel();enable();}
    else if(next==='deny'){choice=next;hidePanel();}
  });
  if(choice==='allow')enable();
  else if(!choice)showPanel(false);
})();
