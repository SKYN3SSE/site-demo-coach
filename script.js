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
