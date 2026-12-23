# Lakeus Disc Golf -sivusto: ohje jatkajalle

Tämä ohje on Claudelle (ja kenelle tahansa kehittäjälle), joka jatkaa seuran uutta sivustoa. Lue se kokonaan ennen ensimmäistä muutosta. Ohje on ajan tasalla 23.12.2026.

- Sivusto: https://jkeskinen.github.io/lakeusdiscgolf-site/ (GitHub Pages, haara `main`, juurikansio)
- Vanha sivusto, yhä käytössä: https://www.lakeusdiscgolf.com (Google Sites)
- Seura: Lakeus Disc Golf ry. Rata: Ahonkylä Disc Golf. Molemmat ovat **Ilmajoella**, eivät Seinäjoella.
- Asiakas ja päättäjä: Juho Keskinen. Kirjoita Juholle suomeksi, lyhyesti ja tulos edellä.

## 1. Säännöt, joista ei poiketa

1. **Vain Juho yhdistää PR:t.** Tee muutos haaraan, avaa PR ja pyydä hyväksyntä. Älä pushaa suoraan `main`-haaraan, koska se julkaisee sivun heti.
2. **Näytä kuvat ennen hyväksyntää.** Kun ulkoasu muuttuu, ota kuvat tietokoneen (1366×768) ja puhelimen (390×844) koossa ja näytä ne mockupin rinnalla. Älä muuta jo hyväksyttyä ulkoasua kysymättä.
3. **Testaa oikeasti.** Aja sivu selaimessa oikealla datalla ja vertaa lukuja lähteeseen. Pelkkä koodin lukeminen ei riitä.
4. **Korjaa kerralla.** Käy läpi kaikki paikat, joihin muutos vaikuttaa, ja korjaa ne samassa PR:ssä. Jatkokorjaukset samaan asiaan menevät samaan haaraan, kunnes PR on yhdistetty.
5. **Erillinen tarkistaja.** Anna valmis työ toiselle agentille tarkistettavaksi ennen kuin kerrot Juholle, että se on valmis.
6. **Väyläisäntien logoja ei muokata:** ei taustan poistoa eikä värimuutoksia. Poikkeuksena valmiit opastekuvat, jotka Gemini teki ja Juho on hyväksynyt.
7. **Domainia ei vaihdeta** ilman Juhon erillistä lupaa. Domainin MX-tietueisiin ei kosketa missään vaiheessa, koska seuran sähköposti kulkee niiden kautta.
8. **Ei henkilötietoja:** ei puhelinnumeroita eikä yksityisiä sähköposteja. Löytökiekoista näytetään vain malli, väri, väylä ja päivä, koska muista kentistä voi vuotaa nimi. Viikkariraporteissa saa näkyä kolmen parhaan nimet. Seuran talous ja budjetti eivät kuulu sivulle.
9. **Älä keksi sisältöä.** Kysy Juholta, jos tieto puuttuu. Ei kehuja eikä mainoslauseita.
10. **Ei vaakasuuntaista vieritystä** missään koossa. Pystyvieritys on hyvä.
11. Viikon lyhenne on **vko** (esim. "vko 25").

## 2. Aloita näin Juhon koneella

Paikallinen kopio `C:\Users\juhok\Documents\OmaKoodaus\metrixDiscordBot\lakeusdiscgolf-site` on vanhentunut, ja siinä on yksi tallentamaton muutos tiedostossa `index.html`: automaattinen muotoilu ja ylätunnisteen teksti "Lakeus Disc Golf" poistettuna logon vierestä. Kysy Juholta, haluaako hän tekstin pois kaikilta sivuilta. Tee sitten:

```
git stash push -m "paikallinen muotoilu" -- index.html
git fetch origin
git switch main
git pull --ff-only
git switch -c <aihe>
```

Älä tuo stashia takaisin sellaisenaan, koska `index.html` on muuttunut sen jälkeen paljon. Poista automaattinen muotoilu (Prettier) käytöstä tässä kansiossa, jotta muutokset pysyvät luettavina.

