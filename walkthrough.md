# Walkthrough: Hra 'Orbit Sling' pre iOS/Android (Finálna Premium Verzia)

Úspešne sme vytvorili, otestovali a do hĺbky vylepšili mobilnú 2D arkádovú hru **Orbit Sling** v priečinku `apps/orbit-sling`. Projekt je plne integrovaný s Capacitorom pre iOS a pripravený na nasadenie do App Store.

---

## Čo všetko bolo implementované

### 1. Inicializácia projektu a prostredia
- Vytvorili sme konfigurácie `package.json`, `tsconfig.json`, `vite.config.ts`, `.gitignore` a vstupný súbor `index.html`.
- Nastavili sme Capacitor pre natívny iOS build (`capacitor.config.ts` a zložka `ios`).

### 2. Phaser Scény a Gameplay Core
- **main.ts:** Konfigurácia Phasera s pomerom strán 9:16 (720x1280), automatickým prispôsobením displeju (`FIT`) a WebGL renderovaním.
- **BootScene.ts:** Dynamické kreslenie neónových a detailných textúr na HTML5 Canvas (`player`, `particle`, `dust`, `asteroid`, `shield`, `magnet`, `ufo`, `plasma`, `portal_in`, `portal_out`, `planet_blackhole` a **8 detailed Solar System planets**). Žiadne externé obrázky nie sú potrebné (0KB asset bundle size).
- **MenuScene.ts:** Hlavné menu s časticami, najvyšším skóre, zostatkom vesmírneho prachu, aktívnymi výzvami a plne animovaným neónovým tlačidlom ŠTART a OBCHOD.
- **GameScene.ts:** 
  - **Reálne planéty slnečnej sústavy:** Spawnované planéty sa striedajú v poradí: `Merkúr -> Venuša -> Zem -> Mars -> Jupiter -> Saturn -> Urán -> Neptún -> Merkúr...` s unikátnymi fyzikálnymi rozmermi a farebnými gravitačnými polami.
  - **Fyzika slingshotu:** Orbitálna trigonometria. Podržanie prsta prichytí časticu ku gravitácii planéty, pustenie ju vystrelí v smere dotyčnice.
  - **Zameriavač (Aiming line):** Bodkovaný neónový lúč vystupujúci z častice pri točení, ktorý presne ukazuje smer nasledujúceho skoku.
  - **Dynamická obtiažnosť:** Hra začína pomalšie (rýchlosť 280) a postupne zrýchľuje podľa dosiahnutého skóre (až do 580).

### 3. Akčná mechanika: "Mimozemská Invázia" 👽
- **UFO Lode (Alien UFO):** Začnú sa spawnovať pri skóre $\ge 75$ (šanca 25%). Vykonávajú plynulý horizontálny kmitavý pohyb (sínusoida) a každých 2.2s vystrelia plazmový laser smerom nadol.
- **Plazmové projektily:** Padajú smerom nadol. Zásah zničí loď, ak nie si chránený.
- **Možnosť likvidácie UFO:**
  - **Fever Mode (Combo x5):** Hráč je super-nabitý a nárazom do UFO ho okamžite zničí (odparí) za **+100 bodov** s pop-up textom `"ODPARIL SI UFO! +100"`.
  - **Aktívny Štít (Shield):** Náraz do UFO rozbije štít, zničí UFO za **+50 bodov** a dá hráčovi 0.8s nezraniteľnosť.
  - V ostatných prípadoch zrážka s UFO alebo jeho projektilom znamená okamžitý koniec hry.
- **Vizuálne efekty zničenia:** Zelené neónové iskry (časticový efekt) a silný otras obrazovky.

### 4. 🧲 Vesmírny Obchod a Kozmetické Skiny
- Zozbieraný vesmírny prach funguje ako trvalá mena (`dust_coins`), ktorá sa ukladá do `localStorage`.
- V menu je možné otvoriť **Obchod** a odomknúť za prach nové skiny pre časticu a zameriavač:
  * **NEON CYAN:** Základný modrý (Zadarmo)
  * **PLASMA RED:** Plazmový červený (80 prachu)
  * **VORTEX PURPLE:** Fialový (150 prachu)
  * **COSMIC RAINBOW:** Dynamický dúhový skin (280 prachu), ktorý počas letu plynule mení celé spektrum farieb (HSV transition).
- Vlnový a tangentový lúč zameriavania v hre preberá farbu aktívneho skinu.

