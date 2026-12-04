document.documentElement.classList.add('js');

// Onglets des programmes
const tabs = document.querySelectorAll('.tab');
const panels = document.querySelectorAll('.panel');
tabs.forEach(tab => tab.addEventListener('click', () => {
  tabs.forEach(t => {
    const on = t === tab;
    t.classList.toggle('active', on);
    t.setAttribute('aria-selected', on);
  });
  panels.forEach(p => {
    const on = p.id === tab.getAttribute('aria-controls');
    p.classList.toggle('active', on);
    p.hidden = !on;
  });
}));

// La séance se dessine au défilement
const io = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  });
}, { threshold: 0.3 });
document.querySelectorAll('.seg').forEach(s => io.observe(s));

// Photo du coach : cadre de remplacement si l'image est absente
const portrait = document.querySelector('.portrait');
const img = portrait.querySelector('img');
const noImg = () => portrait.classList.add('no-img');
img.addEventListener('error', noImg);
if (img.complete && img.naturalWidth === 0 && img.currentSrc) noImg();

// Formulaire (démo, envoi par Web3Forms)
const form = document.getElementById('resa');
const msg = document.getElementById('msg');

form.addEventListener('submit', async e => {
  e.preventDefault();
  let ok = true;
  [...form.elements].forEach(el => {
    if (el.name && el.type !== 'hidden' && el.type !== 'checkbox') {
      const bad = !el.checkValidity();
      el.classList.toggle('error', bad);
      if (bad) ok = false;
    }
  });
  msg.classList.toggle('error', !ok);
  if (!ok) { msg.textContent = 'Merci de compléter les champs en rouge.'; return; }
  const nom = form.elements.nom.value;
  const done = text => { msg.textContent = text; form.reset(); };
  if (form.elements.access_key.value === 'VOTRE_CLE_ICI') {
    done(`Merci ${nom}, votre demande est bien reçue. (Démo : envoi non activé.)`);
    return;
  }
  const btn = form.querySelector('button');
  btn.disabled = true;
  msg.textContent = 'Envoi en cours…';
  try {
    const res = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form)))
    });
    const data = await res.json();
    if (!data.success) throw new Error();
    done(`Merci ${nom}, votre demande est bien envoyée. Je vous réponds sous 24 heures.`);
  } catch (err) {
    msg.classList.add('error');
    msg.textContent = 'L’envoi a échoué. Réessayez dans quelques instants.';
  }
  btn.disabled = false;
});

// Menu mobile
const navBar = document.querySelector('.nav');
const burger = document.querySelector('.burger');
const closeMenu = () => { navBar.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-label', 'Ouvrir le menu'); };
burger.addEventListener('click', () => {
  const open = navBar.classList.toggle('open');
  burger.setAttribute('aria-expanded', open);
  burger.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
});
navBar.querySelectorAll('nav a').forEach(a => a.addEventListener('click', closeMenu));

// Créneaux de la semaine (démo : les créneaux complets sont simulés)
const slotsEl = document.getElementById('slots');
const picked = document.getElementById('picked');
const PICK_DEFAULT = picked.textContent;
const TIMES = ['07:00', '12:15', '18:00', '19:30'];
const start = new Date();
for (let i = 1, shown = 0; shown < 6; i++) {
  const d = new Date(start);
  d.setDate(start.getDate() + i);
  if (d.getDay() === 0) continue;
  shown++;
  const label = d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const col = document.createElement('div');
  col.className = 'day';
  col.innerHTML = `<h3>${d.toLocaleDateString('fr-FR', { weekday: 'long' })}</h3><p>${d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}</p>`;
  TIMES.forEach((t, j) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'slot';
    b.textContent = t;
    if ((d.getDate() + j * 3) % 4 === 0) {
      b.disabled = true;
      b.classList.add('full');
      b.setAttribute('aria-label', `${label} à ${t}, complet`);
    } else {
      b.setAttribute('aria-label', `${label} à ${t}`);
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => {
        slotsEl.querySelectorAll('.chosen').forEach(x => { x.classList.remove('chosen'); x.setAttribute('aria-pressed', 'false'); });
        b.classList.add('chosen');
        b.setAttribute('aria-pressed', 'true');
        form.elements.creneau.value = `${label} à ${t}`;
        picked.textContent = `Créneau choisi : ${label} à ${t}`;
        picked.classList.add('ok');
        document.getElementById('contact').scrollIntoView({ behavior: 'smooth' });
      });
    }
    col.appendChild(b);
  });
  slotsEl.appendChild(col);
}
form.addEventListener('reset', () => {
  slotsEl.querySelectorAll('.chosen').forEach(x => { x.classList.remove('chosen'); x.setAttribute('aria-pressed', 'false'); });
  form.elements.creneau.value = '';
  picked.textContent = PICK_DEFAULT;
  picked.classList.remove('ok');
});

