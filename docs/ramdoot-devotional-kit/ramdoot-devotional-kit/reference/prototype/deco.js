// Respectful abstract placeholders for devotional imagery (replace with real darshan photos / commissioned art).
const GOLD='#E9C77B';
function garland(w,y,n,amp){let s='';for(let k=0;k<n;k++){const t=k/(n-1);const x=t*w;const yy=y+Math.sin(t*Math.PI)*amp;s+=`<circle cx="${x}" cy="${yy}" r="${w/n*0.55}" fill="${k%2?'#F6B13C':'#E8741E'}"/>`}return s}
function arch(w,h,col){return `<path d="M${w*0.12} ${h} V${h*0.42} Q${w*0.12} ${h*0.08} ${w*0.5} ${h*0.06} Q${w*0.88} ${h*0.08} ${w*0.88} ${h*0.42} V${h}" fill="none" stroke="${col}" stroke-width="${w*0.012}"/>
<path d="M${w*0.16} ${h} V${h*0.44} Q${w*0.16} ${h*0.13} ${w*0.5} ${h*0.11} Q${w*0.84} ${h*0.13} ${w*0.84} ${h*0.44} V${h}" fill="none" stroke="${col}" stroke-opacity=".5" stroke-width="${w*0.004}"/>`}
function gada(cx,cy,s,col){return `<g transform="translate(${cx} ${cy}) scale(${s})"><rect x="-3" y="-10" width="6" height="70" rx="3" fill="${col}"/><circle cx="0" cy="-30" r="24" fill="${col}"/><g stroke="#8a4a10" stroke-opacity=".5" stroke-width="2"><path d="M-24 -30 H24 M0 -54 V-6 M-17 -47 L17 -13 M17 -47 L-17 -13"/></g><circle cx="0" cy="-58" r="5" fill="${col}"/><rect x="-6" y="56" width="12" height="8" rx="2" fill="${col}"/></g>`}
function flag(x,y,s){return `<g transform="translate(${x} ${y}) scale(${s})"><rect x="0" y="0" width="3" height="80" fill="#5a3a20"/><path d="M3 2 L52 16 L3 32 Z" fill="#F28C28"/><path d="M3 2 L52 16 L3 18 Z" fill="#F6B13C" opacity=".6"/></g>`}
function halo(cx,cy,r,txt,fs){return `<circle cx="${cx}" cy="${cy}" r="${r*1.5}" fill="url(#hg)"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${GOLD}" stroke-width="${r*0.06}"/><circle cx="${cx}" cy="${cy}" r="${r*0.82}" fill="none" stroke="${GOLD}" stroke-opacity=".45" stroke-width="${r*0.03}" stroke-dasharray="${r*0.12} ${r*0.08}"/>${txt?`<text x="${cx}" y="${cy+fs*0.35}" text-anchor="middle" font-family="Tiro" font-size="${fs}" fill="#FFE7B8">${txt}</text>`:''}`}
const DEFS=`<defs><radialGradient id="hg"><stop offset="0" stop-color="#FFD27A" stop-opacity=".55"/><stop offset="1" stop-color="#FFD27A" stop-opacity="0"/></radialGradient>
<radialGradient id="bgw" cx="50%" cy="45%" r="70%"><stop offset="0" stop-color="#C2461A"/><stop offset=".55" stop-color="#6E1E14"/><stop offset="1" stop-color="#2E1609"/></radialGradient>
<linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6B13C"/><stop offset=".55" stop-color="#D9531E"/><stop offset="1" stop-color="#6E1E14"/></linearGradient></defs>`;
const ART={
 darshan:(w,h)=>`${DEFS}<rect width="${w}" height="${h}" fill="url(#bgw)"/>${arch(w,h,GOLD)}${garland(w*0.7,h*0.16,22,h*0.08).replace(/<circle cx="/g,`<circle transform="translate(${w*0.15} 0)" cx="`)}
  ${halo(w*0.5,h*0.5,h*0.24,'',0)}${gada(w*0.5,h*0.5,h/260,'#F6C35A')}
  ${NOTEXT?'':`<text x="${w*0.5}" y="${h*0.86}" text-anchor="middle" font-family="Tiro" font-size="${h*0.07}" fill="#FFE7B8">॥ श्री हनुमते नमः ॥</text>`}`,
 darbar:(w,H)=>{const h=Math.min(H,w*0.78);const oy=(H-h)/2;return `<g transform="translate(0 ${oy})">${DEFS}<rect y="${-oy}" width="${w}" height="${H}" fill="url(#bgw)"/>${arch(w,h,GOLD)}
  <rect x="${w*0.2}" y="${h*0.72}" width="${w*0.6}" height="${h*0.06}" rx="6" fill="#C8962E"/><rect x="${w*0.17}" y="${h*0.78}" width="${w*0.66}" height="${h*0.05}" rx="6" fill="#9a6b1f"/>
  ${halo(w*0.43,h*0.42,h*0.13,'श्री राम',h*0.045)}${halo(w*0.57,h*0.42,h*0.12,'सीता जी',h*0.042)}${halo(w*0.29,h*0.47,h*0.11,'लक्ष्मण जी',h*0.036)}${halo(w*0.70,h*0.6,h*0.09,'हनुमान जी',h*0.032)}
  <text x="${w*0.5}" y="${h*0.93}" text-anchor="middle" font-family="Tiro" font-size="${h*0.06}" fill="#FFE7B8">॥ श्री राम दरबार ॥</text></g>`},
 temple:(w,h)=>`${DEFS}<rect width="${w}" height="${h}" fill="url(#dusk)"/><circle cx="${w*0.75}" cy="${h*0.3}" r="${h*0.12}" fill="#FFE2A3" opacity=".8"/>
  <path d="M${w*0.3} ${h*0.8} L${w*0.3} ${h*0.55} L${w*0.36} ${h*0.5} L${w*0.42} ${h*0.24} L${w*0.48} ${h*0.5} L${w*0.54} ${h*0.55} L${w*0.54} ${h*0.8} Z" fill="#3a1a0e"/><path d="M${w*0.2} ${h*0.8} V${h*0.62} H${w*0.66} V${h*0.8}Z" fill="#4a210f"/>${flag(w*0.42,h*0.08,h/320)}
  <rect y="${h*0.8}" width="${w}" height="${h*0.2}" fill="#2a3e5c"/><path d="M0 ${h*0.86} Q${w*0.25} ${h*0.83} ${w*0.5} ${h*0.86} T${w} ${h*0.86}" stroke="#F6B13C" stroke-opacity=".5" stroke-width="3" fill="none"/>`,
 diya:(w,h)=>`${DEFS}<rect width="${w}" height="${h}" fill="#2E1609"/><circle cx="${w/2}" cy="${h*0.48}" r="${h*0.36}" fill="url(#hg)"/>
  <path d="M${w*0.32} ${h*0.66} Q${w/2} ${h*0.86} ${w*0.68} ${h*0.66} Z" fill="#C8962E"/><ellipse cx="${w/2}" cy="${h*0.66}" rx="${w*0.18}" ry="${h*0.04}" fill="#E9C77B"/>
  <path d="M${w/2} ${h*0.28} Q${w*0.56} ${h*0.46} ${w/2} ${h*0.62} Q${w*0.44} ${h*0.46} ${w/2} ${h*0.28}Z" fill="#F6B13C"/><path d="M${w/2} ${h*0.4} Q${w*0.53} ${h*0.5} ${w/2} ${h*0.6} Q${w*0.47} ${h*0.5} ${w/2} ${h*0.4}Z" fill="#FFF1C9"/>`,
 sangam:(w,h)=>`${DEFS}<rect width="${w}" height="${h}" fill="url(#dusk)"/><circle cx="${w*0.5}" cy="${h*0.5}" r="${h*0.14}" fill="#FFE2A3"/>
  <rect y="${h*0.55}" width="${w}" height="${h*0.45}" fill="#3a5f86"/><rect y="${h*0.55}" width="${w*0.45}" height="${h*0.45}" fill="#6f8fa8" opacity=".55"/>
  ${[0,1,2,3].map(k=>`<path d="M${w*0.1+k*w*0.2} ${h*0.7} q${w*0.04} -${h*0.03} ${w*0.08} 0" stroke="#fff" stroke-opacity=".5" stroke-width="3" fill="none"/>`).join('')}
  <path d="M${w*0.62} ${h*0.68} h${w*0.12} l-${w*0.02} ${h*0.04} h-${w*0.08}z" fill="#2E1609"/>${flag(w*0.67,h*0.46,h/420)}`,
 book:(w,h)=>`${DEFS}<rect width="${w}" height="${h}" fill="url(#bgw)"/><circle cx="${w/2}" cy="${h/2}" r="${h*0.4}" fill="url(#hg)"/>
  <path d="M${w*0.22} ${h*0.3} Q${w*0.36} ${h*0.24} ${w*0.5} ${h*0.32} Q${w*0.64} ${h*0.24} ${w*0.78} ${h*0.3} V${h*0.74} Q${w*0.64} ${h*0.68} ${w*0.5} ${h*0.76} Q${w*0.36} ${h*0.68} ${w*0.22} ${h*0.74}Z" fill="#FBF4E8"/>
  <path d="M${w/2} ${h*0.32} V${h*0.76}" stroke="#C8962E" stroke-width="3"/>${[0,1,2,3,4].map(k=>`<path d="M${w*0.27} ${h*(0.38+k*0.07)} H${w*0.45} M${w*0.55} ${h*(0.38+k*0.07)} H${w*0.73}" stroke="#D9531E" stroke-opacity=".45" stroke-width="3"/>`).join('')}
  <text x="${w/2}" y="${h*0.2}" text-anchor="middle" font-family="Tiro" font-size="${h*0.08}" fill="#FFE7B8">श्री हनुमान चालीसा</text>`,
};
let NOTEXT=false;
document.querySelectorAll('[data-art]').forEach(el=>{ NOTEXT=!!el.dataset.notext;
 const r=el.getBoundingClientRect(); const w=Math.round(r.width)||400, h=Math.round(r.height)||300;
 el.classList.add('art');
 el.insertAdjacentHTML('afterbegin',`<svg class="a" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice">${(ART[el.dataset.art]||ART.darshan)(w,h)}</svg>`);
 if(el.dataset.cap!=='0') el.insertAdjacentHTML('beforeend',`<span class="cap">${el.dataset.cap||'प्रतिनिधि चित्र · यहाँ असली दर्शन फ़ोटो / कलाकृति'}</span>`);
});