Paikallinen esikatselu: `python -m http.server 8000` repon juuressa ja selaimella http://localhost:8000/. Sivu ei toimi suoraan tiedostosta avattuna, koska se hakee JSON-tiedostoja.

## 3. Tekniikka

Staattinen HTML, CSS ja JavaScript. Ei kehystä, ei käännösvaihetta, ei riippuvuuksia. Pidä se sellaisena.

| Tiedosto | Tehtävä |
|---|---|
| `assets/css/style.css` | Kaikki tyylit. Värit ja mitat ovat `:root`-muuttujina. |
| `assets/js/api.js` | Tietojen haku ja yhteiset apufunktiot, `window.LDG`. |
| `assets/js/site.js` | Valikko, vierityspalkki ja `.reveal`-siirtymät. |
| `assets/js/lightbox.js` | Kuvan ja videon suurennus: `LDG.openLightbox([{src, alt}], indeksi, painike)`, videolle `{video, alt}`. |
| `assets/js/home.js`, `news.js`, `caddiebook.js`, `kisat.js`, `kierroslaskuri.js`, `loytokiekot.js`, `palkintolaskuri.js`, `saastolaskuri.js` | Yhden sivun oma koodi. |
| `data/vaylat.json` | Väylien varatiedot, jotka näkyvät heti ja myös ilman taulukkoa. |
| `data/vaylatilastot.json` | Väylätilastojen varatiedot (Metrix 23.12.2026). Tuoreemmat luvut tulevat taulukosta. |
| `data/uutiset-arkisto.json` | 25 vanhaa uutista vuosilta 2022–2026. |
| `docs/vanhat-sivut.md` | Vanhan sivuston tekstit lähteeksi uusille sivuille. |

Lataa skriptit järjestyksessä `api.js`, `site.js`, (`lightbox.js`), sivun oma skripti, kaikki `defer`.

### Mistä tiedot tulevat

LakeusBotti (repo `JKeskinen/DiscordBot`) → Google-taulukko LakeusSiteData → Apps Script -osoite (`API_URL` tiedostossa `api.js`) → sivusto. Haku: `const data = await LDG.fetchSiteData()`. Tulosta pidetään muistissa 3 minuuttia. Botti päivittää taulukon, joten sivun koodi ei koskaan kirjoita mihinkään.

| Avain | Sisältö |
|---|---|
| `tila` | Yksi olio: `rata_tila`, `rata_tila_syy`, `saa_*`, `rataennatys_*`, `vaylatilastot` (JSON-teksti), `kausi_vuosi`, `jasenmaksu_aikuinen`, `jasenmaksu_juniori`, `jasenmaksu_kannatus`, `viikkokisa_hinta_jasen`, `viikkokisa_hinta_muut`, `yhteys_email`, `suomisport_aikuinen`, `suomisport_juniori` |
| `vaylat` | 18 riviä: `vayla`, `par`, `pituus_m`, `youtube_id`, `isanta`, `logo_tiedosto`, `opaste_tiedosto`, `kuvaus_2027` |
| `raportit` | Uutiset ja viikkariraportit: `id`, `pvm`, `tyyppi`, `otsikko`, `tiivistelma`, `teksti`, `kuvat`, `tulokset_json`, `isanta`, `metrix_url`, `julkaistu`. `tyyppi` on `uutinen`, `viikkari` tai `tapahtuma`. Uutinen näkyy myös suodattimessa Viikkokisat, kun otsikossa tai ensimmäisessä kappaleessa mainitaan viikkarit, viikkokisat tai parikisa ja tekstissä on linkki kisaan Metrixissä (`news.js`, `isWeeklyNews`). `julkaistu` = FALSE piilottaa rivin. |
| `kisat` | `metrix_id`, `pvm`, `loppu_pvm`, `kello`, `nimi`, `kategoria`, `rata`, `ilmoittautuneet`, `maksimi`, `paivitetty`, `metrix_url`. `kategoria` on kotiradan kisoilla `koti_viikkarit`, `koti_pdga` tai `koti` (muut), muilla radoilla `pdga`, `isot` tai `viikkarit`. Jos `metrix_id` ei ole pelkkä numero, kisa on käsin lisätty suunniteltu kisa. |
| `loytokiekot` | `valmistaja_malli`, `vari`, `vayla`, `pvm`. Lista on toistaiseksi tyhjä. |
| `kavijat` | `jakso`, `label`, `kavijat`, `ennatys`, `paivitetty`. `jakso` on `kpi` tai `viikko`. |

