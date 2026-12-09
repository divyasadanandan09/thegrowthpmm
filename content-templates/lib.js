// Shared helpers for every template. Text supports one inline mark:
// ==phrase== renders as the lime highlighter (.marker). Everything else is escaped.
function esc(s){return String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function fmt(s){return esc(s).replace(/==(.+?)==/g,'<span class="marker">$1</span>')}
function logo(size){return `<span class="brand" style="font-size:${size*0.62}px"><svg width="${size}" height="${size}" viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="9" fill="#DBFF00"/><g transform="translate(7,7) scale(0.65)"><path d="M5 6h30l-4.5 6.6H9.5z" fill="#16180f"/><path d="M11 15.4h18l-4 6.1H15z" fill="#16180f" opacity="0.7"/><path d="M16.5 24.3h7l-1.6 5.3h-3.8z" fill="#16180f" opacity="0.44"/><circle cx="20" cy="35" r="2.7" fill="#cc4117"/></g></svg>The Growth PMM</span>`}
const CROSS='<svg viewBox="0 0 24 24" width="52%" height="52%" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const TICK='<svg viewBox="0 0 24 24" width="60%" height="60%" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
// Shrink a block's font size until it fits its box (keeps long titles inside the frame).
// Tolerance of a quarter line: tight display line-heights let descenders poke past the box.
function fit(el,min){let s=parseFloat(getComputedStyle(el).fontSize);const over=()=>el.scrollHeight>el.clientHeight+s*0.25||el.scrollWidth>el.clientWidth+2;while(over()&&s>min){s-=2;el.style.fontSize=s+'px'}}
