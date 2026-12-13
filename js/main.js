/* ====== Datos que cambiar ====== */
const CONFIG = {
  fecha: '2027-04-10T00:00:00+01:00',
  whatsapp: '34601168923',            // teléfono que recibe las confirmaciones (con prefijo, sin +)
  novios: 'Luz y Diego'
};

/* ====== Textos del script en cada idioma (el de la página lo marca <html lang>) ====== */
const TEXTOS = {
  es: {
    invitacionPara: 'Invitación para ', copiar: 'Copiar', copiado: 'Copiado', aMano: 'Cópialo a mano',
    sinNombre: '(sin nombre)', titulo: 'Confirmación boda ', nombre: 'Nombre: ', asistencia: 'Asistencia: ',
    personas: 'Personas: ', guagua: 'Guagua a la finca: ', sinIndicar: 'sin indicar', notas: 'Notas: '
  },
  en: {
    invitacionPara: 'Invitation for ', copiar: 'Copy', copiado: 'Copied', aMano: 'Please copy it manually',
    sinNombre: '(no name)', titulo: 'Wedding RSVP ', novios: 'Luz & Diego', nombre: 'Name: ', asistencia: 'Attending: ',
    personas: 'Guests: ', guagua: 'Shuttle bus to the venue: ', sinIndicar: 'not specified', notas: 'Notes: '
  }
};
const T = TEXTOS[document.documentElement.lang] || TEXTOS.es;

/* ====== Destinatario: luzydiego.eu/?para=Ana%20y%20Pedro (en inglés también vale /en/?to=Anna%20and%20Peter) ====== */
const query = new URLSearchParams(location.search);
const guest = (query.get('para') || query.get('to') || '').replace(/\s+/g, ' ').trim().slice(0, 60);
if (guest) {
  for (const id of ['to-env', 'to-hero']) {
    const el = document.getElementById(id);
    el.querySelector('b').textContent = guest;   // textContent: el texto nunca se interpreta como HTML
    el.hidden = false;
  }
  document.body.classList.add('has-guest');
  document.getElementById('f-name').value = guest;   // se puede cambiar antes de confirmar
  document.title = T.invitacionPara + guest + ' · Luz & Diego';
}

/* ====== Sobre ====== */
const body = document.body;
const scene = document.getElementById('scene');
const env = document.getElementById('envelope');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let busy = false;
function openEnvelope(){
  if (busy || body.classList.contains('opened')) return;
  busy = true;
  scene.classList.add('busy');
  let done = false;
  const finish = () => { if (done) return; done = true; body.classList.remove('closed'); body.classList.add('opened'); window.scrollTo(0,0); busy = false; };
  if (reduce) { finish(); return; }
  /* cada paso espera a que termine el anterior (no a un reloj fijo), así no se descuadra si el ordenador va lento */
  const flap = env.querySelector('.e-flap');
  const onFlap = e => {
    if (e.target !== flap || e.animationName !== 'flapOpen') return;
    flap.removeEventListener('animationend', onFlap);
    // estado fijo "abierto" (el mismo del que parte el cierre): ya no depende de que la animación se quede congelada en su final
    env.className = 'envelope s1 open flap-back';
    requestAnimationFrame(() => requestAnimationFrame(() => env.classList.add('s3')));   // sale la tarjeta
    setTimeout(finish, 2300);
  };
  flap.addEventListener('animationend', onFlap);
  env.classList.add('s1');                                   // el lacre se despega
  setTimeout(() => env.classList.add('s2'), 380);            // la solapa se abre (y pasa detrás a mitad de giro)
  setTimeout(() => { if (!env.classList.contains('open')) { env.className = 'envelope s1 open flap-back s3'; } finish(); }, 6000);   // por si el navegador no avisa del final
}
env.addEventListener('click', openEnvelope);
/* cierre: la tarjeta vuelve a entrar, la solapa baja y el lacre se vuelve a sellar */
document.getElementById('replay').addEventListener('click', ()=>{
  if (busy) return;
  busy = true;
  const seal = document.getElementById('seal');
  env.className = 'envelope s1 s3 open slow';
  body.classList.add('reclosing');
  window.scrollTo({top:0, behavior: reduce ? 'auto' : 'smooth'});
  body.classList.remove('opened'); body.classList.add('closed');
  if (reduce) { env.className='envelope'; scene.classList.remove('busy'); body.classList.remove('reclosing'); busy=false; return; }
  setTimeout(()=>env.classList.remove('s3'), 1300);                                        // la tarjeta vuelve a entrar despacio
  setTimeout(()=>{ env.classList.remove('open'); env.classList.add('closing'); }, 3300);   // la solapa baja con calma
  setTimeout(()=>{ env.className='envelope'; seal.classList.add('stamp'); }, 5300);        // el lacre se posa
  setTimeout(()=>{ seal.classList.remove('stamp'); scene.classList.remove('busy'); body.classList.remove('reclosing'); busy=false; }, 6600);
});

/* ====== Cuenta atrás ====== */
const $ = id => document.getElementById(id);
const target = new Date(CONFIG.fecha).getTime();
const pad = n => String(n).padStart(2,'0');
const cd = [$('cd-d'), $('cd-h'), $('cd-m'), $('cd-s')];
const shown = [];
let timer = 0;
function tick(){
  let s = Math.max(0, Math.floor((target - Date.now())/1000));
  const v = [String(Math.floor(s/86400)), pad(Math.floor(s%86400/3600)), pad(Math.floor(s%3600/60)), pad(s%60)];
  for (let i = 0; i < 4; i++) if (v[i] !== shown[i]) { cd[i].textContent = shown[i] = v[i]; }   // solo toca lo que cambia
  if (s > 0) timer = setTimeout(tick, 1000 - Date.now() % 1000 + 20);                            // alineado con el cambio de segundo
}
tick();
/* sin pestaña visible no hace falta contar */
document.addEventListener('visibilitychange', () => {
  clearTimeout(timer);
  if (!document.hidden) tick();
});

/* ====== Copiar (IBAN y código promocional) ====== */
function copyButton(btnId, textId, clean){
  $(btnId).addEventListener('click', async e => {
    const b = e.currentTarget;
    try { await navigator.clipboard.writeText(clean($(textId).textContent)); b.textContent = T.copiado; }
    catch (_) { b.textContent = T.aMano; }
    setTimeout(() => b.textContent = T.copiar, 2200);
  });
}
copyButton('copy', 'iban', s => s.replace(/\s/g,''));
copyButton('copy-promo', 'promo', s => s.trim());

/* ====== Confirmación por WhatsApp ====== */
const form = $('rsvp');
function buildLink(){
  const name = $('f-name').value.trim() || T.sinNombre;
  const att = form.querySelector('input[name=att]:checked').value;
  const lines = [T.titulo + (T.novios || CONFIG.novios), T.nombre + name, T.asistencia + att];
  if ($('f-yes').checked){
    lines.push(T.personas + $('f-guests').value);
    const bus = form.querySelector('input[name=bus]:checked');
    lines.push(T.guagua + (bus ? bus.value : T.sinIndicar));
  }
  $('bus-q').hidden = !$('f-yes').checked;
  const notes = $('f-notes').value.trim();
  if (notes) lines.push(T.notas + notes);
  $('send').href = 'https://wa.me/' + CONFIG.whatsapp + '?text=' + encodeURIComponent(lines.join('\n'));
}
form.addEventListener('input', buildLink);
form.addEventListener('submit', e => e.preventDefault());
buildLink();
