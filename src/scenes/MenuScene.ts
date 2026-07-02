import 'phaser';
import { soundManager } from '../utils/SoundManager';
import { t } from '../utils/Translations';

interface Challenge {
  id: string;
  translationKey: 'challenge_score' | 'challenge_ufo' | 'challenge_fever' | 'challenge_portal';
  target: number;
  type: string;
}

const ALL_CHALLENGES: Challenge[] = [
  { id: 'score_100', translationKey: 'challenge_score', target: 100, type: 'score' },
  { id: 'destroy_ufo', translationKey: 'challenge_ufo', target: 1, type: 'ufo' },
  { id: 'fever_mode', translationKey: 'challenge_fever', target: 1, type: 'fever' },
  { id: 'use_portal', translationKey: 'challenge_portal', target: 1, type: 'portal' }
];

const SKINS = [
  { id: 'default', name: 'NEON CYAN', color: '#00ffff', cost: 0 },
  { id: 'red', name: 'PLASMA RED', color: '#ff3300', cost: 80 },
  { id: 'purple', name: 'VORTEX PURPLE', color: '#cc00ff', cost: 150 },
  { id: 'rainbow', name: 'COSMIC RAINBOW', color: '#ff007f', cost: 280 }
];

export class MenuScene extends Phaser.Scene {
  private coinText!: Phaser.GameObjects.Text;
  private shopContainer: Phaser.GameObjects.Container | null = null;
  private cardContainer: Phaser.GameObjects.Container | null = null;
  private activeTab: 'challenges' | 'records' | 'info' = 'challenges';

  constructor() {
    super('MenuScene');
  }

  initData() {
    if (!localStorage.getItem('orbit_sling_lang')) {
      localStorage.setItem('orbit_sling_lang', 'sk');
    }
    if (!localStorage.getItem('orbit_sling_dust_coins')) {
      localStorage.setItem('orbit_sling_dust_coins', '0');
    }
    if (!localStorage.getItem('orbit_sling_unlocked_skins')) {
      localStorage.setItem('orbit_sling_unlocked_skins', JSON.stringify(['default']));
    }
    if (!localStorage.getItem('orbit_sling_active_skin')) {
      localStorage.setItem('orbit_sling_active_skin', 'default');
    }
    
    // Inicializácia výziev
    if (!localStorage.getItem('orbit_sling_active_challenges')) {
      const shuffled = [...ALL_CHALLENGES].sort(() => 0.5 - Math.random());
      const selected = shuffled.slice(0, 3).map(c => c.id);
      localStorage.setItem('orbit_sling_active_challenges', JSON.stringify(selected));
    }
    if (!localStorage.getItem('orbit_sling_challenge_progress')) {
      localStorage.setItem('orbit_sling_challenge_progress', JSON.stringify({}));
    }

    // Inicializácia siene slávy
    if (!localStorage.getItem('orbit_sling_leaderboard')) {
      const defaultLeaderboard = [
        { score: 100, date: '28.06.', name: 'APOLLO' },
        { score: 70, date: '28.06.', name: 'SPUTNIK' },
        { score: 40, date: '28.06.', name: 'VOYAGER' }
      ];
      localStorage.setItem('orbit_sling_leaderboard', JSON.stringify(defaultLeaderboard));
    }
  }

