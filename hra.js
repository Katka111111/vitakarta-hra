let aktualniOtazky = [];
let zbyvajiciSlova = [];
let umisteni = {};
let vybraneSlovoId = null;
let vyhodnoceno = false;

function zamichej(pole) {
  const vysledek = [...pole];
  for (let i = vysledek.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [vysledek[i], vysledek[j]] = [vysledek[j], vysledek[i]];
  }
  return vysledek;
}

function vyberNahodnychOtazek(pocet) {
  return zamichej(OTAZKY).slice(0, pocet);
}

function noveKolo() {
  vyhodnoceno = false;
  aktualniOtazky = vyberNahodnychOtazek(5);
  umisteni = {};
  aktualniOtazky.forEach((_, index) => { umisteni[index] = null; });

  zbyvajiciSlova = zamichej(aktualniOtazky.map((otazka, index) => ({
    id: 'slovo-' + index,
    text: otazka.odpoved,
    umisteno: false
  })));
  vybraneSlovoId = null;

  vykresliVety();
  vykresliBanku();

  document.getElementById('zprava').textContent = '';
  document.getElementById('vysledek').hidden = true;
  document.getElementById('pohar').hidden = true;
  document.getElementById('btn-vyhodnotit').hidden = false;
  document.getElementById('btn-znovu').hidden = true;
}

function vykresliVety() {
  const kontejner = document.getElementById('vety');
  kontejner.innerHTML = '';
  aktualniOtazky.forEach((otazka, index) => {
    const [pred, za] = otazka.veta.split('___');
    const odstavec = document.createElement('p');
    odstavec.className = 'veta';

    odstavec.append(document.createTextNode(pred));

    const mezera = document.createElement('span');
    mezera.className = 'mezera';
    mezera.dataset.index = String(index);
    mezera.setAttribute('role', 'button');
    mezera.setAttribute('aria-label', 'Prázdné místo č. ' + (index + 1));
    mezera.addEventListener('click', () => kliknutiNaMezeru(index));
    mezera.addEventListener('dragover', (e) => e.preventDefault());
    mezera.addEventListener('drop', (e) => {
      e.preventDefault();
      const idSlova = e.dataTransfer.getData('text/plain');
      umistiSlovoDoMezery(idSlova, index);
    });
    odstavec.appendChild(mezera);

    odstavec.append(document.createTextNode(za));
    kontejner.appendChild(odstavec);
  });
}

function vykresliBanku() {
  const banka = document.getElementById('banka');
  banka.innerHTML = '';
  zbyvajiciSlova.forEach((slovo) => {
    if (slovo.umisteno) return;
    const dlazdice = document.createElement('div');
    dlazdice.className = 'slovo';
    if (slovo.id === vybraneSlovoId) dlazdice.classList.add('vybrane');
    dlazdice.textContent = slovo.text;
    dlazdice.draggable = true;
    dlazdice.dataset.id = slovo.id;
    dlazdice.addEventListener('click', () => kliknutiNaSlovo(slovo.id));
    dlazdice.addEventListener('dragstart', (e) => {
      e.dataTransfer.setData('text/plain', slovo.id);
    });
    banka.appendChild(dlazdice);
  });
}

function kliknutiNaSlovo(id) {
  if (vyhodnoceno) return;
  vybraneSlovoId = vybraneSlovoId === id ? null : id;
  vykresliBanku();
}

function kliknutiNaMezeru(index) {
  if (vyhodnoceno) return;
  if (umisteni[index]) {
    vratSlovoZMezery(index);
    return;
  }
  if (vybraneSlovoId) {
    umistiSlovoDoMezery(vybraneSlovoId, index);
  }
}

function umistiSlovoDoMezery(idSlova, index) {
  if (vyhodnoceno) return;
  const slovo = zbyvajiciSlova.find((s) => s.id === idSlova);
  if (!slovo || slovo.umisteno) return;

  if (umisteni[index]) {
    vratSlovoZMezery(index);
  }

  slovo.umisteno = true;
  umisteni[index] = slovo.id;
  vybraneSlovoId = null;

  vykresliBanku();
  vykresliMezeru(index);
}

function vratSlovoZMezery(index) {
  const idSlova = umisteni[index];
  if (!idSlova) return;
  const slovo = zbyvajiciSlova.find((s) => s.id === idSlova);
  if (slovo) slovo.umisteno = false;
  umisteni[index] = null;

  vykresliBanku();
  vykresliMezeru(index);
}

function vykresliMezeru(index) {
  const mezera = document.querySelector('.mezera[data-index="' + index + '"]');
  if (!mezera) return;
  const idSlova = umisteni[index];
  if (idSlova) {
    const slovo = zbyvajiciSlova.find((s) => s.id === idSlova);
    mezera.textContent = slovo ? slovo.text : '';
    mezera.classList.add('vyplnena');
  } else {
    mezera.textContent = '';
    mezera.classList.remove('vyplnena');
  }
}

function vyhodnotitKolo() {
  const vsechnyVyplnene = aktualniOtazky.every((_, index) => umisteni[index]);
  if (!vsechnyVyplnene) {
    document.getElementById('zprava').textContent = 'Nejdřív doplň všechna prázdná místa.';
    return;
  }

  vyhodnoceno = true;
  document.getElementById('zprava').textContent = '';

  let spravneCelkem = 0;
  aktualniOtazky.forEach((otazka, index) => {
    const idSlova = umisteni[index];
    const slovo = zbyvajiciSlova.find((s) => s.id === idSlova);
    const mezera = document.querySelector('.mezera[data-index="' + index + '"]');
    const jeSpravne = slovo && slovo.text === otazka.odpoved;

    if (jeSpravne) {
      spravneCelkem++;
      mezera.classList.add('spravne');
    } else {
      mezera.classList.add('spatne');
      const napoveda = document.createElement('span');
      napoveda.className = 'napoveda-spravne';
      napoveda.textContent = ' (správně: ' + otazka.odpoved + ')';
      mezera.after(napoveda);
    }
  });

  zobrazVysledek(spravneCelkem);

  document.getElementById('btn-vyhodnotit').hidden = true;
  document.getElementById('btn-znovu').hidden = false;
}

function zobrazVysledek(pocetSpravnych) {
  const vysledek = document.getElementById('vysledek');
  vysledek.hidden = false;

  const hvezdyKontejner = document.getElementById('hvezdy');
  hvezdyKontejner.innerHTML = '';
  for (let i = 1; i <= 5; i++) {
    const hvezda = document.createElement('span');
    hvezda.className = 'hvezda' + (i <= pocetSpravnych ? ' plna' : '');
    hvezda.textContent = i <= pocetSpravnych ? '★' : '☆';
    hvezdyKontejner.appendChild(hvezda);
  }

  const hodnoceniText = document.getElementById('hodnoceni-text');
  hodnoceniText.textContent = pocetSpravnych + ' z 5 správně';

  const pohar = document.getElementById('pohar');
  pohar.hidden = pocetSpravnych !== 5;
}

document.getElementById('btn-vyhodnotit').addEventListener('click', vyhodnotitKolo);
document.getElementById('btn-znovu').addEventListener('click', noveKolo);

noveKolo();