Taulukon tarkat säännöt ovat bottirepon tiedostossa `docs/SIVUSTO.md`.

**Poikkeus:** `kierroslaskuri.js` lukee ohitukset suoraan toisesta Google-taulukosta (`docs.google.com`, gviz-haku). Kävijämäärä on ohitukset jaettuna kahdella.

Taulukon välilehdellä `Tila_ja_Asetukset` on sarakkeet `avain`, `arvo`, `paivitetty`, `lahde`, `kuvaus`. Botti päivittää vain rivit, joiden `lahde` on `bot`. Rivejä, joiden `lahde` on `hallitus`, Juho muokkaa itse, ja ne tulevat sivulle `tila`-olion avaimina. Tarkista ensimmäisen uuden rivin kohdalla, että se näkyy JSON-vastauksessa.

### Koodin säännöt

- Kirjoita ulkoa tullut teksti aina `textContent`-ominaisuudella tai `LDG.el`-funktiolla, ei koskaan `innerHTML`-ominaisuudella. Linkeissä sallitaan vain `https://` (`LDG.safeHttpsUrl`).
- Sivun pitää toimia, kun taulukko ei vastaa: näytä HTML:ssä oleva oletus tai selkeä suomenkielinen ilmoitus.
- Polut ovat suhteellisia (`./`, `../`), koska esikatselu on alikansiossa `/lakeusdiscgolf-site/` ja lopullinen osoite on juuressa.
- Huomioi `prefers-reduced-motion`, näppäimistökäyttö ja näkyvä kohdistus. Syötekentän fontti on vähintään 16 px, jotta iPhone ei zoomaa.
- Ylä- ja alatunniste on kopioitu jokaiselle sivulle. Kun muutat niitä, muuta **kaikki** sivut samassa PR:ssä. Valikon taitepiste on 1140 px.

## 4. Ulkoasu

Vaalea, ilmava ja eloisa pohjoismainen ilme. Ei tumma eikä yleinen mallipohja. Tarkka vertailukohta on Geminin mockup Juhon koneella:

`H:\Oma Drive\Agents\Gemini\Google sites päivitysten automatisointi\deliverables\lakeus_disc_golf_uudistus_vaalea_mockup.html`

**Avaa mockup selaimeen aina ennen uuden sivun tekoa** ja pidä uusi sivu sen näköisenä. Edellinen caddiebook hylättiin juuri siksi, että se ei vastannut mockupia. Samassa kansiossa on `SITE_SPEC.md`, joka kertoo alkuperäisen suunnitelman.

- Fontit: Fraunces (otsikot), Plus Jakarta Sans (muu teksti).
- Värit: tausta `--canvas` #F7F6F2, kortti `--surface` #FFFFFF, `--sage` #E9F0EB, `--sand` #EFECE3, pääväri `--pine` #173326, korostus `--sun` #E6A800.
- Kortit pyöristetty 18–26 px, pehmeä varjo, 1 px reunaviiva. Painikkeet kevyesti nousevat hiiren alla.
- Osiot liukuvat esiin vierittäessä: lisää luokka `reveal`.
- Vaalealla pohjalla `assets/img/lakeus-logo-black.png` ja `assets/img/ahonkyla-logo-vaaka.png`, tummalla `assets/img/lakeus-logo-white.png`.