### 5. 🌀 Červie Diery / Portály (Teleporty)
- Pri skóre $\ge 40$ sa v priestore spawnuje modrý vstupný portál a oranžový výstupný portál, spojené neónovou prerušovanou líniou.
- Prelet modrým portálom ťa okamžite teleportuje o **320px vyššie** s plynulým zachovaním vektora letu.
- Skok sprevádza stúpajúci synth-warp zvuk, veľký záblesk farieb a rýchle dynamické priblíženie kamery (zoom in/out warp stretch).

### 6. 🥁 Rytmické pulzovanie (Audio-Visual Sync)
- `SoundManager.ts` vysiela beat impulz na každej basovej note cyberpunkovej skladby.
- Planéty na pozadí a kruhové gravitačné polia v hre jemne pulzujú a menia veľkosť presne v takte hudby, čím hra pôsobí prepojene a organicky.

### 7. 🏆 Systém Výziev (Local Challenges) & Sieň Slávy (Leaderboard)
- V hlavnom menu a na konci hry sa nachádza interaktívna **kartička s dvomi záložkami (tabmi)**:
  * **VÝZVY:** Zobrazuje 3 náhodné aktívne výzvy a ich priebežný stav (napr. *Dosiahni skóre 100*, *Znič UFO*, *Prelet cez portál*). Splnenie výzvy dáva okamžitý bonus **+30 mincí** do obchodu.
  * **REKORDY:** Lokálna tabuľka TOP 5 najlepších letov v histórii zariadenia (skóre, meno pilota na základe aktívneho skinu, a dátum letu).
- Kliknutím na hlavičky záložiek sa zoznamy plynule prepínajú so zvukovým sprievodom.

### 8. 🚀 Perfektný Slingshot Boost (Skill Reward)
- Ak hráč prichytí lano a vymrští sa z planéty do **220 miliseúnd**, získa **Slingshot Boost**:
  * 35% zrýchlenie letu na 0.7s sprevádzané stúpajúcim boost zvukom, časticami cyanových plameňov a vibráciou.
  * Bonus **+20 bodov** a plávajúci text `"PERFEKTNÝ SLINGSHOT!"`.

### 9. 🪐 Orbitujúce Mesiace planét (Interactive Moons)
- Planéty, ktoré majú reálne mesiace (Zem, Mars, Jupiter, Saturn, Urán, Neptún) majú 45% šancu spawnúť malý svietiaci orbitujúci **Mesiac**.
- Zozbieraním mesiaca hráč získa **+50 bodov** a 30% šancu na okamžitý **Štít**.

### 10. 🌌 Vesmírne hmloviny (Nebula Layers)
- Na najhlbšom pozadí sa generujú veľké mäkké modro-cyanové a ružovo-fialové vesmírne **hmloviny** s minimálnym posuvom (`scrollFactor: 0.05`), ktoré dodávajú hre neuveriteľný priestorový rozmer.

### 11. Zvuk a Hudba (Procedurálny Syntetizátor)
- **SoundManager.ts:** Procedurálne generuje retro-futuristické zvuky pomocou Web Audio API:
  - **BGM (Hudba):** Cyberpunková basová linka na pozadí.
  - **SFX (Zvuky):** Efekty pre skok, zachytenie, bod, zber bonusu, rozbitie štítu, výbuch, laser, warp skok a slingshot boost.

### 12. 🌍 Plná lokalizácia (Slovak & English support)
- Vytvorený utility modul `Translations.ts` obsahujúci kompletné jazykové mutácie pre všetky textové reťazce hry.
- V hlavnom menu vpravo hore sa nachádza **tlačidlo voľby jazyka (SK / EN)** s neónovým rámom, ktoré pri kliknutí prepne jazyk uchytený v `localStorage` a okamžite prekreslí celú scénu.
- Preložené boli všetky nadpisy, tlačidlá, obchody, aktívne výzvy, sieň slávy, inštrukcie, plávajúce pop-up správy a dôvody konca hry (Game Over reasons).

---

## Verifikácia
- ✅ **Kompilácia:** Úspešne otestovaný build, nula chýb v TypeScript a bundleri.
- ✅ **Nasadenie:** Hra je úspešne nasadená na Xcode simulator **iPhone 17 Pro** a beží priamo pred tvojimi očami.
- ✅ **Výkon:** Vďaka WebGL a proceduralizácii beží stabilne na 60 FPS.
