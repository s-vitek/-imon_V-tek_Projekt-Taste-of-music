// prvky stránky
const formular = document.getElementById("formular");
const hledani = document.getElementById("hledani");
const zprava = document.getElementById("zprava");
const audio = document.getElementById("audio");
const pozadi = document.getElementById("pozadi");

let hrajeId = null;   // číslo písničky, která právě hraje

// playlist a historii načteme z paměti prohlížeče
// když tam ještě nic není, začneme s prázdným seznamem
let playlist = JSON.parse(localStorage.getItem("mujPlaylist")) || [];
let historie = JSON.parse(localStorage.getItem("historie")) || [];



function hledej(text) {
  zprava.textContent = "Hledám…";
  pridejDoHistorie(text);

  const script = document.createElement("script");
  script.src = "https://itunes.apple.com/search?media=music&entity=song&country=CZ&limit=20"
    + "&callback=zobrazVysledky&term=" + encodeURIComponent(text); // encodeURIComponent upraví mezery a háčky, aby mohly být v adrese

  script.onload = () => script.remove();
  script.onerror = () => {
    zprava.textContent = "Hledání se nepovedlo, zkus to znovu.";
  };

  document.body.append(script);
}

// zavolá odpověď z API
function zobrazVysledky(data) {
  zprava.textContent = "Nalezeno písniček: " + data.results.length;
  vykresliSeznam("vysledky", data.results, "+", pridejDoPlaylistu);
}


// vytvoří jeden prvek stránky a vloží do něj text
function vytvorPrvek(znacka, text) {
  const prvek = document.createElement(znacka);
  prvek.textContent = text;
  return prvek;
}

// vypíše písničky pod sebe
function vykresliSeznam(idSeznamu, pisnicky, znak, akce) {
  const seznam = document.getElementById(idSeznamu);
  seznam.innerHTML = "";   // smaže starý obsah

  for (const pisnicka of pisnicky) {
    const obal = document.createElement("img");
    obal.src = pisnicka.artworkUrl100;
    obal.alt = "";

    const info = document.createElement("div");
    info.className = "info";
    info.append(
      vytvorPrvek("strong", pisnicka.trackName),
      vytvorPrvek("span", pisnicka.artistName)
    );

    const tlacitkoHrat = vytvorPrvek("button", "▶");
    tlacitkoHrat.title = "Přehrát ukázku";
    tlacitkoHrat.onclick = () => prehraj(pisnicka);

    const tlacitkoPlaylist = vytvorPrvek("button", znak);
    tlacitkoPlaylist.title = "Přidat nebo odebrat";
    tlacitkoPlaylist.onclick = () => akce(pisnicka);

    const radek = document.createElement("div");
    radek.className = "pisnicka";
    radek.dataset.id = pisnicka.trackId;
    radek.append(obal, info, tlacitkoHrat, tlacitkoPlaylist);
    seznam.append(radek);
  }

  oznacHrajici();
}


function prehraj(pisnicka) {
  document.getElementById("prehravac").hidden = false;
  document.getElementById("prave-hraje").textContent =
    pisnicka.artistName + " – " + pisnicka.trackName;
  audio.src = pisnicka.previewUrl;   // adresa krátké ukázky
  audio.play();

  // obal písničky na pozadí stránky, rozmazání je ve style.css
  pozadi.style.backgroundImage = `url("${pisnicka.artworkUrl100}")`;
  pozadi.classList.add("zobrazeno");

  hrajeId = pisnicka.trackId;
  oznacHrajici();
}

function oznacHrajici() {
  for (const radek of document.querySelectorAll(".pisnicka")) {
    radek.classList.toggle("hraje", radek.dataset.id === String(hrajeId));
  }
}

// po skončení ukázky barevné označení zmizí
audio.onended = () => {
  hrajeId = null;
  oznacHrajici();
};


function pridejDoPlaylistu(pisnicka) {
  const uzTamJe = playlist.some(p => p.trackId === pisnicka.trackId);
  if (!uzTamJe) {
    playlist.push(pisnicka);
    ulozPlaylist();
  }
}

function odeberZPlaylistu(pisnicka) {
  playlist = playlist.filter(p => p.trackId !== pisnicka.trackId);
  ulozPlaylist();
}

function ulozPlaylist() {
  localStorage.setItem("mujPlaylist", JSON.stringify(playlist));
  vykresliPlaylist();
}

function vykresliPlaylist() {
  document.getElementById("pocet").textContent = playlist.length;
  vykresliSeznam("playlist", playlist, "✕", odeberZPlaylistu);
}


function pridejDoHistorie(text) {
  historie = historie.filter(h => h !== text);   // odstraní stejný starší záznam
  historie.unshift(text);                        // přidá nový na začátek
  historie = historie.slice(0, 6);               // nechá jen 6 posledních
  localStorage.setItem("historie", JSON.stringify(historie));
  vykresliHistorii();
}

function vykresliHistorii() {
  const prvek = document.getElementById("historie");
  prvek.innerHTML = "";

  for (const text of historie) {
    const tlacitko = vytvorPrvek("button", text);
    tlacitko.onclick = () => hledej(text);
    prvek.append(tlacitko);
  }

  // tlačítko na smazání se ukáže, jen když je co mazat
  if (historie.length > 0) {
    const smazat = vytvorPrvek("button", "✕ Smazat historii");
    smazat.onclick = smazHistorii;
    prvek.append(smazat);
  }
}

function smazHistorii() {
  historie = [];
  localStorage.removeItem("historie");
  vykresliHistorii();
}


formular.onsubmit = udalost => {
  udalost.preventDefault();
  hledej(hledani.value);
};

vykresliPlaylist();
vykresliHistorii();