  create() {
    this.initData();

    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Pridanie jemného časticového pozadia
    const particles = this.add.particles(0, 0, 'particle', {
      x: { min: 0, max: width },
      y: { min: 0, max: height },
      speed: { min: 5, max: 15 },
      angle: { min: 0, max: 360 },
      scale: { start: 0.2, end: 0 },
      alpha: { start: 0.15, end: 0 },
      lifespan: { min: 5000, max: 10000 },
      frequency: 200
    });
    particles.setDepth(0);

    // Titulok hry
    const titleText = this.add.text(width / 2, height * 0.16, t('title'), {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '64px',
      fontStyle: 'bold',
      color: '#ffffff'
    }).setOrigin(0.5);
    titleText.setShadow(0, 0, '#00ffff', 20, true, true);

    const subTitle = this.add.text(width / 2, height * 0.22, t('subtitle'), {
      fontFamily: 'monospace',
      fontSize: '26px',
      color: '#00f0ff',
      letterSpacing: 4
    }).setOrigin(0.5);
    subTitle.setShadow(0, 0, '#00f0ff', 5, false, true);

    // Mince / Vesmírny prach
    const coins = localStorage.getItem('orbit_sling_dust_coins') || '0';
    this.coinText = this.add.text(width / 2, height * 0.28, `✨ ${t('dust_coins')}: ${coins}`, {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '32px',
      fontStyle: 'bold',
      color: '#ffd700'
    }).setOrigin(0.5);
    this.coinText.setShadow(0, 0, '#ffd700', 8, false, true);

    // Highscore z localStorage
    const highscore = localStorage.getItem('orbit_sling_highscore') || '0';
    this.add.text(width / 2, height * 0.33, `${t('highscore')}: ${highscore}`, {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '26px',
      color: '#64748b'
    }).setOrigin(0.5);

    // Tlačidlo Jazyka (Language toggle) vpravo hore
    const currentLang = localStorage.getItem('orbit_sling_lang') || 'sk';
    const langBtnBg = this.add.graphics();
    langBtnBg.fillStyle(0x00f0ff, 0.08);
    langBtnBg.lineStyle(1.5, 0x00f0ff, 0.85);
    langBtnBg.strokeRoundedRect(width - 90, 25, 70, 42, 8);
    langBtnBg.fillRoundedRect(width - 90, 25, 70, 42, 8);

    const langText = this.add.text(width - 55, 46, currentLang.toUpperCase(), {
      fontFamily: 'monospace',
      fontSize: '20px',
      fontStyle: 'bold',
      color: '#ffffff'
    }).setOrigin(0.5);

    const langZone = this.add.zone(width - 55, 46, 80, 50).setInteractive({ useHandCursor: true });
    langZone.on('pointerdown', () => {
      const nextLang = currentLang === 'sk' ? 'en' : 'sk';
      localStorage.setItem('orbit_sling_lang', nextLang);
      soundManager.playSFX('pickup');
      this.scene.restart();
    });

    // ZOBRAZENIE SPODNEJ KARTY (Výzvy / Sieň slávy)
    this.drawBottomCard(width, height);

    // Tlačidlo HRAŤ (ŠTART)
    const playBtnBg = this.add.graphics();
    const btnWidth = 260;
    const btnHeight = 68;
    const btnX = width / 2 - btnWidth / 2;
    const btnY = height * 0.70 - btnHeight / 2;

    playBtnBg.fillStyle(0x00ffff, 0.05);
    playBtnBg.lineStyle(2, 0x00ffff, 0.8);
    playBtnBg.strokeRoundedRect(btnX, btnY, btnWidth, btnHeight, 15);
    playBtnBg.fillRoundedRect(btnX, btnY, btnWidth, btnHeight, 15);

    const playText = this.add.text(width / 2, height * 0.70, t('start'), {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '34px',
      fontStyle: 'bold',
      color: '#ffffff'
    }).setOrigin(0.5);
    playText.setShadow(0, 0, '#00ffff', 10, false, true);

    const playZone = this.add.zone(width / 2, height * 0.70, btnWidth, btnHeight);
    playZone.setInteractive({ useHandCursor: true });

    playZone.on('pointerover', () => {
      playBtnBg.clear();
      playBtnBg.fillStyle(0x00ffff, 0.15);
      playBtnBg.lineStyle(3, 0x00ffff, 1);
      playBtnBg.strokeRoundedRect(btnX, btnY, btnWidth, btnHeight, 15);
      playBtnBg.fillRoundedRect(btnX, btnY, btnWidth, btnHeight, 15);
      playText.setScale(1.05);
    });

    playZone.on('pointerout', () => {
      playBtnBg.clear();
      playBtnBg.fillStyle(0x00ffff, 0.05);
      playBtnBg.lineStyle(2, 0x00ffff, 0.8);
      playBtnBg.strokeRoundedRect(btnX, btnY, btnWidth, btnHeight, 15);
      playBtnBg.fillRoundedRect(btnX, btnY, btnWidth, btnHeight, 15);
      playText.setScale(1);
    });

    playZone.on('pointerdown', () => {
      soundManager.startBGM();
      this.cameras.main.fade(500, 10, 13, 22);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start('GameScene');
      });
    });

    // Tlačidlo OBCHOD
    const shopBtnBg = this.add.graphics();
    const shopBtnY = height * 0.79 - btnHeight / 2;

    shopBtnBg.fillStyle(0xff007f, 0.05);
    shopBtnBg.lineStyle(2, 0xff007f, 0.8);
    shopBtnBg.strokeRoundedRect(btnX, shopBtnY, btnWidth, btnHeight, 15);
    shopBtnBg.fillRoundedRect(btnX, shopBtnY, btnWidth, btnHeight, 15);

    const shopText = this.add.text(width / 2, height * 0.79, t('shop'), {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '32px',
      fontStyle: 'bold',
      color: '#ffffff'
    }).setOrigin(0.5);
    shopText.setShadow(0, 0, '#ff007f', 10, false, true);

    const shopZone = this.add.zone(width / 2, height * 0.79, btnWidth, btnHeight);
    shopZone.setInteractive({ useHandCursor: true });

    shopZone.on('pointerover', () => {
      shopBtnBg.clear();
      shopBtnBg.fillStyle(0xff007f, 0.15);
      shopBtnBg.lineStyle(3, 0xff007f, 1);
      shopBtnBg.strokeRoundedRect(btnX, shopBtnY, btnWidth, btnHeight, 15);
      shopBtnBg.fillRoundedRect(btnX, shopBtnY, btnWidth, btnHeight, 15);
      shopText.setScale(1.05);
    });

    shopZone.on('pointerout', () => {
      shopBtnBg.clear();
      shopBtnBg.fillStyle(0xff007f, 0.05);
      shopBtnBg.lineStyle(2, 0xff007f, 0.8);
      shopBtnBg.strokeRoundedRect(btnX, shopBtnY, btnWidth, btnHeight, 15);
      shopBtnBg.fillRoundedRect(btnX, shopBtnY, btnWidth, btnHeight, 15);
      shopText.setScale(1);
    });

    shopZone.on('pointerdown', () => {
      soundManager.playSFX('tether');
      this.openShop(width, height);
    });

    // Inštrukcia pre používateľov
    this.add.text(width / 2, height * 0.90, t('instruction'), {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '22px',
      color: '#475569',
      align: 'center'
    }).setOrigin(0.5);
  }

  private drawBottomCard(width: number, height: number) {
    if (this.cardContainer) {
      this.cardContainer.destroy();
      this.cardContainer = null;
    }

    this.cardContainer = this.add.container(0, 0);

    const cardY = height * 0.355;
    const cardH = this.activeTab === 'info' ? 390 : 210;

    // Karta pozadie
    const bgG = this.add.graphics();
    bgG.fillStyle(0x0f172a, 0.6);
    bgG.lineStyle(1.5, 0x334155, 0.5);
    bgG.fillRoundedRect(40, cardY, width - 80, cardH, 12);
    bgG.strokeRoundedRect(40, cardY, width - 80, cardH, 12);
    this.cardContainer.add(bgG);

    // Kreslenie Tab headers
    const tab1X = width * 0.22;
    const tab2X = width * 0.50;
    const tab3X = width * 0.78;
    const tabY = cardY + 22;

    const chalActive = this.activeTab === 'challenges';
    const recActive = this.activeTab === 'records';
    const infoActive = this.activeTab === 'info';

    const tab1Text = this.add.text(tab1X, tabY, t('challenges'), {
      fontFamily: 'monospace',
      fontSize: '22px',
      fontStyle: 'bold',
      color: chalActive ? '#ffd700' : '#475569',
      letterSpacing: 1
    }).setOrigin(0.5);
    this.cardContainer.add(tab1Text);

    const tab2Text = this.add.text(tab2X, tabY, t('records'), {
      fontFamily: 'monospace',
      fontSize: '22px',
      fontStyle: 'bold',
      color: recActive ? '#ffd700' : '#475569',
      letterSpacing: 1
    }).setOrigin(0.5);
    this.cardContainer.add(tab2Text);

    const tab3Text = this.add.text(tab3X, tabY, t('tab_info'), {
      fontFamily: 'monospace',
      fontSize: '22px',
      fontStyle: 'bold',
      color: infoActive ? '#ffd700' : '#475569',
      letterSpacing: 1
    }).setOrigin(0.5);
    this.cardContainer.add(tab3Text);

    // Podčiarknutie aktívneho tabu
    const lineG = this.add.graphics();
    lineG.lineStyle(2, 0xff007f, 0.95);
    const activeX = chalActive ? tab1X : (recActive ? tab2X : tab3X);
    lineG.lineBetween(activeX - 45, tabY + 14, activeX + 45, tabY + 14);
    this.cardContainer.add(lineG);

    // Interaktívne zóny pre prepínanie tabov
    const zone1 = this.add.zone(tab1X, tabY, 130, 44).setInteractive({ useHandCursor: true });
    zone1.on('pointerdown', () => {
      if (this.activeTab !== 'challenges') {
        this.activeTab = 'challenges';
        soundManager.playSFX('pickup');
        this.drawBottomCard(width, height);
      }
    });
    this.cardContainer.add(zone1);

    const zone2 = this.add.zone(tab2X, tabY, 130, 44).setInteractive({ useHandCursor: true });
    zone2.on('pointerdown', () => {
      if (this.activeTab !== 'records') {
        this.activeTab = 'records';
        soundManager.playSFX('pickup');
        this.drawBottomCard(width, height);
      }
    });
    this.cardContainer.add(zone2);

    const zone3 = this.add.zone(tab3X, tabY, 130, 44).setInteractive({ useHandCursor: true });
    zone3.on('pointerdown', () => {
      if (this.activeTab !== 'info') {
        this.activeTab = 'info';
        soundManager.playSFX('pickup');
        this.drawBottomCard(width, height);
      }
    });
    this.cardContainer.add(zone3);

    // RENDER OBSAHU
    if (chalActive) {
      // 1. Zobrazenie výziev
      const activeIds: string[] = JSON.parse(localStorage.getItem('orbit_sling_active_challenges') || '[]');
      const progress: Record<string, number> = JSON.parse(localStorage.getItem('orbit_sling_challenge_progress') || '{}');
      const isSk = (localStorage.getItem('orbit_sling_lang') || 'sk') === 'sk';

      activeIds.forEach((id, idx) => {
        const challenge = ALL_CHALLENGES.find(c => c.id === id);
        if (challenge) {
          const currentVal = progress[id] || 0;
          const isCompleted = currentVal >= challenge.target;
          const checkbox = isCompleted ? '✅ ' : '⬜ ';
          const progressStr = isCompleted ? (isSk ? ' (SPLNENÉ!)' : ' (COMPLETED!)') : ` (${currentVal}/${challenge.target})`;
          const challengeText = t(challenge.translationKey);

          const txt = this.add.text(50, tabY + 42 + idx * 42, checkbox + challengeText + progressStr, {
            fontFamily: 'system-ui, sans-serif',
            fontSize: '20px',
            color: isCompleted ? '#22c55e' : '#94a3b8',
            fontStyle: 'bold'
          });
          this.cardContainer!.add(txt);
        }
      });
    } else if (recActive) {
      // 2. Zobrazenie siene slávy (Leaderboard)
      try {
        const records: { name: string; score: number; date: string }[] = JSON.parse(localStorage.getItem('orbit_sling_leaderboard') || '[]');
        const sorted = [...records].sort((a, b) => b.score - a.score).slice(0, 4);

        if (sorted.length === 0) {
          const emptyTxt = this.add.text(width / 2, tabY + 60, t('no_records'), {
            fontFamily: 'monospace',
            fontSize: '18px',
            color: '#64748b'
          }).setOrigin(0.5);
          this.cardContainer.add(emptyTxt);
        } else {
          sorted.forEach((rec, idx) => {
            const placeTxt = this.add.text(60, tabY + 42 + idx * 38, `${idx + 1}.`, {
              fontFamily: 'monospace',
              fontSize: '22px',
              color: idx === 0 ? '#ffd700' : idx === 1 ? '#cbd5e1' : '#b45309',
              fontStyle: 'bold'
            });
            this.cardContainer!.add(placeTxt);

            const pilotTxt = this.add.text(110, tabY + 42 + idx * 38, rec.name, {
              fontFamily: 'system-ui, sans-serif',
              fontSize: '20px',
              fontStyle: 'bold',
              color: '#ffffff'
            });
            this.cardContainer!.add(pilotTxt);

            const scoreTxt = this.add.text(width - 230, tabY + 42 + idx * 38, `${rec.score} ${t('points')}`, {
              fontFamily: 'monospace',
              fontSize: '20px',
              color: '#00ffff'
            });
            this.cardContainer!.add(scoreTxt);

            const dateTxt = this.add.text(width - 130, tabY + 42 + idx * 38, rec.date, {
              fontFamily: 'monospace',
              fontSize: '18px',
              color: '#475569'
            });
            this.cardContainer!.add(dateTxt);
          });
        }
      } catch (err) {
        console.warn(err);
      }
    } else if (infoActive) {
      // 3. Zobrazenie obrázkového návodu a legendy predmetov
      this.drawInfoTabContent(width, tabY);
    }
  }

  private drawInfoTabContent(width: number, tabY: number) {
    if (!this.cardContainer) return;

    // 1. OBRÁZKOVÝ NÁVOD (Mini schéma hrateľnosti)
    const diagG = this.add.graphics();
    diagG.fillStyle(0x00f0ff, 0.15);
    diagG.lineStyle(1.5, 0x00f0ff, 0.7);
    
    const diagX = 90;
    const diagY = tabY + 80;
    diagG.fillCircle(diagX, diagY, 18);
    diagG.strokeCircle(diagX, diagY, 18);
    
    diagG.lineStyle(1, 0x00f0ff, 0.45);
    diagG.strokeCircle(diagX, diagY, 36);
    
    const playerAngle = -0.7;
    const px = diagX + 18 * Math.cos(playerAngle);
    const py = diagY + 18 * Math.sin(playerAngle);
    diagG.fillStyle(0xffffff, 1);
    diagG.fillCircle(px, py, 5);
    
    diagG.lineStyle(1.5, 0x00f0ff, 0.65);
    const tx = -Math.sin(playerAngle);
    const ty = Math.cos(playerAngle);
    for (let i = 1; i <= 3; i++) {
      diagG.fillCircle(px + tx * (i * 15), py + ty * (i * 15), 3);
    }
    this.cardContainer.add(diagG);

    const labelTether = this.add.text(160, tabY + 54, t('info_tether'), {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '18px',
      fontStyle: 'bold',
      color: '#00ffff'
    });
    this.cardContainer.add(labelTether);

    const labelShoot = this.add.text(160, tabY + 86, t('info_shoot'), {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '18px',
      fontStyle: 'bold',
      color: '#ffffff'
    });
    this.cardContainer.add(labelShoot);

    const sep = this.add.graphics();
    sep.lineStyle(1, 0x334155, 0.5);
    sep.lineBetween(50, tabY + 124, width - 50, tabY + 124);
    this.cardContainer.add(sep);

    // 2. LEGENDA PREDMETOV
    const items = [
      { key: 'shield', descKey: 'info_shield_desc', scale: 0.70 },
      { key: 'magnet', descKey: 'info_magnet_desc', scale: 0.70 },
      { key: 'portal_in', descKey: 'info_portal_desc', scale: 0.55 },
      { key: 'moon', descKey: 'info_moon_desc', scale: 0.90 }
    ];

    items.forEach((item, idx) => {
      const itemY = tabY + 154 + idx * 52;

      const spr = this.add.sprite(90, itemY, item.key);
      spr.setScale(item.scale);
      spr.setDepth(2);
      this.cardContainer!.add(spr);

      const descTxt = this.add.text(135, itemY, t(item.descKey as any), {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '17px',
        color: '#cbd5e1'
      }).setOrigin(0, 0.5);
      this.cardContainer!.add(descTxt);
    });
  }

  private openShop(width: number, height: number) {
    if (this.shopContainer) return;

    this.shopContainer = this.add.container(0, 0);
    this.shopContainer.setDepth(10);

    const bgBlock = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.85);
    bgBlock.setInteractive();
    this.shopContainer.add(bgBlock);

    const panelW = width - 60;
    const panelH = height * 0.65;
    const panelX = width / 2;
    const panelY = height / 2;

    const panelBg = this.add.graphics();
    panelBg.fillStyle(0x0f172a, 0.95);
    panelBg.lineStyle(3, 0xff007f, 0.95);
    panelBg.fillRoundedRect(30, height / 2 - panelH / 2, panelW, panelH, 20);
    panelBg.strokeRoundedRect(30, height / 2 - panelH / 2, panelW, panelH, 20);
    this.shopContainer.add(panelBg);

    const shopTitle = this.add.text(panelX, panelY - panelH / 2 + 40, t('shop_title'), {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '34px',
      fontStyle: 'bold',
      color: '#ffffff'
    }).setOrigin(0.5);
    shopTitle.setShadow(0, 0, '#ff007f', 15, true, true);
    this.shopContainer.add(shopTitle);

    const currentCoins = parseInt(localStorage.getItem('orbit_sling_dust_coins') || '0', 10);
    const balanceText = this.add.text(panelX, panelY - panelH / 2 + 85, `${t('shop_balance')}: ✨ ${currentCoins}`, {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '22px',
      fontStyle: 'bold',
      color: '#ffd700'
    }).setOrigin(0.5);
    this.shopContainer.add(balanceText);

    const listStartY = panelY - panelH / 2 + 130;
    const rowHeight = 90;

    SKINS.forEach((skin, idx) => {
      const rowY = listStartY + idx * rowHeight;

      const unlocked: string[] = JSON.parse(localStorage.getItem('orbit_sling_unlocked_skins') || '["default"]');
      const activeSkin = localStorage.getItem('orbit_sling_active_skin') || 'default';

      const isUnlocked = unlocked.includes(skin.id);
      const isActive = activeSkin === skin.id;

      const dot = this.add.graphics();
      dot.fillStyle(Phaser.Display.Color.HexStringToColor(skin.color).color, 0.85);
      dot.lineStyle(2, 0xffffff, 0.8);
      dot.fillCircle(65, rowY + 30, 15);
      dot.strokeCircle(65, rowY + 30, 15);
      this.shopContainer!.add(dot);

      const nameTxt = this.add.text(110, rowY + 16, skin.name, {
        fontFamily: 'monospace',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#ffffff'
      });
      this.shopContainer!.add(nameTxt);

      let costStr = '';
      let costColor = '#94a3b8';
      if (isActive) {
        costStr = t('active');
        costColor = skin.color;
      } else if (isUnlocked) {
        costStr = t('unlocked');
        costColor = '#22c55e';
      } else {
        costStr = `✨ ${skin.cost}`;
        costColor = '#ffd700';
      }

      const costTxt = this.add.text(110, rowY + 44, costStr, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: costColor
      });
      this.shopContainer!.add(costTxt);

      const btnW = 120;
      const btnH = 44;
      const btnX = width - 170;

      const rowBtnBg = this.add.graphics();
      let borderCol = 0x334155;
      let fillCol = 0x1e293b;
      if (isActive) {
        borderCol = Phaser.Display.Color.HexStringToColor(skin.color).color;
        fillCol = 0x0f172a;
      } else if (isUnlocked) {
        borderCol = 0x22c55e;
      } else if (currentCoins >= skin.cost) {
        borderCol = 0xffd700;
      }

      rowBtnBg.fillStyle(fillCol, 0.8);
      rowBtnBg.lineStyle(1.5, borderCol, 0.95);
      rowBtnBg.strokeRoundedRect(btnX, rowY + 13, btnW, btnH, 10);
      rowBtnBg.fillRoundedRect(btnX, rowY + 13, btnW, btnH, 10);
      this.shopContainer!.add(rowBtnBg);

      let labelText = t('buy');
      if (isActive) labelText = t('selected');
      else if (isUnlocked) labelText = t('select');

      const labelTxt = this.add.text(btnX + btnW / 2, rowY + 13 + btnH / 2, labelText, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#ffffff'
      }).setOrigin(0.5);
      this.shopContainer!.add(labelTxt);

      const rowZone = this.add.zone(btnX + btnW / 2, rowY + 13 + btnH / 2, btnW, btnH);
      rowZone.setInteractive({ useHandCursor: true });
      this.shopContainer!.add(rowZone);

      rowZone.on('pointerdown', () => {
        const freshCoins = parseInt(localStorage.getItem('orbit_sling_dust_coins') || '0', 10);
        const freshUnlocked: string[] = JSON.parse(localStorage.getItem('orbit_sling_unlocked_skins') || '["default"]');

        if (freshUnlocked.includes(skin.id)) {
          localStorage.setItem('orbit_sling_active_skin', skin.id);
          soundManager.playSFX('pickup');
          this.closeShop();
          this.openShop(width, height);
        } else if (freshCoins >= skin.cost) {
          const remaining = freshCoins - skin.cost;
          localStorage.setItem('orbit_sling_dust_coins', remaining.toString());
          
          freshUnlocked.push(skin.id);
          localStorage.setItem('orbit_sling_unlocked_skins', JSON.stringify(freshUnlocked));
          localStorage.setItem('orbit_sling_active_skin', skin.id);
          
          soundManager.playSFX('powerup');
          this.coinText.setText(`✨ ${t('dust_coins')}: ${remaining}`);
          this.closeShop();
          this.openShop(width, height);
        } else {
          soundManager.playSFX('shield_break');
          this.cameras.main.shake(100, 0.005);
        }
      });
    });

    const closeBtnBg = this.add.graphics();
    const closeY = panelY + panelH / 2 - 50;
    const closeW = 180;
    const closeH = 48;

    closeBtnBg.fillStyle(0x334155, 0.2);
    closeBtnBg.lineStyle(1.5, 0x64748b, 0.8);
    closeBtnBg.strokeRoundedRect(panelX - closeW / 2, closeY - closeH / 2, closeW, closeH, 10);
    closeBtnBg.fillRoundedRect(panelX - closeW / 2, closeY - closeH / 2, closeW, closeH, 10);
    this.shopContainer.add(closeBtnBg);

    const closeText = this.add.text(panelX, closeY, t('close'), {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '18px',
      fontStyle: 'bold',
      color: '#ffffff'
    }).setOrigin(0.5);
    this.shopContainer.add(closeText);

    const closeZone = this.add.zone(panelX, closeY, closeW, closeH);
    closeZone.setInteractive({ useHandCursor: true });
    this.shopContainer.add(closeZone);

    closeZone.on('pointerdown', () => {
      soundManager.playSFX('release');
      this.closeShop();
    });
  }

  private closeShop() {
    if (this.shopContainer) {
      this.shopContainer.destroy();
      this.shopContainer = null;
    }
  }
}
