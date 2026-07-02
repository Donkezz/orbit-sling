import 'phaser';
import { soundManager } from '../utils/SoundManager';
import { t } from '../utils/Translations';

const ALL_CHALLENGES = [
  { id: 'score_100', target: 100, type: 'score' },
  { id: 'destroy_ufo', target: 1, type: 'ufo' },
  { id: 'fever_mode', target: 1, type: 'fever' },
  { id: 'use_portal', target: 1, type: 'portal' }
];

interface Planet {
  x: number;
  y: number;
  radius: number;
  gravityRadius: number;
  sprite: Phaser.GameObjects.Sprite;
  gravityGraphics: Phaser.GameObjects.Graphics;
  type: 'normal' | 'unstable' | 'blackhole';
  colorHex: number;
  decayTime?: number;
  decayText?: Phaser.GameObjects.Text;
}

interface Dust {
  sprite: Phaser.GameObjects.Sprite;
  collected: boolean;
}

interface Asteroid {
  sprite: Phaser.GameObjects.Sprite;
  vx: number;
  vy: number;
  rotSpeed: number;
}

interface UFO {
  sprite: Phaser.GameObjects.Sprite;
  centerX: number;
  shootTimer: number;
  widthRange: number;
  speed: number;
}

interface Plasma {
  sprite: Phaser.GameObjects.Sprite;
  vy: number;
}

interface PortalPair {
  inSprite: Phaser.GameObjects.Sprite;
  outSprite: Phaser.GameObjects.Sprite;
  lineGraphics: Phaser.GameObjects.Graphics;
  active: boolean;
}

interface Moon {
  sprite: Phaser.GameObjects.Sprite;
  planet: Planet;
  orbitDistance: number;
  angle: number;
  speed: number;
  collected: boolean;
}

export class GameScene extends Phaser.Scene {
  // Herné objekty
  private player!: Phaser.GameObjects.Sprite;
  private trailEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;
  
  // Zoznamy objektov pre riadenie pamäte
  private planets: Planet[] = [];
  private dusts: Dust[] = [];
  private asteroids: Asteroid[] = [];
  private powerups: { sprite: Phaser.GameObjects.Sprite; type: 'shield' | 'magnet'; collected: boolean }[] = [];
  private bgStars: { sprite: Phaser.GameObjects.Sprite; scrollFactor: number }[] = [];
  private ufos: UFO[] = [];
  private plasmas: Plasma[] = [];
  private portals: PortalPair[] = [];
  private moons: Moon[] = [];
  private bgNebulas: Phaser.GameObjects.Sprite[] = [];

  // Kozmetické skiny
  private activeSkinColor = 0x00ffff;
  private isRainbowSkin = false;
  private solarPlanetIndex = 0;

  // Slingshot Boost a záchyt
  private tetherTime = 0;
  private boostActive = false;
  private boostTimer = 0;

  // Mód horúčky (Fever Mode)
  private feverActive = false;
  
  // Fyzikálny stav hráča
  private playerVx = 0;
  private playerVy = -280; // Smerom hore, štartujeme pomalšie
  private baseSpeed = 280; // Počiatočná základná rýchlosť
  private currentSpeed = 280;
  private tetherGraphics!: Phaser.GameObjects.Graphics;
  
  // Power-up stavy hráča
  private shieldActive = false;
  private magnetActive = false;
  private magnetTimer = 0;
  private isInvulnerable = false;

  // Combo / Násobiteľ bodov
  private comboMultiplier = 1;
  private comboTimer = 0;
  private comboText!: Phaser.GameObjects.Text;
  private comboBar!: Phaser.GameObjects.Graphics;
  
  // Stav orbitovania
  private isTethered = false;
  private linearTravelDistance = 0;
  private activePlanet: Planet | null = null;
  private orbitAngle = 0;
  private orbitDirection = 1; // 1 = v smere, -1 = proti smeru hodinových ručičiek
  
  // Skóre a texty
  private score = 0;
  private scoreText!: Phaser.GameObjects.Text;
  private isGameOver = false;

  // Nápoveda / Tutorial (pre nových hráčov)
  private showTutorial = false;
  private tutorialStep = 0;
  private tutorialText!: Phaser.GameObjects.Text;
  
  // Herný čas a pomocné mechaniky
  private gameTime = 0;
  private rescueUsed = false;

  // Generátor obtiažnosti
  private lastGeneratedY = 1280;
  private minPlanetDistance = 320;
  private maxPlanetDistance = 450;
  
  constructor() {
    super('GameScene');
  }