## 5. Valmiit sivut

`/`, `/uutiset/`, `/caddiebook/`, `/kisat/`, `/kierroslaskuri/`, `/loytokiekot/`, `/palkintolaskuri/`, `/saastolaskuri/`.

### Caddiebook

- Väylävalitsin 1–18, yksi väylä kerrallaan. Keltainen piste kertoo, että väylällä on isäntä. Osoite `#vayla-7` avaa väylän 7.
- Opaste ja video ovat **aina vierekkäin ja yhtä korkeat**, myös puhelimessa. Korkeus (`--sign-h`) rajataan ikkunan korkeuteen, jotta koko väylä näkyy kerralla.
- YouTube-videot ovat **pystyvideoita (9:16)**. Puhelimessa video avautuu suurennukseen, tietokoneella se toistuu opasteen vieressä.
- `assets/img/caddiebook/vayla_N_isanta.jpg` = Geminin tekemä opaste, jossa isännän logo on "mainos tähän" -ruudussa. `vayla_N.jpg` = sama opaste ilman logoa. Väylän 1 vihreä oli Geminin kuvassa vääristynyt, joten siihen siirrettiin logo oikean väriseen opasteeseen.
- Isännät ja logot ovat `caddiebook.js`-tiedoston taulukossa `HOST_ART`. Jos isännän nimi taulukossa muuttuu, sivu näyttää tyhjän opasteen, jotta väärä logo ei jää näkyviin. Uusi isäntä vaatii siis neljä asiaa: nimi taulukkoon, uusi `vayla_N_isanta.jpg` (576×820, logo ruutuun x 29–249, y 663–789), logo kansioon `assets/img/sponsors/` ja rivi `HOST_ART`-taulukkoon. Päivitä samalla etusivun kumppanilogot ja `data/vaylat.json`.
- Taulukon `kuvaus_2027` ja mockupin väyläkuvaukset jätettiin pois, koska osa on keskeneräisiä suunnitelmia ja osa Geminin keksimää tekstiä. Kysy Juholta oikeat tekstit, jos kuvaukset halutaan.
- Väylätilastot (keskitulos, birdiet, vaikeusjärjestys, yhden heiton arvo) tulevat Metrixin ratasivulta: botti vie ne kerran päivässä riville `vaylatilastot`. Vaikeus 1 = vaikein, Metrixissä järjestys on päinvastainen. Jos rivi puuttuu tai on virheellinen, sivu näyttää tiedoston `data/vaylatilastot.json`.

### Kisakalenteri

- `/kisat/` näyttää taulukon `Kisat`-välilehdeltä vain Ahonkylän kisat kolmessa ryhmässä: Viikkokisat, PDGA-kisat ja Muut kisat (`homeGroup` tiedostossa `kisat.js`). Muiden ratojen PDGA-kisat ovat osoitteessa fribakalenteri.fi, johon sivun alusta on linkki.
- Kisa ilman tarkkaa päivää (esim. "Elokuussa") näkyy vain osiossa Ajankohta avoin.
- Seurojen kisavaraukset ovat erillisessä taulukossa eivätkä kuulu tälle sivulle.

### Laskurit

- Palkintolaskuri hakee luokat suoraan osoitteesta `https://discgolfmetrix.com/api.php?content=result&id=<kisa>`. Vanhan sivun Google-skripti on poistettu. Osuudet ovat aina yhteensä 100 %.
- Löytökiekkosivu on testattu vain esimerkkikiekoilla. Tarkista se, kun taulukkoon tulee ensimmäinen oikea kiekko. Samoin ensimmäinen uusi viikkariraportti ja ensimmäinen Metrix-kisa.

## 6. Tekemättä

Tee järjestyksessä, yksi PR kohtaa kohden.

### 6.1 Seura ja jäsenyys: `/seura/`

