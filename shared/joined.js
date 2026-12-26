// When a level runs inside the main game (../index.html), going full screen must cover the main page,
// so that the screen stays full from one level to the next. This passes those requests up.
window.AcademyJoined = window.parent !== window && /[#&?]joined/.test(location.href);
if (window.AcademyJoined) {
  let full = null, last = null;
  const ask = on => { window.parent.postMessage({ type: 'academy:full', on }, '*'); return Promise.resolve(); };
  Element.prototype.requestFullscreen = function () { last = this; return ask(true); };
  document.exitFullscreen = () => ask(false);
  Object.defineProperty(document, 'fullscreenElement', { get: () => full });
  addEventListener('message', e => {
    if (e.source !== window.parent || !e.data || e.data.type !== 'academy:full-now' || !!full === e.data.on) return;
    full = e.data.on ? last || document.documentElement : null; document.dispatchEvent(new Event('fullscreenchange'));
  });
}