  create() {
    // Reset stavov
    this.planets = [];
    this.dusts = [];
    this.asteroids = [];
    this.powerups = [];
    this.bgStars = [];
    this.ufos = [];
    this.plasmas = [];
    this.portals = [];
    this.moons = [];
    this.bgNebulas = [];
    this.solarPlanetIndex = 0;
    this.tetherTime = 0;
    this.boostActive = false;
    this.boostTimer = 0;
    this.feverActive = false;
    this.score = 0;
    this.isGameOver = false;
    this.isTethered = false;
    this.linearTravelDistance = 0;
    this.activePlanet = null;
    this.currentSpeed = this.baseSpeed;
    this.playerVx = 0;
    this.playerVy = -this.baseSpeed;
    this.lastGeneratedY = 1280;
    this.gameTime = 0;
    this.rescueUsed = false;

    // Power-up resety
    this.shieldActive = false;
    this.magnetActive = false;
    this.magnetTimer = 0;
    this.isInvulnerable = false;
    this.comboMultiplier = 1;
    this.comboTimer = 0;

    // Spustenie hudby na pozadí pre prípad reštartu z game-over panelu
    soundManager.startBGM();

    // Inicializácia grafiky pre lano a zameriavač
    this.tetherGraphics = this.add.graphics();
    this.tetherGraphics.setDepth(1);

    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Kamera štartovacie nastavenie
    this.cameras.main.scrollY = 0;
    this.cameras.main.fadeIn(500, 10, 13, 22);

    // Príprava časticového chvosta (Motion Trail)
    this.trailEmitter = this.add.particles(0, 0, 'particle', {
      speed: 0,
      scale: { start: 0.8, end: 0 },
      alpha: { start: 0.6, end: 0 },
      lifespan: 600,
      blendMode: 'ADD'
    });
    this.trailEmitter.setDepth(1);

    // Vytvorenie hráča (svietiaci bod)
    this.player = this.add.sprite(width / 2, height - 200, 'player');
    this.player.setDepth(2);

    // Načítanie skinu z localStorage
    const activeSkin = localStorage.getItem('orbit_sling_active_skin') || 'default';
    if (activeSkin === 'rainbow') {
      this.isRainbowSkin = true;
    } else {
      this.isRainbowSkin = false;
      let hexColor = 0x00ffff;
      if (activeSkin === 'red') hexColor = 0xff3300;
      else if (activeSkin === 'purple') hexColor = 0xcc00ff;
      this.activeSkinColor = hexColor;
      this.player.setTint(hexColor);
    }

    this.trailEmitter.startFollow(this.player);

    // Spawnovanie hmlovín na pozadí pre snovú hĺbku
    for (let i = 0; i < 3; i++) {
      const nebX = Phaser.Math.Between(0, width);
      const nebY = height - 300 - i * 600;
      const key = i % 2 === 0 ? 'nebula_blue' : 'nebula_pink';
      const scale = Phaser.Math.FloatBetween(3.5, 5.0);
      const neb = this.add.sprite(nebX, nebY, key);
      neb.setScrollFactor(0.05);
      neb.setScale(scale);
      neb.setAlpha(Phaser.Math.FloatBetween(0.12, 0.28));
      neb.setDepth(0);
      this.bgNebulas.push(neb);
    }

    // Vytvorenie štartovacej planéty priamo pod hráčom, aby na nej začal orbitovať
    const startPlanet = this.spawnPlanet(width / 2, height - 350, 50);
    this.tetherPlayer(startPlanet);

    // Predgenerovanie prvých pár planét nad hráčom
    for (let i = 0; i < 5; i++) {
      this.generateNextSegment();
    }

    // Nastavenie textu skóre na vrchu obrazovky (fixná pozícia ku kamere)
    this.scoreText = this.add.text(width / 2, 60, '0', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '64px',
      fontStyle: 'bold',
      color: '#ffffff'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(10);
    this.scoreText.setShadow(0, 0, '#00ffff', 15, true, true);

    // Inicializácia combo textu a grafickej lišty
    this.comboText = this.add.text(width / 2, 125, '', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '32px',
      fontStyle: 'bold',
      color: '#ff007f'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(10);
    this.comboText.setShadow(0, 0, '#ff007f', 12, true, true);

    this.comboBar = this.add.graphics();
    this.comboBar.setScrollFactor(0).setDepth(10);

    // Rozhodnutie o zobrazení nápovedy (iba pre nových hráčov s highscore < 50)
    const highscore = parseInt(localStorage.getItem('orbit_sling_highscore') || '0', 10);
    this.showTutorial = highscore < 50;
    this.tutorialStep = 0;

    if (this.showTutorial) {
      this.tutorialText = this.add.text(width / 2, height * 0.45, t('tutorial_1'), {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '32px',
        fontStyle: 'bold',
        color: '#00ffff',
        align: 'center',
        stroke: '#050a15',
        strokeThickness: 5
      }).setOrigin(0.5).setScrollFactor(0).setDepth(15);
      this.tutorialText.setShadow(0, 0, '#00ffff', 10, true, true);
      
      // Pulzujúci efekt textu nápovedy
      this.tweens.add({
        targets: this.tutorialText,
        alpha: 0.4,
        duration: 500,
        yoyo: true,
        loop: -1
      });
    }

    // Ovládanie - Reakcia na dotyk/kliknutie
    this.input.on('pointerdown', () => {
      if (this.isGameOver) return;
      if (!this.isTethered) {
        this.attemptTether();
      }
    });

    this.input.on('pointerup', () => {
      if (this.isGameOver) return;
      if (this.isTethered) {
        this.releasePlayer();
      }
    });
  }

  update(time: number, delta: number) {
    if (this.isGameOver) return;

    // Časová mierka pre spomalený záber (Bullet-Time) počas mierenia
    const timeScale = this.isTethered ? 0.65 : 1.0;
    this.gameTime += delta * timeScale;
    const dt = (delta / 1000) * timeScale;

    // Dynamický zoom podla spomalenia pre vizuálny efekt
    const targetZoom = this.isTethered ? 1.04 : 1.0;
    if (this.cameras.main.zoom !== targetZoom) {
      this.cameras.main.zoom = Phaser.Math.Linear(this.cameras.main.zoom, targetZoom, 0.1);
    }

    // Spracovanie slingshot boostu
    if (this.boostActive) {
      this.boostTimer -= dt;
      if (this.boostTimer <= 0) {
        this.boostActive = false;
      }

      if (Math.random() < 0.35) {
        const flame = this.add.particles(this.player.x, this.player.y, 'particle', {
          speed: { min: 40, max: 100 },
          angle: { min: 0, max: 360 },
          scale: { start: 0.6, end: 0 },
          alpha: { start: 0.8, end: 0 },
          lifespan: 250,
          quantity: 2,
          blendMode: 'ADD',
          tint: 0x00ffff
        });
        this.time.delayedCall(250, () => flame.destroy());
      }
    }

    // Rozpad beatPulse (rytmus hudby)
    soundManager.beatPulse = Math.max(0, soundManager.beatPulse - dt * 6.5);
    const beatScale = 1.0 + soundManager.beatPulse * 0.08;

    // Dúhový skin
    if (this.isRainbowSkin) {
      const hue = (time * 0.05) % 360;
      const colorObj = Phaser.Display.Color.HSVToRGB(hue / 360, 1.0, 1.0);
      this.activeSkinColor = colorObj.color;
      this.player.setTint(colorObj.color);
    }

    // Rytmické pulzovanie planét podla beatScale
    this.planets.forEach(pl => {
      if (pl.type === 'unstable' && pl.decayTime !== undefined) {
        const scaleFactor = 1.0 + Math.sin(time * 0.05) * (0.12 * (1.4 - pl.decayTime));
        pl.sprite.setScale(scaleFactor * beatScale);
      } else if (pl.type === 'blackhole') {
        pl.sprite.setScale(0.9 * beatScale);
      } else {
        pl.sprite.setScale(1.0 * beatScale);
      }
    });

    // Postupné zvyšovanie rýchlosti podľa skóre (caps at 580)
    this.currentSpeed = this.baseSpeed + Math.min(220, this.score * 1.2);

    if (this.isTethered && this.activePlanet) {
      // 1. ORBITÁLNY POHYB
      const p = this.activePlanet;
      
      // Čierna diera točí výrazne rýchlejšie (super-gravitácia)
      const speedMultiplier = p.type === 'blackhole' ? 1.65 : 1.0;
      const speedMult = this.boostActive ? 1.35 : 1.0;
      const angularVelocity = (this.currentSpeed * speedMultiplier * speedMult) / p.radius;
      
      this.orbitAngle += this.orbitDirection * angularVelocity * dt;
      
      // Výpočet novej pozície na kružnici
      this.player.x = p.x + p.radius * Math.cos(this.orbitAngle);
      this.player.y = p.y + p.radius * Math.sin(this.orbitAngle);
      
      // Logika rozpadu pre nestabilné planéty
      if (p.type === 'unstable' && p.decayTime !== undefined) {
        p.decayTime -= dt;
        
        // Aktualizácia textu odpočtu
        if (p.decayText) {
          p.decayText.setText(`${p.decayTime.toFixed(1)}s`);
          p.decayText.setPosition(p.x, p.y - p.radius - 38);
        }

        // Intenzívnejšie pulzovanie planéty pred výbuchom (trias)
        const scaleFactor = 1.0 + Math.sin(time * 0.05) * (0.12 * (1.4 - p.decayTime));
        p.sprite.setScale(scaleFactor);

        if (p.decayTime <= 0) {
          // VÝBUCH PLANÉTY!
          const explodeX = p.x;
          const explodeY = p.y;
          
          if (p.decayText) p.decayText.destroy();

          // Automatické vystrelenie s chaotickým tangentom
          this.releasePlayer();

          // Zničenie planéty vizuálne a zo zoznamu
          p.sprite.destroy();
          p.gravityGraphics.destroy();
          this.planets = this.planets.filter(pl => pl !== p);

          // Časticový efekt výbuchu planéty (oranžový ohňostroj)
          const explodeParticles = this.add.particles(explodeX, explodeY, 'particle', {
            speed: { min: 40, max: 150 },
            angle: { min: 0, max: 360 },
            scale: { start: 1.2, end: 0 },
            alpha: { start: 0.9, end: 0 },
            lifespan: 700,
            quantity: 25,
            blendMode: 'ADD',
            tint: 0xff9900
          });
          this.time.delayedCall(700, () => explodeParticles.destroy());

          // Otrasy kamery a haptika
          this.cameras.main.shake(250, 0.015);
          this.triggerHaptic('medium');

          // Ak má hráč štít, rozbijeme ho. Ak nie, končí hru!
          if (this.shieldActive) {
            this.shieldActive = false;
            this.isInvulnerable = true;
            soundManager.playSFX('shield_break');
            
            // Blikanie hráča pre nezraniteľnosť
            this.tweens.add({
              targets: this.player,
              alpha: 0.1,
              duration: 100,
              yoyo: true,
              repeat: 8,
              onComplete: () => {
                this.player.alpha = 1.0;
                this.isInvulnerable = false;
              }
            });
            this.spawnFloatingText(this.player.x, this.player.y, t('shield_saved'), '#39ff14', 1.2);
          } else {
            this.triggerGameOver(t('reason_unstable'));
          }
          return;
        }
      }

      // Animovanie gravitačného kruhu (pulzovanie pri uchytení a rytmický pulse)
      p.gravityGraphics.clear();
      const pulse = (1.0 + Math.sin(time * 0.01) * 0.04) * beatScale;
      
      let gravityColor = p.colorHex;

      p.gravityGraphics.lineStyle(2, gravityColor, 0.4);
      p.gravityGraphics.strokeCircle(p.x, p.y, p.gravityRadius * pulse);

      // KRESLENIE LANA A ZAMERIAVAČA (Aiming lines & visual indicator)
      this.tetherGraphics.clear();
      
      // Vykreslenie neónového lana (spojnica s planétou)
      this.tetherGraphics.lineStyle(2.5, gravityColor, 0.7);
      this.tetherGraphics.lineBetween(this.player.x, this.player.y, p.x, p.y);

      // Vykreslenie aktívnej dráhy rotácie planéty
      this.tetherGraphics.lineStyle(1.5, gravityColor, 0.3);
      this.tetherGraphics.strokeCircle(p.x, p.y, p.radius);

      // Vykreslenie smeru vypustenia (bodkovaný zameriavač v smere dotyčnice)
      this.tetherGraphics.lineStyle(2.5, gravityColor, 0.55);
      const tangentX = -Math.sin(this.orbitAngle) * this.orbitDirection;
      const tangentY = Math.cos(this.orbitAngle) * this.orbitDirection;

      for (let i = 0; i < 7; i++) {
        const startDist = i * 22 + 12;
        const endDist = startDist + 10;
        this.tetherGraphics.lineBetween(
          this.player.x + tangentX * startDist,
          this.player.y + tangentY * startDist,
          this.player.x + tangentX * endDist,
          this.player.y + tangentY * endDist
        );
      }
    } else {
      // 2. LINEÁRNY POHYB (Let vesmírom)
      this.tetherGraphics.clear();
      const speedMult = this.boostActive ? 1.35 : 1.0;

      let slowdownFactor = 1.0;
      const slowdownThreshold = 800; // Po cca 2 planétach začne spomaľovať
      const slowdownMaxDistance = 1600; // Po cca 4 planétach spomalí na minimum

      if (this.linearTravelDistance > slowdownThreshold) {
        const ratio = (this.linearTravelDistance - slowdownThreshold) / (slowdownMaxDistance - slowdownThreshold);
        slowdownFactor = Phaser.Math.Linear(1.0, 0.15, Math.min(1.0, ratio));
      }

      const dx = this.playerVx * dt * speedMult * slowdownFactor;
      const dy = this.playerVy * dt * speedMult * slowdownFactor;

      this.player.x += dx;
      this.player.y += dy;

      this.linearTravelDistance += Math.sqrt(dx * dx + dy * dy);

      // Zníženie priehľadnosti chvosta pri spomalení
      (this.trailEmitter as any).setAlpha({ start: 0.6 * slowdownFactor, end: 0 });
    }

    // 3. POHYB ASTEROIDOV
    this.asteroids.forEach(ast => {
      ast.sprite.y += ast.vy * dt;
      ast.sprite.x += ast.vx * dt;
      ast.sprite.rotation += ast.rotSpeed * dt;
    });

    // 3b. POHYB A STREĽBA UFO (Mimozemšťania)
    this.ufos.forEach(ufo => {
      // Horizontálny kmitavý pohyb (sinusoida)
      ufo.sprite.x = ufo.centerX + Math.sin(this.gameTime * 0.001 * ufo.speed) * ufo.widthRange;
      
      // Časovač streľby
      ufo.shootTimer -= dt;
      if (ufo.shootTimer <= 0) {
        ufo.shootTimer = 2.2; // Strieľať každých 2.2s

        const plasmaSprite = this.add.sprite(ufo.sprite.x, ufo.sprite.y + 16, 'plasma');
        plasmaSprite.setDepth(2);

        this.plasmas.push({
          sprite: plasmaSprite,
          vy: 180 // Rýchlosť smerom nadol
        });

        // Prehranie zvuku výstrelu
        soundManager.playSFX('laser');
      }
    });

    // 3c. POHYB PLAZMOVÝCH PROJEKTILOV
    this.plasmas.forEach(p => {
      p.sprite.y += p.vy * dt;
    });

    // 3d. KOLÍZIA A TELEPORTÁCIA CEZ PORTÁLY (Wormholes)
    this.portals.forEach(port => {
      if (port.active) {
        const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, port.inSprite.x, port.inSprite.y);
        if (dist < 26) {
          port.active = false; // Deaktivovať portál

          // Warp efekt: flash, shake a zoom-out/zoom-in tween
          this.cameras.main.flash(180, 0, 153, 255);
          this.cameras.main.shake(150, 0.012);
          
          this.tweens.add({
            targets: this.cameras.main,
            zoom: 0.9,
            duration: 80,
            yoyo: true,
            repeat: 0,
            onComplete: () => {
              this.cameras.main.zoom = 1.0;
            }
          });

          // Teleportácia hráča
          this.player.x = port.outSprite.x;
          this.player.y = port.outSprite.y;

          // Hráč pokračuje s pôvodnou smerovou rýchlosťou, ale ak bol uchytený, zrušíme tether
          if (this.isTethered) {
            this.releasePlayer();
          }

          // Prehranie zvuku a haptika
          soundManager.playSFX('warp');
          this.triggerHaptic('medium');

          // Vytvorenie časticových vírov na oboch portáloch
          this.createWarpParticles(port.inSprite.x, port.inSprite.y, 0x0099ff);
          this.createWarpParticles(port.outSprite.x, port.outSprite.y, 0xff9900);

          this.spawnFloatingText(this.player.x, this.player.y, t('warp_skok'), '#0099ff', 1.2);

          // Výzva progress
          this.updateChallengeProgress('portal', 1);
        }
      }
    });

    // 3e. POHYB ORBITUJÚCICH MESIACOV
    this.moons.forEach(m => {
      if (!m.collected) {
        m.angle += m.speed * dt;
        m.sprite.x = m.planet.x + m.orbitDistance * Math.cos(m.angle);
        m.sprite.y = m.planet.y + m.orbitDistance * Math.sin(m.angle);
        m.sprite.rotation += 0.6 * dt;
      }
    });

    // 4. MAGNET POWER-UP LOGIC (Priťahovanie hviezdneho prachu)
    if (this.magnetActive) {
      this.magnetTimer -= dt;
      if (this.magnetTimer <= 0) {
        this.magnetActive = false;
      } else {
        const pullRadius = 220;
        this.dusts.forEach(dust => {
          if (!dust.collected && dust.sprite.active) {
            const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, dust.sprite.x, dust.sprite.y);
            if (dist < pullRadius) {
              const pullSpeed = 480 * dt;
              const angle = Phaser.Math.Angle.Between(dust.sprite.x, dust.sprite.y, this.player.x, this.player.y);
              dust.sprite.x += Math.cos(angle) * pullSpeed;
              dust.sprite.y += Math.sin(angle) * pullSpeed;
            }
          }
        });
      }
    }

    // 5. COMBO ČASOVAČ (Násobiteľ)
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.comboMultiplier = 1;
        this.comboText.setText('');
        this.comboBar.clear();
        if (this.feverActive) {
          this.feverActive = false;
          this.player.clearTint();
        }
      } else if (this.comboMultiplier > 1) {
        this.comboText.setText(`COMBO x${this.comboMultiplier}`);
        
        let color = '#ff007f';
        if (this.comboMultiplier === 2) color = '#00ffff';
        else if (this.comboMultiplier === 3) color = '#ffd700';
        else if (this.comboMultiplier === 4) color = '#ff5500';
        else if (this.comboMultiplier >= 5) color = '#ff00ff';
        
        this.comboText.setColor(color);
        this.comboText.setShadow(0, 0, color, 12, true, true);
        
        // Vykreslenie neónovej lišty pod skóre
        const width = this.cameras.main.width;
        this.comboBar.clear();
        this.comboBar.fillStyle(0x0f172a, 0.5);
        this.comboBar.fillRoundedRect(width / 2 - 60, 160, 120, 6, 3);
        
        let barColor = 0xff007f;
        if (this.comboMultiplier === 2) barColor = 0x00ffff;
        else if (this.comboMultiplier === 3) barColor = 0xffd700;
        else if (this.comboMultiplier === 4) barColor = 0xff5500;
        else if (this.comboMultiplier >= 5) barColor = 0xff00ff;
        
        this.comboBar.fillStyle(barColor, 0.85);
        this.comboBar.fillRoundedRect(width / 2 - 60, 160, 120 * (this.comboTimer / 4.0), 6, 3);
      }
    } else {
      this.comboBar.clear();
      this.comboText.setText('');
    }

    // 6. VYKRESLENIE AKTÍVNYCH POWER-UP EFEKTOV (Halos)
    if (this.shieldActive) {
      this.tetherGraphics.lineStyle(3, 0x39ff14, 0.75); // Neon zelená
      this.tetherGraphics.strokeCircle(this.player.x, this.player.y, 22);
    }
    if (this.magnetActive) {
      const pulse = 1.0 + Math.sin(time * 0.015) * 0.12;
      this.tetherGraphics.lineStyle(2.5, 0xff007f, 0.6 * Math.min(1.0, this.magnetTimer)); // Neon ružová, slabne pri konci
      this.tetherGraphics.strokeCircle(this.player.x, this.player.y, 35 * pulse);
    }

    // 7. PLYNULÝ POSUN KAMERY NAHOR
    const targetCamY = this.player.y - this.scale.height * 0.6;
    if (targetCamY < this.cameras.main.scrollY) {
      // Kamera sleduje plynule nahor
      this.cameras.main.scrollY += (targetCamY - this.cameras.main.scrollY) * 0.1;
    }

    // 8. KOLÍZIE A KONTROLA BODOV
    this.checkCollisions();

    // 9. KONTROLA HRANÍC (Game Over pri vypadnutí)
    const viewBottom = this.cameras.main.scrollY + this.scale.height;
    if (this.player.y > viewBottom + 50 || this.player.x < -30 || this.player.x > this.scale.width + 30) {
      if (!this.rescueUsed) {
        this.activateEmergencyRescue();
      } else {
        this.triggerGameOver(t('reason_out_of_bounds'));
      }
    }

    // 10. NEKONEČNÝ GENERÁTOR
    // Ak sa hráč blíži k vrchu vygenerovaného úseku, vygenerujeme ďalší
    if (this.player.y < this.lastGeneratedY + this.scale.height * 1.5) {
      this.generateNextSegment();
    }

    // 11. ČISTENIE STARÝCH OBJEKTOV (Uvoľňovanie pamäte)
    this.cleanupOldObjects();
  }

  private attemptTether() {
    // Nájsť najbližšiu planétu v dosahu gravitačného poľa
    let closestPlanet: Planet | null = null;
    let minDist = Infinity;

    this.planets.forEach(p => {
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, p.x, p.y);
      if (dist < p.gravityRadius && dist < minDist) {
        minDist = dist;
        closestPlanet = p;
      }
    });

    if (closestPlanet) {
      this.tetherPlayer(closestPlanet);
    }
  }

  private tetherPlayer(planet: Planet) {
    this.isTethered = true;
    this.activePlanet = planet;
    this.tetherTime = this.time.now;
    this.linearTravelDistance = 0;
    (this.trailEmitter as any).setAlpha({ start: 0.6, end: 0 });
    
    // Prehranie zvuku uchytenia a hmatová odozva
    soundManager.playSFX('tether');
    this.triggerHaptic('light');
    
    // Nastavenie odpočtu pre nestabilné planéty
    if (planet.type === 'unstable') {
      planet.decayTime = 1.4; // 1.4 sekundy do výbuchu
      planet.decayText = this.add.text(planet.x, planet.y - planet.radius - 38, '1.4s', {
        fontFamily: 'monospace',
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#ff9900',
        stroke: '#000000',
        strokeThickness: 3
      }).setOrigin(0.5).setDepth(10);

      // Blikanie textu pre výstrahu
      this.tweens.add({
        targets: planet.decayText,
        alpha: 0.3,
        duration: 200,
        yoyo: true,
        loop: -1
      });
    }

    // Výpočet počiatočného uhla k planéte
    const dx = this.player.x - planet.x;
    const dy = this.player.y - planet.y;
    this.orbitAngle = Math.atan2(dy, dx);
    
    // Určenie smeru rotácie (podľa toho, z ktorej strany sa hráč približuje)
    // Vektorový súčin smeru letu a smeru k planéte určí smer točenia
    const toPlanetX = -dx;
    const toPlanetY = -dy;
    const crossProduct = this.playerVx * toPlanetY - this.playerVy * toPlanetX;
    
    this.orbitDirection = crossProduct > 0 ? 1 : -1;

    // Efekt zmeny gravitácie
    this.cameras.main.shake(100, 0.003);
    
    // Jemne stiahneme hráča na presný orbitálny rádius
    this.tweens.add({
      targets: this.player,
      duration: 80,
      x: planet.x + planet.radius * Math.cos(this.orbitAngle),
      y: planet.y + planet.radius * Math.sin(this.orbitAngle)
    });

    // Aktualizácia nápovedy pri zachytení planéty 2
    if (this.showTutorial && this.tutorialStep === 1) {
      this.tutorialText.setText(t('tutorial_2'));
      this.tutorialStep = 2;
    }
  }

  private releasePlayer() {
    if (!this.activePlanet) return;
    
    const p = this.activePlanet;
    this.isTethered = false;
    this.activePlanet = null;
    this.linearTravelDistance = 0;

    // Zničenie odpočtu ak existoval
    if (p.decayText) {
      p.decayText.destroy();
    }

    const duration = this.time.now - this.tetherTime;
    
    if (duration >= 50 && duration <= 220) {
      this.boostActive = true;
      this.boostTimer = 0.7;
      this.score += 20;
      this.scoreText.setText(this.score.toString());
      this.spawnFloatingText(this.player.x, this.player.y, t('perfect_slingshot'), '#00ffff', 1.2);
      soundManager.playSFX('boost');
      this.triggerHaptic('medium');
      this.updateChallengeProgress('score', this.score);
    } else {
      soundManager.playSFX('release');
      this.triggerHaptic('light');
    }

    const speedMult = this.boostActive ? 1.35 : 1.0;
    this.playerVx = -this.currentSpeed * Math.sin(this.orbitAngle) * this.orbitDirection * speedMult;
    this.playerVy = this.currentSpeed * Math.cos(this.orbitAngle) * this.orbitDirection * speedMult;

    // Obnovenie vizuálu planéty na standby režim
    p.gravityGraphics.clear();
    p.gravityGraphics.lineStyle(1.5, p.colorHex, 0.15);
    p.gravityGraphics.strokeCircle(p.x, p.y, p.gravityRadius);

    // Malý záblesk pri vymrštení
    this.cameras.main.flash(80, 0, 255, 255);

    // Aktualizácia nápovedy pri vystrelení
    if (this.showTutorial) {
      if (this.tutorialStep === 0) {
        this.tutorialText.setText(t('tutorial_1'));
        this.tutorialStep = 1;
      } else if (this.tutorialStep === 2) {
        this.tutorialText.setText(t('tutorial_3'));
        this.tutorialStep = 3;
        
        // Zmiznutie nápovedy po dokončení tutorialu
        this.tweens.add({
          targets: this.tutorialText,
          alpha: 0,
          scaleX: 0,
          scaleY: 0,
          duration: 800,
          delay: 1500,
          onComplete: () => {
            this.tutorialText.destroy();
            this.showTutorial = false;
          }
        });
      }
    }
  }

  private checkCollisions() {
    // 1. Kolízie s vesmírnym prachom (Dust)
    this.dusts.forEach(dust => {
      if (!dust.collected) {
        const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, dust.sprite.x, dust.sprite.y);
        if (dist < 30) {
          dust.collected = true;
          
          // Efekt pohltenia
          this.tweens.add({
            targets: dust.sprite,
            scaleX: 0,
            scaleY: 0,
            alpha: 0,
            duration: 150,
            onComplete: () => dust.sprite.destroy()
          });

          // Bodovanie s Combo násobiteľom
          const pointsEarned = 10 * this.comboMultiplier;
          this.score += pointsEarned;
          this.scoreText.setText(this.score.toString());

          // Uloženie mincí (vesmírneho prachu) natrvalo
          let coins = parseInt(localStorage.getItem('orbit_sling_dust_coins') || '0', 10);
          coins += 1;
          localStorage.setItem('orbit_sling_dust_coins', coins.toString());

          // Spawnovanie lietajúceho skóre textu
          let comboColor = '#ffffff';
          if (this.comboMultiplier === 2) comboColor = '#00ffff';
          else if (this.comboMultiplier === 3) comboColor = '#ffbb00';
          else if (this.comboMultiplier === 4) comboColor = '#ff5500';
          else if (this.comboMultiplier >= 5) comboColor = '#ff00ff';

          let textToShow = `+${pointsEarned}`;
          if (this.comboMultiplier > 1) {
            textToShow = `+${pointsEarned} x${this.comboMultiplier}`;
          }

          const scaleFactor = 1.0 + (this.comboMultiplier - 1) * 0.25;
          this.spawnFloatingText(dust.sprite.x, dust.sprite.y, textToShow, comboColor, scaleFactor);

          // Navýšenie násobiteľa combo a predĺženie časovača combo
          this.comboTimer = 4.0; // 4 sekundy
          const prevMultiplier = this.comboMultiplier;
          this.comboMultiplier = Math.min(5, this.comboMultiplier + 1);

          if (this.comboMultiplier !== prevMultiplier && this.comboMultiplier > 1) {
            // Animate comboText bounce/pop!
            this.tweens.add({
              targets: this.comboText,
              scale: 1.4,
              duration: 150,
              yoyo: true,
              ease: 'Back.easeOut'
            });
          }

          // Aktivácia Fever Mode pri Combo x5
          if (this.comboMultiplier >= 5) {
            if (!this.feverActive) {
              this.feverActive = true;
              this.cameras.main.flash(200, 255, 0, 127);
              this.spawnFloatingText(this.player.x, this.player.y - 25, t('fever_mode'), '#ff00ff', 1.4);
              this.player.setTint(0xff00ff); // Ružový hráč
              this.triggerHaptic('medium');
              
              // Splnenie výzvy pre Fever Mode
              this.updateChallengeProgress('fever', 1);
            }
          } else {
            this.triggerHaptic('light');
          }

          // Aktualizácia výzvy pre skóre
          this.updateChallengeProgress('score', this.score);
          
          // Prehratie zvuku pickupu
          soundManager.playSFX('pickup');

          // Vizuálne poskočenie textu skóre
          this.tweens.add({
            targets: this.scoreText,
            scale: 1.2,
            duration: 80,
            yoyo: true
          });
        }
      }
    });

    // 2. Kolízie s Power-upmi (Štít, Magnet)
    this.powerups.forEach(pow => {
      if (!pow.collected) {
        const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, pow.sprite.x, pow.sprite.y);
        if (dist < 35) {
          pow.collected = true;

          // Prehranie zvuku získania power-upu a vibrácie
          soundManager.playSFX('powerup');
          this.triggerHaptic('medium');

          // Zničenie sprite
          this.tweens.add({
            targets: pow.sprite,
            scaleX: 0,
            scaleY: 0,
            alpha: 0,
            duration: 150,
            onComplete: () => pow.sprite.destroy()
          });

          if (pow.type === 'shield') {
            this.shieldActive = true;
            this.spawnFloatingText(pow.sprite.x, pow.sprite.y, t('shield_acquired'), '#39ff14', 1.2);
          } else if (pow.type === 'magnet') {
            this.magnetActive = true;
            this.magnetTimer = 6.0; // 6 sekúnd magnetu
            this.spawnFloatingText(pow.sprite.x, pow.sprite.y, t('magnet_acquired'), '#ff007f', 1.2);
          }
        }
      }
    });

    // 3. Kolízie s asteroidmi (Hazards)
    this.asteroids.forEach(ast => {
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, ast.sprite.x, ast.sprite.y);
      if (dist < 34) {
        if (this.isInvulnerable) return; // Hráč je dočasne nezraniteľný

        if (this.shieldActive) {
          // Zachránený štítom!
          this.shieldActive = false;
          this.isInvulnerable = true;

          // Rozbitie štítu zvuk, otrasy kamery a haptika
          soundManager.playSFX('shield_break');
          this.cameras.main.shake(200, 0.015);
          this.triggerHaptic('medium');

          // Výbuch prekážky (asteroidu)
          const explosion = this.add.particles(ast.sprite.x, ast.sprite.y, 'particle', {
            speed: { min: 30, max: 120 },
            angle: { min: 0, max: 360 },
            scale: { start: 0.8, end: 0 },
            alpha: { start: 0.8, end: 0 },
            lifespan: 500,
            quantity: 15,
            blendMode: 'ADD'
          });
          this.time.delayedCall(500, () => explosion.destroy());
          
          ast.sprite.destroy();
          this.asteroids = this.asteroids.filter(a => a !== ast);

          // Blikanie hráča pre indikáciu nezraniteľnosti (0.8s)
          this.tweens.add({
            targets: this.player,
            alpha: 0.1,
            duration: 100,
            yoyo: true,
            repeat: 8,
            onComplete: () => {
              this.player.alpha = 1.0;
              this.isInvulnerable = false;
            }
          });

          this.spawnFloatingText(this.player.x, this.player.y, t('shield_broken'), '#39ff14', 1.2);
        } else {
          // Žiadny štít = Koniec hry
          this.triggerGameOver(t('reason_asteroid'));
        }
      }
    });

    // 4. Kolízie s UFO (Mimozemšťania)
    this.ufos.forEach(ufo => {
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, ufo.sprite.x, ufo.sprite.y);
      if (dist < 38) {
        if (this.isInvulnerable) return;

        // Ak sme vo Fever Mode alebo máme aktívny štít, zničíme UFO!
        if (this.feverActive) {
          ufo.sprite.destroy();
          this.ufos = this.ufos.filter(u => u !== ufo);

          this.score += 100;
          this.scoreText.setText(this.score.toString());
          this.spawnFloatingText(ufo.sprite.x, ufo.sprite.y, t('ufo_destroyed'), '#ff00ff', 1.3);

          this.createUfoExplosion(ufo.sprite.x, ufo.sprite.y);
          this.cameras.main.shake(200, 0.01);
          soundManager.playSFX('explosion');
          this.triggerHaptic('medium');

          // Výzva progress
          this.updateChallengeProgress('ufo', 1);
        } else if (this.shieldActive) {
          this.shieldActive = false;
          this.isInvulnerable = true;

          ufo.sprite.destroy();
          this.ufos = this.ufos.filter(u => u !== ufo);

          this.score += 50;
          this.scoreText.setText(this.score.toString());
          this.spawnFloatingText(ufo.sprite.x, ufo.sprite.y, t('ufo_shield'), '#39ff14', 1.2);

          this.createUfoExplosion(ufo.sprite.x, ufo.sprite.y);
          this.cameras.main.shake(200, 0.015);
          soundManager.playSFX('shield_break');
          this.triggerHaptic('medium');

          // Výzva progress
          this.updateChallengeProgress('ufo', 1);

          // Blikanie hráča pre indikáciu nezraniteľnosti (0.8s)
          this.tweens.add({
            targets: this.player,
            alpha: 0.1,
            duration: 100,
            yoyo: true,
            repeat: 8,
            onComplete: () => {
              this.player.alpha = 1.0;
              this.isInvulnerable = false;
            }
          });
        } else {
          this.triggerGameOver(t('reason_ufo'));
        }
      }
    });

    // 5. Kolízie s plazmovými projektilmi
    this.plasmas.forEach(p => {
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, p.sprite.x, p.sprite.y);
      if (dist < 22) {
        if (this.isInvulnerable) return;

        p.sprite.destroy();
        this.plasmas = this.plasmas.filter(pl => pl !== p);

        if (this.shieldActive) {
          this.shieldActive = false;
          this.isInvulnerable = true;

          this.cameras.main.shake(150, 0.01);
          soundManager.playSFX('shield_break');
          this.triggerHaptic('medium');
          this.spawnFloatingText(this.player.x, this.player.y, t('shield_saved'), '#39ff14', 1.2);

          this.tweens.add({
            targets: this.player,
            alpha: 0.1,
            duration: 100,
            yoyo: true,
            repeat: 8,
            onComplete: () => {
              this.player.alpha = 1.0;
              this.isInvulnerable = false;
            }
          });
        } else {
          this.triggerGameOver(t('reason_plasma'));
        }
      }
    });

    // 6. Kolízie s orbitujúcimi mesiacmi (Moons)
    this.moons.forEach(m => {
      if (!m.collected) {
        const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, m.sprite.x, m.sprite.y);
        if (dist < 28) {
          m.collected = true;

          // Absorpcia mesiaca animácia
          this.tweens.add({
            targets: m.sprite,
            scaleX: 0,
            scaleY: 0,
            alpha: 0,
            duration: 150,
            onComplete: () => m.sprite.destroy()
          });

          // Prehranie zvuku a haptiky
          soundManager.playSFX('pickup');
          this.triggerHaptic('medium');

          // Bodovanie
          this.score += 50;
          this.scoreText.setText(this.score.toString());
          this.spawnFloatingText(m.sprite.x, m.sprite.y, t('moon_collected'), '#cbd5e1', 1.2);

          // Šanca 35% na udelenie štítu, ak žiadny nemá
          if (!this.shieldActive && Math.random() < 0.35) {
            this.shieldActive = true;
            this.spawnFloatingText(this.player.x, this.player.y - 20, t('moon_shield'), '#39ff14', 1.2);
          }

          this.updateChallengeProgress('score', this.score);
        }
      }
    });
  }

  private activateEmergencyRescue() {
    this.rescueUsed = true;

    // Nájsť najbližšiu planétu nad hráčom (p.y < player.y)
    let closestPlanet: Planet | null = null;
    let minDist = Infinity;

    this.planets.forEach(p => {
      if (p.y < this.player.y) {
        const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, p.x, p.y);
        if (dist < minDist) {
          minDist = dist;
          closestPlanet = p;
        }
      }
    });

    if (closestPlanet) {
      // Warp efekt pre záchranu
      this.cameras.main.flash(200, 255, 0, 127); // Ružovo-purpurový flash
      this.cameras.main.shake(200, 0.015);

      // Umiestniť hráča k planéte a uchytiť lano
      this.player.x = (closestPlanet as Planet).x;
      this.player.y = (closestPlanet as Planet).y + (closestPlanet as Planet).radius;
      this.tetherPlayer(closestPlanet);

      // Zobraziť spásny text
      const isSk = (localStorage.getItem('orbit_sling_lang') || 'sk') === 'sk';
      this.spawnFloatingText(this.player.x, this.player.y - 30, isSk ? 'NÚDZOVÁ ZÁCHRANA!' : 'EMERGENCY RESCUE!', '#ff007f', 1.3);
      soundManager.playSFX('warp');
    } else {
      // Ak žiadna planéta nad hráčom nie je (nemalo by sa stať), prehráme
      this.triggerGameOver(t('reason_out_of_bounds'));
    }
  }

  private triggerGameOver(reason: string) {
    this.isGameOver = true;
    this.isTethered = false;
    this.activePlanet = null;

    // Zastavenie hudby na pozadí, spustenie explózie a vibrácií
    soundManager.stopBGM();
    soundManager.playSFX('explosion');
    this.triggerHaptic('heavy');
    
    // Upratanie nápovedy a časovača
    if (this.showTutorial && this.tutorialText) {
      this.tutorialText.destroy();
      this.showTutorial = false;
    }
    this.comboBar.clear();
    this.comboText.setText('');

    // Zastavenie emitora
    this.trailEmitter.stop();

    // Výbuch hráča (časticové efekty)
    const explosion = this.add.particles(this.player.x, this.player.y, 'particle', {
      speed: { min: 50, max: 200 },
      angle: { min: 0, max: 360 },
      scale: { start: 1, end: 0 },
      alpha: { start: 1, end: 0 },
      lifespan: 1000,
      quantity: 30,
      blendMode: 'ADD'
    });
    
    this.player.setVisible(false);
    this.cameras.main.shake(300, 0.02);

    // Save Highscore & Leaderboard
    const highscore = parseInt(localStorage.getItem('orbit_sling_highscore') || '0', 10);
    if (this.score > highscore) {
      localStorage.setItem('orbit_sling_highscore', this.score.toString());
    }

    try {
      const records = JSON.parse(localStorage.getItem('orbit_sling_leaderboard') || '[]');
      const today = new Date();
      const dateStr = `${String(today.getDate()).padStart(2, '0')}.${String(today.getMonth() + 1).padStart(2, '0')}.`;
      
      const skinName = (localStorage.getItem('orbit_sling_active_skin') || 'default').toUpperCase();
      const newRecord = {
        name: skinName === 'DEFAULT' ? 'PILOT' : skinName === 'RAINBOW' ? 'COSMIC' : skinName,
        score: this.score,
        date: dateStr
      };
      
      records.push(newRecord);
      records.sort((a: any, b: any) => b.score - a.score);
      const trimmed = records.slice(0, 5);
      localStorage.setItem('orbit_sling_leaderboard', JSON.stringify(trimmed));
    } catch (err) {
      console.warn("Failed to save highscore to leaderboard:", err);
    }

    // Zobrazenie textu Game Over po 1.2s
    this.time.delayedCall(1200, () => {
      explosion.destroy();
      
      const width = this.scale.width;
      const height = this.scale.height;
      const camY = this.cameras.main.scrollY;

      // Tmavý prekrývajúci filter zamedzujúci preklikom
      const overlay = this.add.rectangle(width / 2, camY + height / 2, width, height, 0x000000, 0.65);
      overlay.setDepth(18);
      overlay.setInteractive();

      // Hlavný panel
      const panel = this.add.graphics();
      panel.fillStyle(0x0f172a, 0.95);
      panel.lineStyle(3, 0xff3300, 0.9);
      panel.fillRoundedRect(width / 2 - 180, camY + height / 2 - 210, 360, 420, 20);
      panel.strokeRoundedRect(width / 2 - 180, camY + height / 2 - 210, 360, 420, 20);
      panel.setDepth(20);

      // Nadpis KONIEC LETU
      const titleText = this.add.text(width / 2, camY + height / 2 - 150, t('game_over'), {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '44px',
        fontStyle: 'bold',
        color: '#ff3300'
      }).setOrigin(0.5).setDepth(21);
      titleText.setShadow(0, 0, '#ff3300', 12, true, true);

      // Dôvod konca hry
      const reasonTxt = this.add.text(width / 2, camY + height / 2 - 90, reason, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '22px',
        fontStyle: 'italic',
        color: '#ffa880',
        align: 'center'
      }).setOrigin(0.5).setDepth(21);

      // Zobrazenie skóre
      const scoreTxt = this.add.text(width / 2, camY + height / 2 - 35, `${t('score')}: ${this.score}`, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '28px',
        color: '#ffffff',
        fontStyle: 'bold'
      }).setOrigin(0.5).setDepth(21);

      // Tlačidlo HRAŤ ZNOVA
      const btn1 = this.add.graphics();
      btn1.fillStyle(0x00ffff, 0.08);
      btn1.lineStyle(2, 0x00ffff, 0.85);
      btn1.strokeRoundedRect(width / 2 - 130, camY + height / 2 + 15, 260, 58, 12);
      btn1.fillRoundedRect(width / 2 - 130, camY + height / 2 + 15, 260, 58, 12);
      btn1.setDepth(20);

      const btn1Text = this.add.text(width / 2, camY + height / 2 + 44, t('play_again'), {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#ffffff'
      }).setOrigin(0.5).setDepth(21);
      btn1Text.setShadow(0, 0, '#00ffff', 8, false, true);

      const zone1 = this.add.zone(width / 2, camY + height / 2 + 44, 260, 58);
      zone1.setInteractive({ useHandCursor: true });
      zone1.setDepth(22);
      
      zone1.on('pointerover', () => {
        btn1Text.setScale(1.05);
      });
      zone1.on('pointerout', () => {
        btn1Text.setScale(1.0);
      });
      zone1.on('pointerdown', () => {
        this.cameras.main.fade(400, 10, 13, 22);
        this.cameras.main.once('camerafadeoutcomplete', () => {
          this.scene.restart();
        });
      });

      // Tlačidlo UKONČIŤ LET
      const btn2 = this.add.graphics();
      btn2.fillStyle(0x475569, 0.15);
      btn2.lineStyle(2, 0x64748b, 0.85);
      btn2.strokeRoundedRect(width / 2 - 130, camY + height / 2 + 85, 260, 58, 12);
      btn2.fillRoundedRect(width / 2 - 130, camY + height / 2 + 85, 260, 58, 12);
      btn2.setDepth(20);

      const btn2Text = this.add.text(width / 2, camY + height / 2 + 114, t('quit'), {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#ffffff'
      }).setOrigin(0.5).setDepth(21);

      const zone2 = this.add.zone(width / 2, camY + height / 2 + 114, 260, 58);
      zone2.setInteractive({ useHandCursor: true });
      zone2.setDepth(22);

      zone2.on('pointerover', () => {
        btn2Text.setScale(1.05);
      });
      zone2.on('pointerout', () => {
        btn2Text.setScale(1.0);
      });
      zone2.on('pointerdown', () => {
        this.cameras.main.fade(400, 10, 13, 22);
        this.cameras.main.once('camerafadeoutcomplete', () => {
          this.scene.start('MenuScene');
        });
      });
    });
  }

  private spawnPlanet(x: number, y: number, radius = 50, type: 'normal' | 'unstable' | 'blackhole' = 'normal'): Planet {
    const planetTypes = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
    const planetName = planetTypes[this.solarPlanetIndex % planetTypes.length];
    
    let actualRadius = radius;
    let colorHex = 0x00f0ff;
    
    if (type !== 'blackhole') {
      if (planetName === 'mercury') { actualRadius = 46; colorHex = 0x94a3b8; }
      else if (planetName === 'venus') { actualRadius = 54; colorHex = 0xffd700; }
      else if (planetName === 'earth') { actualRadius = 58; colorHex = 0x00d2ff; }
      else if (planetName === 'mars') { actualRadius = 50; colorHex = 0xff3300; }
      else if (planetName === 'jupiter') { actualRadius = 72; colorHex = 0xff9900; }
      else if (planetName === 'saturn') { actualRadius = 65; colorHex = 0xffcc00; }
      else if (planetName === 'uranus') { actualRadius = 56; colorHex = 0x00ffff; }
      else if (planetName === 'neptune') { actualRadius = 54; colorHex = 0x0066ff; }
      
      this.solarPlanetIndex++;
    } else {
      actualRadius = 34;
      colorHex = 0xcc00ff;
    }

    const textureKey = type === 'blackhole' ? 'planet_blackhole' : 'planet_' + planetName;
    const sprite = this.add.sprite(x, y, textureKey);
    sprite.setDepth(2);
    
    const gravityRadius = actualRadius * 4.2;

    const gravityGraphics = this.add.graphics();
    gravityGraphics.lineStyle(1.5, colorHex, 0.15);
    gravityGraphics.strokeCircle(x, y, gravityRadius);
    gravityGraphics.setDepth(1);

    const planet: Planet = {
      x, y, radius: actualRadius, gravityRadius, sprite, gravityGraphics, type, colorHex
    };

    const planetHasMoons = ['earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
    if (type !== 'blackhole' && planetHasMoons.includes(planetName) && Math.random() < 0.45) {
      const moonSprite = this.add.sprite(x, y, 'moon');
      moonSprite.setDepth(2);
      
      const moon: Moon = {
        sprite: moonSprite,
        planet: planet,
        orbitDistance: actualRadius * 2.2,
        angle: Phaser.Math.FloatBetween(0, Math.PI * 2),
        speed: Phaser.Math.FloatBetween(1.0, 1.8) * (Math.random() < 0.5 ? 1 : -1),
        collected: false
      };
      
      this.moons.push(moon);
    }

    this.planets.push(planet);
    return planet;
  }

  private generateNextSegment() {
    // Generovanie ďalšej planéty v predpísanej výške
    const targetY = this.lastGeneratedY - Phaser.Math.Between(this.minPlanetDistance, this.maxPlanetDistance);
    const screenWidth = this.scale.width;
    
    // Vyhneme sa príliš blízkemu umiestneniu k okrajom pre plynulé točenie
    const targetX = Phaser.Math.Between(150, screenWidth - 150);

    // Výber typu planéty na základe náročnosti (skóre)
    let planetType: 'normal' | 'unstable' | 'blackhole' = 'normal';
    if (this.score >= 50) {
      const rand = Math.random();
      const blackholeChance = this.score >= 150 ? 0.25 : 0.12;
      const unstableChance = this.score >= 150 ? 0.28 : 0.18;
      
      if (rand < blackholeChance) {
        planetType = 'blackhole';
      } else if (rand < blackholeChance + unstableChance) {
        planetType = 'unstable';
      }
    }

    let radius = Phaser.Math.Between(45, 60);
    if (planetType === 'blackhole') radius = 28;
    else if (planetType === 'unstable') radius = 48;

    const planet = this.spawnPlanet(targetX, targetY, radius, planetType);

    // Spawnovanie kozmických hmlovín na pozadí (šanca 35% na segment)
    if (Math.random() < 0.35) {
      const nebX = Phaser.Math.Between(0, screenWidth);
      const nebY = targetY + Phaser.Math.Between(0, this.minPlanetDistance);
      const key = Math.random() < 0.5 ? 'nebula_blue' : 'nebula_pink';
      const scale = Phaser.Math.FloatBetween(3.5, 5.0);
      
      const neb = this.add.sprite(nebX, nebY, key);
      neb.setScrollFactor(0.05);
      neb.setScale(scale);
      neb.setAlpha(Phaser.Math.FloatBetween(0.12, 0.28));
      neb.setDepth(0);
      this.bgNebulas.push(neb);
    }

    // Spawnovanie parallax hviezd na pozadí (12 na segment)
    for (let i = 0; i < 12; i++) {
      const starX = Phaser.Math.Between(0, screenWidth);
      const starY = targetY + Phaser.Math.Between(0, this.minPlanetDistance);
      
      // Rôzne scrollovacie faktory pre 3D paralaxný efekt
      const scrollFactor = Math.random() < 0.6 ? 0.15 : 0.45;
      const scale = scrollFactor === 0.15 ? Phaser.Math.FloatBetween(0.15, 0.3) : Phaser.Math.FloatBetween(0.35, 0.55);
      const alpha = scrollFactor === 0.15 ? Phaser.Math.FloatBetween(0.25, 0.5) : Phaser.Math.FloatBetween(0.5, 0.85);
      
      const starSprite = this.add.sprite(starX, starY, 'particle');
      starSprite.setScrollFactor(scrollFactor);
      starSprite.setScale(scale);
      starSprite.setAlpha(alpha);
      starSprite.setDepth(0); // Za hracou vrstvou

      // Tónovanie stredne blízkych hviezd pre neónový vzhľad hmloviny
      if (scrollFactor === 0.45) {
        const randTint = Math.random();
        if (randTint < 0.3) starSprite.setTint(0xff00ff); // Ružovo-fialová
        else if (randTint < 0.6) starSprite.setTint(0x00ffff); // Cyan
      }

      this.bgStars.push({ sprite: starSprite, scrollFactor });
    }

    // Spawnovanie bodov (Dust) pozdĺž dráhy k planéte
    const dustCount = Phaser.Math.Between(1, 3);
    for (let i = 1; i <= dustCount; i++) {
      const ratio = i / (dustCount + 1);
      // Umiestnenie niekde na ceste medzi starým Y a novým Y s malou X odchýlkou
      const dX = targetX + (Phaser.Math.Between(-60, 60));
      const dY = this.lastGeneratedY - (this.lastGeneratedY - targetY) * ratio;
      
      const dustSprite = this.add.sprite(dX, dY, 'dust');
      dustSprite.setDepth(2);
      
      // Jemná animácia otáčania bodu
      this.tweens.add({
        targets: dustSprite,
        angle: 360,
        duration: 3000,
        loop: -1
      });

      this.dusts.push({ sprite: dustSprite, collected: false });
    }

    // Spawnovanie power-upov (štít alebo magnet) - šanca 18% na segment
    if (Math.random() < 0.18) {
      const powX = Phaser.Math.Between(150, screenWidth - 150);
      const powY = targetY + Phaser.Math.Between(50, 150);
      const type = Math.random() < 0.5 ? 'shield' : 'magnet';
      
      const powerupSprite = this.add.sprite(powX, powY, type);
      powerupSprite.setDepth(2);

      // Pekná plávajúca animácia
      this.tweens.add({
        targets: powerupSprite,
        y: powY - 14,
        duration: 1200,
        yoyo: true,
        loop: -1,
        ease: 'Sine.easeInOut'
      });

      this.powerups.push({
        sprite: powerupSprite,
        type,
        collected: false
      });
    }

    // Spawnovanie prekážok (Asteroidy) - ich výskyt stúpa so skóre
    const spawnChance = Math.min(0.85, 0.2 + (this.score / 300));
    if (Math.random() < spawnChance) {
      const astX = Phaser.Math.Between(80, screenWidth - 80);
      const astY = targetY + Phaser.Math.Between(100, 200);
      const astSprite = this.add.sprite(astX, astY, 'asteroid');
      astSprite.setDepth(2);

      // Bočný pohyb (vlnenie) pre zvýšenie dynamiky prekážky
      const speedFactor = Math.min(1.8, 1.0 + (this.score / 500));
      const vx = Phaser.Math.Between(-80, 80) * speedFactor;
      const vy = Phaser.Math.Between(-20, 20) * speedFactor;
      const rotSpeed = Phaser.Math.FloatBetween(-2.0, 2.0);

      this.asteroids.push({
        sprite: astSprite, vx, vy, rotSpeed
      });
    }

    // Spawnovanie UFO (Mimozemšťania) - pri skóre >= 75, šanca 25% na segment
    if (this.score >= 75 && Math.random() < 0.25) {
      const ufoX = Phaser.Math.Between(150, screenWidth - 150);
      const ufoY = targetY + Phaser.Math.Between(80, 220);
      const ufoSprite = this.add.sprite(ufoX, ufoY, 'ufo');
      ufoSprite.setDepth(2);

      this.ufos.push({
        sprite: ufoSprite,
        centerX: ufoX,
        shootTimer: Phaser.Math.FloatBetween(1.0, 2.2), // Prvý výstrel skôr
        widthRange: Phaser.Math.Between(80, 140),
        speed: Phaser.Math.FloatBetween(1.5, 3.0)
      });
    }

    // Spawnovanie Portálov (Wormhole Pairs) - šanca 16% nad skóre 40
    if (this.score >= 40 && Math.random() < 0.16) {
      const portX = Phaser.Math.Between(150, screenWidth - 150);
      const portInY = targetY + 80;
      const portOutY = targetY - 240;

      const inSprite = this.add.sprite(portX, portInY, 'portal_in');
      const outSprite = this.add.sprite(portX, portOutY, 'portal_out');
      inSprite.setDepth(2);
      outSprite.setDepth(2);

      // Otáčanie portálov
      this.tweens.add({
        targets: [inSprite, outSprite],
        angle: 360,
        duration: 2500,
        loop: -1
      });

      // Vykreslenie prerušovanej spojovacej čiary
      const lineGraphics = this.add.graphics();
      lineGraphics.lineStyle(1.5, 0x0099ff, 0.4);
      lineGraphics.setDepth(1);
      for (let y = portOutY + 20; y < portInY - 20; y += 15) {
        lineGraphics.lineBetween(portX, y, portX, y + 8);
      }

      this.portals.push({
        inSprite, outSprite, lineGraphics, active: true
      });
    }

    this.lastGeneratedY = targetY;
  }

  private cleanupOldObjects() {
    // Odstránenie prečistených objektov pod viditeľnou časťou kamery
    const viewBottom = this.cameras.main.scrollY + this.scale.height;
    const threshold = viewBottom + 250;

    // Vyčisti planéty
    this.planets = this.planets.filter(p => {
      if (p.y > threshold) {
        p.sprite.destroy();
        p.gravityGraphics.destroy();
        if (p.decayText) p.decayText.destroy();
        return false;
      }
      return true;
    });

    // Vyčisti body
    this.dusts = this.dusts.filter(d => {
      if (d.sprite.active && d.sprite.y > threshold) {
        d.sprite.destroy();
        return false;
      }
      return d.sprite.active;
    });

    // Vyčisti power-upy
    this.powerups = this.powerups.filter(pow => {
      if (pow.sprite.active && pow.sprite.y > threshold) {
        pow.sprite.destroy();
        return false;
      }
      return pow.sprite.active;
    });

    // Vyčisti hviezdy na pozadí (podľa их relativného posunu kamery)
    this.bgStars = this.bgStars.filter(star => {
      const starRenderY = star.sprite.y - (this.cameras.main.scrollY * (1 - star.scrollFactor));
      if (starRenderY > this.scale.height + 300) {
        star.sprite.destroy();
        return false;
      }
      return true;
    });

    // Vyčisti asteroidy
    this.asteroids = this.asteroids.filter(a => {
      if (a.sprite.y > threshold) {
        a.sprite.destroy();
        return false;
      }
      return true;
    });

    // Vyčisti UFO
    this.ufos = this.ufos.filter(u => {
      if (u.sprite.y > threshold) {
        u.sprite.destroy();
        return false;
      }
      return true;
    });

    // Vyčisti projektily (plazmu) pod alebo vysoko nad kamerou
    this.plasmas = this.plasmas.filter(p => {
      if (p.sprite.y > threshold || p.sprite.y < this.cameras.main.scrollY - 100) {
        p.sprite.destroy();
        return false;
      }
      return true;
    });

    // Vyčisti portály (modrý/oranžový warp pár)
    this.portals = this.portals.filter(p => {
      if (p.inSprite.y > threshold) {
        p.inSprite.destroy();
        p.outSprite.destroy();
        p.lineGraphics.destroy();
        return false;
      }
      return true;
    });

    // Vyčisti mesiace
    this.moons = this.moons.filter(m => {
      if (m.sprite.active && m.sprite.y > threshold) {
        m.sprite.destroy();
        return false;
      }
      return m.sprite.active;
    });

    // Vyčisti hmloviny na pozadí
    this.bgNebulas = this.bgNebulas.filter(n => {
      const nebRenderY = n.y - (this.cameras.main.scrollY * (1 - 0.05));
      if (nebRenderY > this.scale.height + 400) {
        n.destroy();
        return false;
      }
      return true;
    });
  }

  private spawnFloatingText(x: number, y: number, text: string, color = '#ffffff', scaleFactor = 1.0) {
    const baseFontSize = 24;
    const computedFontSize = Math.round(baseFontSize * scaleFactor);
    const fText = this.add.text(x, y, text, {
      fontFamily: 'system-ui, sans-serif',
      fontSize: `${computedFontSize}px`,
      fontStyle: 'bold',
      color: color,
      stroke: '#000000',
      strokeThickness: Math.round(4 * scaleFactor)
    }).setOrigin(0.5);
    fText.setShadow(0, 0, color, Math.round(8 * scaleFactor), true, true);
    fText.setDepth(10);
    
    fText.setScale(0.7);
    this.tweens.add({
      targets: fText,
      y: y - 60,
      alpha: 0,
      scaleX: 1.25,
      scaleY: 1.25,
      duration: 1000,
      ease: 'Cubic.easeOut',
      onComplete: () => fText.destroy()
    });
  }

  private createUfoExplosion(x: number, y: number) {
    const explosion = this.add.particles(x, y, 'particle', {
      speed: { min: 40, max: 160 },
      angle: { min: 0, max: 360 },
      scale: { start: 1.1, end: 0 },
      alpha: { start: 0.9, end: 0 },
      lifespan: 600,
      quantity: 20,
      blendMode: 'ADD',
      tint: 0x00ff66
    });
    this.time.delayedCall(600, () => explosion.destroy());
  }

  private createWarpParticles(x: number, y: number, color: number) {
    const warpPart = this.add.particles(x, y, 'particle', {
      speed: { min: 60, max: 180 },
      angle: { min: 0, max: 360 },
      scale: { start: 1.0, end: 0 },
      alpha: { start: 0.9, end: 0 },
      lifespan: 600,
      quantity: 25,
      blendMode: 'ADD',
      tint: color
    });
    this.time.delayedCall(600, () => warpPart.destroy());
  }

  private updateChallengeProgress(type: string, amount: number) {
    try {
      const activeIds: string[] = JSON.parse(localStorage.getItem('orbit_sling_active_challenges') || '[]');
      const progress: Record<string, number> = JSON.parse(localStorage.getItem('orbit_sling_challenge_progress') || '{}');
      
      activeIds.forEach(id => {
        const challenge = ALL_CHALLENGES.find(c => c.id === id);
        if (challenge && challenge.type === type) {
          const current = progress[id] || 0;
          if (current < challenge.target) {
            // Pre skóre chceme nastaviť absolútnu hodnotu, pre iné inkrementovať
            const newVal = type === 'score' ? Math.min(challenge.target, amount) : Math.min(challenge.target, current + amount);
            progress[id] = newVal;
            
            // Ak bola práve úspešne dokončená
            if (newVal >= challenge.target && current < challenge.target) {
              // Odmeniť hráča (+30 mincí)
              let coins = parseInt(localStorage.getItem('orbit_sling_dust_coins') || '0', 10);
              coins += 30;
              localStorage.setItem('orbit_sling_dust_coins', coins.toString());

               // Floating oznam na mieste hráča
              this.spawnFloatingText(this.player.x, this.player.y - 45, 'VÝZVA SPLNENÁ! +30 ✨', '#ffd700', 1.3);
              soundManager.playSFX('powerup');
              this.triggerHaptic('medium');
            }
          }
        }
      });
      
      localStorage.setItem('orbit_sling_challenge_progress', JSON.stringify(progress));
    } catch (e) {
      console.warn("Challenge update failed:", e);
    }
  }

  private triggerHaptic(type: 'light' | 'medium' | 'heavy') {
    if (navigator.vibrate) {
      if (type === 'light') navigator.vibrate(15);
      else if (type === 'medium') navigator.vibrate(40);
      else if (type === 'heavy') navigator.vibrate(120);
    }
  }
}