Osiot: seura lyhyesti, hallitus, jäsenmaksut ja liittyminen, jäsenedut, maksuohjeet, lajiopastukset, seuranmestarit. Juho haluaa, että hallitus, jäsenmäärä ja edut vaihtuvat **ilman koodimuutosta**. Kirjoita siksi alla olevat tiedot HTML:ään oletuksiksi ja korvaa ne `tila`-avaimilla, jos avain on taulukossa.

Juhon vahvistamat tiedot 23.12.2026:

- **Hallitus:** puheenjohtaja Ari-Pekka Orava, sihteeri Mika Käkelä, rahastonhoitaja Juho Keskinen, jäsenet Jani Jussinmäki, Jukka Harjula, Mika Pakkala, Tommi Prusti ja Miikka Vuorenmaa.
- **Jäsenmäärä:** 88 (vuosi 2026, vahvistettu syyskokouksessa).
- **Jäsenmaksut 2027:** aikuinen 27 €, juniori 15 €. Liittyminen Suomisport-linkeistä (`tila.suomisport_aikuinen`, `tila.suomisport_juniori`).
- **Kannatusjäsenyys 20 €** säilyy. Kannatusjäsen ei saa jäsenetuja. Hänellä on kokouksessa läsnäolo- ja puheoikeus mutta ei äänioikeutta. Tilinumero on tiedostossa `docs/vanhat-sivut.md`.
- **Jäsenedut nyt:** Prisma (Hyllykallio), Powergrip, Discraftstore, Discsport, Rocketdiscs, Palon Katsastus ja Lännen Autokatsastus, Discgolfmonster (−10 %), Elonen (Ideapark). Muut vanhan sivun edut eivät ole enää voimassa. Linkit ovat tiedostossa `docs/vanhat-sivut.md`, mutta osa on `http://`-muodossa: vaihda ne `https://`-muotoon ja testaa. Discgolfmonsterille (discgolfmonster.fi) ja Lännen Autokatsastukselle ei ole siellä linkkiä.
- **Viikkokisat:** jäsen 3 €, muut 5 €, liikuntaedulla maksettuna 4 € ja 6 €, pelaaja ilman ratingia (0-rating) 0 €. Vanhan sivun 4 €:n hinta on vanhentunut.
- **MobilePay:** viikkarit 95397, tapahtumat ja treenit 29300, vapaaehtoinen ratamaksu 85385, löytökiekot 88816.
- **Yhteys:** info@lakeusdiscgolf.com, jäsenasiat jasenvastaava@lakeusdiscgolf.com. Y-tunnus 3314803-6, perustettu 2022.

Ehdotetut uudet rivit välilehdelle `Tila_ja_Asetukset`, `lahde` = `hallitus`. Anna ne Juholle valmiiksi liitettävinä riveinä:

| avain | arvo |
|---|---|
| `jasenmaara` | `88` |
| `jasenmaara_vuosi` | `2026` |
| `hallitus_puheenjohtaja` | `Ari-Pekka Orava` |
| `hallitus_sihteeri` | `Mika Käkelä` |
| `hallitus_rahastonhoitaja` | `Juho Keskinen` |
| `hallitus_jasenet` | `Jani Jussinmäki\|Jukka Harjula\|Mika Pakkala\|Tommi Prusti\|Miikka Vuorenmaa` |
| `jasenedut` | `Prisma\|Powergrip\|Discraftstore\|Discsport\|Rocketdiscs\|Palon/Lännen katsastus\|Discgolfmonster −10 %\|Elonen` |

Taulukossa erotin on pelkkä pystyviiva ilman kenoviivaa. Pidä etujen linkit koodissa nimen mukaan (nimi → https-osoite), jolloin tunnettu etu saa linkin ja uusi etu näkyy tekstinä.

### 6.2 Väyläisännät ja kumppanit: `/kumppanit/`

