# Lakeus Disc Golf — Uusi verkkosivusto (Vaihe 1: Etusivu & Uutiset)

Oma GitHub Pages -repositorio Lakeus Disc Golf ry:n (Ilmajoki / Ahonkylä Disc Golf) verkkosivustolle. Toteutettu `SITE_SPEC.md` v2.0:n mukaisesti.

## Rakenne (Vaihe 1)

- `index.html` — **Etusivu** (ratatilanne `Lähde: frisbeegolfradat.fi`, "Tänään"-sää + päivitysaika piiloutuvana, botilta tuleva rataennätys, 3–4 uusinta uutista/viikkariraporttia, ryhmäsuodatettava kilpailukalenteri `koti`/`isot`/`pdga`/`viikkarit`, kävijäkooste + viikkokaavio, muokkaamattomat väyläisäntien logot, jäsenyysnosto).
- `uutiset/index.html` — **Uutiset & viikkokisaraportit** (koko arkisto, tyyppi- ja vuosisuodatus, sanahaku, viikkariraporttien top 3 -luokkapallit, monikuvagalleriat + lightbox, tuki päiväämättömille vanhoille uutisille).
- `etusivu/index.html` ja `valikko/uutiset/index.html` — staattiset HTML-ohjaukset vanhoista Google Sites -poluista.
- `assets/js/api.js` — kytketty suoraan julkaistuun `LakeusSiteData` Apps Script Web App -rajapintaan (strict `textContent`, vain `https://`-linkit, 3 min `sessionStorage`-välimuisti, vikasietoinen fallback).

## Esikatselu GitHub Pagesissa

1. Luo uusi GitHub-repositorio (esim. `JKeskinen/lakeusdiscgolf-site`) — **ei** `DiscordBot`-repoon.
2. Puske tämän kansion sisältö `main`-haaran juureen.
3. Ota GitHubissa käyttöön **Settings → Pages → Deploy from a branch (`main` / `/ (root)`)**.
4. Esikatselu aukeaa osoitteeseen `https://jkeskinen.github.io/lakeusdiscgolf-site/` ilman että nykyinen Google Sites -sivusto muuttuu.

## 25 vanhan uutisen (2022–2026) tuonti

`/uutiset/`-sivu lukee uutiset suoraan `LakeusSiteData`-taulukon `Raportit`-välilehdeltä (sarakkeet `teksti` ja `kuvat` `|`-eroteltuna) ja tukee lisäksi valinnaista staattista `data/uutiset-arkisto.json`-tiedostoa (duplikaatit karsitaan `id`:llä, live Sheet voittaa). Kun vanhan `uutiset.html`-luonnoksen 25 uutista siirretään `Raportit`-välilehdelle tai `data/uutiset-arkisto.json`-tiedostoon, ne näkyvät heti arkistossa ja vuosisuodatuksessa.