// ===== Effets avancés =====
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(pointer: fine)').matches;

// Barre de progression de lecture
const progress = document.querySelector('.progress');
const onProgress = () => {
  const h = document.documentElement.scrollHeight - innerHeight;
  progress.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`;
};
onProgress();
addEventListener('scroll', onProgress, { passive: true });
addEventListener('resize', onProgress);

// Prochain créneau libre, affiché dans l'accueil
const firstFree = slotsEl.querySelector('.slot:not(.full)');
if (firstFree) {
  const ns = document.getElementById('next-slot');
  ns.querySelector('span:last-child').textContent = `Prochain créneau libre : ${firstFree.getAttribute('aria-label')}`;
  ns.hidden = false;
}

// Chronomètre de la séance, synchronisé avec les barres
const chrono = document.getElementById('chrono');
chrono.textContent = '0';
const chronoIO = new IntersectionObserver(entries => {
  if (!entries[0].isIntersecting) return;
  chronoIO.disconnect();
  const t0 = performance.now(), dur = reduceMotion ? 0 : 1950;
  const tick = now => {
    const p = dur ? Math.min((now - t0) / dur, 1) : 1;
    chrono.textContent = Math.round(60 * p);
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}, { threshold: 0.3 });
chronoIO.observe(document.querySelector('.timeline'));

// Simulateur : quelle formule coûte le moins cher selon le nombre de séances
const PLANS = [
  { id: 'plan-unite', name: 'Séance à l’unité', cost: n => 50 * n },
  { id: 'plan-pack', name: 'Pack 10 séances', cost: n => Math.max(45 * n, 450 / 4) },
  { id: 'plan-suivi', name: 'Suivi mensuel', cost: n => 170 + 40 * Math.max(0, n - 4) }
];
const range = document.getElementById('sessions');
const simN = document.getElementById('sim-n');
const simOut = document.getElementById('sim-out');
const euro = v => v.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 });
function simulate() {
  const n = +range.value;
  simN.textContent = n;
  const costs = PLANS.map(p => p.cost(n));
  const min = Math.min(...costs), max = Math.max(...costs), best = costs.indexOf(min);
  PLANS.forEach((p, i) => {
    const row = document.querySelector(`[data-plan="${p.id}"]`);
    row.classList.toggle('best', i === best);
    row.querySelector('i').style.transform = `scaleX(${costs[i] / max})`;
    row.querySelector('b').textContent = euro(costs[i]);
    document.getElementById(p.id).classList.toggle('best', i === best);
  });
  simOut.textContent = `Pour ${n} séance${n > 1 ? 's' : ''} par mois, la formule la plus avantageuse est « ${PLANS[best].name} » : ${euro(min)} par mois, soit ${euro(min / n)} la séance.`;
}
range.addEventListener('input', simulate);
simulate();

// Cartes de tarifs en relief et bouton « aimanté » (souris uniquement)
if (finePointer && !reduceMotion) {
  document.querySelectorAll('.plan').forEach(card => {
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `perspective(800px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg) translateY(-4px)`;
    });
    card.addEventListener('pointerleave', () => { card.style.transform = ''; });
  });
  document.querySelectorAll('.magnetic').forEach(btn => {
    btn.addEventListener('pointermove', e => {
      const r = btn.getBoundingClientRect();
      btn.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px, ${(e.clientY - r.top - r.height / 2) * 0.35}px)`;
    });
    btn.addEventListener('pointerleave', () => { btn.style.transform = ''; });
  });
}

// Carrousel des avis
const track = document.querySelector('.quotes');
document.querySelectorAll('.slider-ctl button').forEach(b => b.addEventListener('click', () => {
  const step = track.querySelector('blockquote').offsetWidth + 24;
  track.scrollBy({ left: b.classList.contains('next') ? step : -step, behavior: reduceMotion ? 'auto' : 'smooth' });
}));

// Apparition des titres et des blocs au défilement
const rvIO = new IntersectionObserver(entries => entries.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); rvIO.unobserve(e.target); }
}), { threshold: 0.15 });
document.querySelectorAll('main section:not(.hero) h2, .plans, .sim, .about, .faq, .quotes').forEach(el => { el.classList.add('rv'); rvIO.observe(el); });