Väyläisännät väylän mukaan järjestettynä logoineen, vapaat väylät (7, 8, 9, 11, 13–17) ja yhteydenotto osoitteeseen info@lakeusdiscgolf.com. Käytä logoja kansiosta `assets/img/sponsors/`. Linkitä isäntä caddiebookiin (`/caddiebook/#vayla-N`). Hintoja ei näytetä. Vanhan sivun teksti siitä, mitä väyläisäntä saa, on tiedostossa `docs/vanhat-sivut.md`. Isännät: 1 Ilmajoen kunta, 2 Grillisepät, 3 POP Pankki Lakeus, 4 Hautala Service, 5 Ideapark Seinäjoki, 6 Stark Seinäjoki, 10 Kaivinkoneurakointi Juha Ylinen, 12 Lännen Autokatsastus ja Palon Katsastus, 18 Lakka.

### 6.3 Muu vanha sisältö

Ratainfo ja radan historia (caddiebookin alle), hanke 2023–2026, seuravaatteet. Tekstit ovat tiedostossa `docs/vanhat-sivut.md`. Osa on vanhentunut, joten varmista epäselvät kohdat Juholta.

### 6.4 Valikko ja ohjaukset

Vaihda kaikilta sivuilta valikon linkit `#kumppanit` ja `#liity` uusiin sivuihin, kun ne ovat valmiit. Tee vanhoille osoitteille ohjaussivut samalla mallilla kuin `etusivu/index.html`:

| Uusi sivu | Vanhat osoitteet |
|---|---|
| `/` | `/etusivu` (tehty) |
| `/uutiset/` | `/valikko/uutiset` (tehty) |
| `/kisat/` | `/valikko/viikkokisat`, `/valikko/tapahtumat` (tehty) |
| `/palkintolaskuri/` | `/valikko/palkintolaskuri` (tehty) |
| `/caddiebook/` | `/valikko/ratainfo` |
| `/seura/` | `/valikko/seura`, `/valikko/seura/hallitus`, `/valikko/jäsenhakemus`, `/valikko/jäsenedut`, `/valikko/maksuohjeita` ja sen alasivut `mobilepay`, `edenred`, `epassi`, `smartum`, `/valikko/seuranmestarit`, `/valikko/lajiopastuksettyky`, `/valikko/vaatetilaukset`, `/valikko/hanke2023-2025`, `/valikko/hanke2023-2025/talkoot` |
| `/kumppanit/` | `/valikko/ratakumppanit`, `/valikko/kumppanuustoiminta` |
| `/uutiset/` | `/valikko/kuvia` |

Kansioiden nimissä on ä-kirjaimia. Testaa ne myös URL-koodattuina (`/valikko/j%C3%A4senedut/`).

### 6.5 Domainin vaihto

Viimeinen vaihe, vain Juhon erillisellä luvalla: `CNAME`-tiedosto, DNS-tietueet (ei MX), HTTPS ja kaikkien vanhojen osoitteiden tarkistus.

## 7. Tarkistuslista ennen kuin pyydät hyväksyntää

1. Leveydet 320, 360, 390, 768, 820, 1000, 1280, 1366 ja 1440 px sekä puhelin vaakana (844×390): ei vaakavieritystä, mikään ei leikkaudu.
2. Selaimen konsolissa ei virheitä.
3. Luvut ja nimet täsmäävät taulukon JSON-vastaukseen.
4. Sivu toimii, kun `API_URL` ei vastaa. Testaa estämällä `script.google.com` (kierroslaskurissa `docs.google.com`) selaimen kehittäjätyökaluissa.
5. Näppäimistö: Tab, Enter, Esc ja nuolet toimivat, ja kohdistus näkyy.
6. Muut sivut näyttävät samalta kuin ennen, jos muutit yhteistä CSS:ää tai skriptiä.
7. Valikko ja alatunniste ovat samat kaikilla sivuilla.
8. Vertaa kuvakaappausta mockupiin ja liitä kuvat PR:ään tai Juholle.
9. Yhdistämisen jälkeen: avaa julkaistu sivu ja tarkista, että muutos näkyy. Pages päivittyy noin minuutissa.
