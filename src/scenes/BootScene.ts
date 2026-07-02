import 'phaser';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload() {
    // Zobrazenie textu načítavania
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    
    const loadingText = this.make.text({
      x: width / 2,
      y: height / 2 - 50,
      text: 'Načítavam...',
      style: {
        font: '24px monospace',
        color: '#ffffff'
      }
    }).setOrigin(0,5);

    const progressBar = this.add.graphics();
    const progressBox = this.add.graphics();
    progressBox.fillStyle(0x1a233a, 0.8);
    progressBox.fillRect(width / 2 - 160, height / 2 - 10, 320, 20);

    this.load.on('progress', (value: number) => {
      progressBar.clear();
      progressBar.fillStyle(0x00f0ff, 1);
      progressBar.fillRect(width / 2 - 150, height / 2 - 5, 300 * value, 10);
    });

    this.load.on('complete', () => {
      progressBar.destroy();
      progressBox.destroy();
      loadingText.destroy();
    });
  }

  create() {
    // Generovanie dynamických textúr pre neónové efekty
    this.createGlowTexture('player', 16, '#00ffff', '#0077ff');
    this.createGlowTexture('particle', 8, '#00ffff', '#0033ff');
    // Realistické planéty slnečnej sústavy
    this.createDetailedPlanetTexture('planet_mercury', 46, 'mercury', '#94a3b8');
    this.createDetailedPlanetTexture('planet_venus', 54, 'venus', '#ffd700');
    this.createDetailedPlanetTexture('planet_earth', 58, 'earth', '#00d2ff');
    this.createDetailedPlanetTexture('planet_mars', 50, 'mars', '#ff3300');
    this.createDetailedPlanetTexture('planet_jupiter', 72, 'jupiter', '#ff9900');
    this.createDetailedPlanetTexture('planet_saturn', 65, 'saturn', '#ffcc00');
    this.createDetailedPlanetTexture('planet_uranus', 56, 'uranus', '#00ffff');
    this.createDetailedPlanetTexture('planet_neptune', 54, 'neptune', '#0066ff');
    
    this.createPlanetTexture('planet_blackhole', 34, '#cc00ff');
    this.createDustTexture('dust', 14, '#ffd700');
    this.createAsteroidTexture('asteroid', 38, '#ff4400');
    this.createShieldTexture('shield', 24, '#39ff14');
    this.createMagnetTexture('magnet', 24, '#ff007f');
    this.createUfoTexture('ufo', 24, '#00ff66');
    this.createPlasmaTexture('plasma', 8, '#ff3300');
    this.createPortalTexture('portal_in', 16, '#0099ff');
    this.createPortalTexture('portal_out', 16, '#ff9900');
    
    // Hmloviny a mesiac
    this.createNebulaTexture('nebula_blue', 'rgba(0, 153, 255, 1)');
    this.createNebulaTexture('nebula_pink', 'rgba(255, 0, 127, 1)');
    this.createMoonTexture('moon');
    
    // Spustenie hlavného menu
    this.scene.start('MenuScene');
  }

  private createGlowTexture(key: string, size: number, innerColor: string, outerColor: string) {
    const canvas = document.createElement('canvas');
    canvas.width = size * 2;
    canvas.height = size * 2;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const gradient = ctx.createRadialGradient(size, size, 1, size, size, size);
      gradient.addColorStop(0, '#ffffff');
      gradient.addColorStop(0.2, innerColor);
      gradient.addColorStop(0.6, outerColor);
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, size * 2, size * 2);
      
      this.textures.addCanvas(key, canvas);
    }
  }

  private createPlanetTexture(key: string, radius: number, glowColor: string) {
    const canvas = document.createElement('canvas');
    const size = (radius + 20) * 2;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const center = size / 2;
    
    if (ctx) {
      // Glow (Rozžiarenie)
      ctx.shadowBlur = 15;
      ctx.shadowColor = glowColor;
      
      // Vonkajší neónový kruh
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(center, center, radius, 0, Math.PI * 2);
      ctx.stroke();
      
      // Výplň planéty (polopriehľadná tmavá)
      ctx.fillStyle = 'rgba(11, 15, 25, 0.7)';
      ctx.beginPath();
      ctx.arc(center, center, radius - 2, 0, Math.PI * 2);
      ctx.fill();
      
      this.textures.addCanvas(key, canvas);
    }
  }

  private createDustTexture(key: string, size: number, color: string) {
    const canvas = document.createElement('canvas');
    const canvasSize = size * 3;
    canvas.width = canvasSize;
    canvas.height = canvasSize;
    const ctx = canvas.getContext('2d');
    const center = canvasSize / 2;
    
    if (ctx) {
      ctx.shadowBlur = 10;
      ctx.shadowColor = color;
      ctx.fillStyle = '#ffffff';
      
      // Vykreslenie žiarivej hviezdičky/diamantu
      ctx.beginPath();
      ctx.moveTo(center, center - size);
      ctx.quadraticCurveTo(center, center, center + size, center);
      ctx.quadraticCurveTo(center, center, center, center + size);
      ctx.quadraticCurveTo(center, center, center - size, center);
      ctx.quadraticCurveTo(center, center, center, center - size);
      ctx.fill();
      
      this.textures.addCanvas(key, canvas);
    }
  }

  private createAsteroidTexture(key: string, size: number, color: string) {
    const canvas = document.createElement('canvas');
    const canvasSize = (size + 15) * 2;
    canvas.width = canvasSize;
    canvas.height = canvasSize;
    const ctx = canvas.getContext('2d');
    const center = canvasSize / 2;
    
    if (ctx) {
      ctx.shadowBlur = 12;
      ctx.shadowColor = color;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.fillStyle = 'rgba(15, 10, 10, 0.85)';
      
      // Náhodný skalnatý polygón
      const points = 8;
      ctx.beginPath();
      for (let i = 0; i < points; i++) {
        const angle = (i / points) * Math.PI * 2;
        // Mierne skreslenie polomeru pre nepravidelný tvar
        const r = size * (0.85 + Math.sin(i * 3) * 0.15);
        const x = center + r * Math.cos(angle);
        const y = center + r * Math.sin(angle);
        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      
      this.textures.addCanvas(key, canvas);
    }
  }

  private createShieldTexture(key: string, size: number, color: string) {
    const canvas = document.createElement('canvas');
    const canvasSize = (size + 10) * 2;
    canvas.width = canvasSize;
    canvas.height = canvasSize;
    const ctx = canvas.getContext('2d');
    const center = canvasSize / 2;
    
    if (ctx) {
      ctx.shadowBlur = 10;
      ctx.shadowColor = color;
      
      // Vonkajší zelený kruh štítu
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(center, center, size, 0, Math.PI * 2);
      ctx.stroke();

      // Vnútorný malý krížik
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(center - 2, center - size + 6, 4, (size - 6) * 2);
      ctx.fillRect(center - size + 6, center - 2, (size - 6) * 2, 4);
      
      this.textures.addCanvas(key, canvas);
    }
  }

  private createMagnetTexture(key: string, size: number, color: string) {
    const canvas = document.createElement('canvas');
    const canvasSize = (size + 10) * 2;
    canvas.width = canvasSize;
    canvas.height = canvasSize;
    const ctx = canvas.getContext('2d');
    const center = canvasSize / 2;
    
    if (ctx) {
      ctx.shadowBlur = 10;
      ctx.shadowColor = color;
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      
      // Kreslenie podkovovitého tvaru magnetu
      ctx.beginPath();
      ctx.arc(center, center - 2, size - 4, Math.PI, 0, false);
      ctx.lineTo(center + size - 4, center + 8);
      ctx.lineTo(center + size - 10, center + 8);
      ctx.lineTo(center + size - 10, center - 2);
      ctx.arc(center, center - 2, size - 10, 0, Math.PI, true);
      ctx.lineTo(center - size + 10, center + 8);
      ctx.lineTo(center - size + 4, center + 8);
      ctx.closePath();
      
      ctx.fillStyle = color;
      ctx.fill();
      ctx.stroke();
      
      this.textures.addCanvas(key, canvas);
    }
  }

  private createUfoTexture(key: string, size: number, color: string) {
    const canvas = document.createElement('canvas');
    const canvasSize = (size + 15) * 2;
    canvas.width = canvasSize;
    canvas.height = canvasSize;
    const ctx = canvas.getContext('2d');
    const center = canvasSize / 2;
    
    if (ctx) {
      ctx.shadowBlur = 12;
      ctx.shadowColor = color;
      
      // Hlavný neónový tanier (elipsa)
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.5;
      ctx.fillStyle = 'rgba(11, 28, 16, 0.9)';
      ctx.beginPath();
      ctx.ellipse(center, center + 4, size, size * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Stredová žiariaca kupola
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(center, center - 1, size * 0.45, Math.PI, 0, false);
      ctx.fill();

      // Bočné krídelká / trysky
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(center - size * 0.6, center + 4, 3, 0, Math.PI * 2);
      ctx.arc(center + size * 0.6, center + 4, 3, 0, Math.PI * 2);
      ctx.fill();
      
      this.textures.addCanvas(key, canvas);
    }
  }

  private createPlasmaTexture(key: string, size: number, color: string) {
    const canvas = document.createElement('canvas');
    const canvasSize = size * 3;
    canvas.width = canvasSize;
    canvas.height = canvasSize;
    const ctx = canvas.getContext('2d');
    const center = canvasSize / 2;
    
    if (ctx) {
      ctx.shadowBlur = 12;
      ctx.shadowColor = color;
      
      const radGrad = ctx.createRadialGradient(center, center, 1, center, center, size);
      radGrad.addColorStop(0, '#ffffff');
      radGrad.addColorStop(0.3, color);
      radGrad.addColorStop(1, 'rgba(0,0,0,0)');
      
      ctx.fillStyle = radGrad;
      ctx.beginPath();
      ctx.arc(center, center, size, 0, Math.PI * 2);
      ctx.fill();
      
      this.textures.addCanvas(key, canvas);
    }
  }

  private createPortalTexture(key: string, size: number, color: string) {
    const canvas = document.createElement('canvas');
    const canvasWidth = size * 2 + 20;
    const canvasHeight = size * 3 + 20;
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;
    const ctx = canvas.getContext('2d');
    const centerX = canvasWidth / 2;
    const centerY = canvasHeight / 2;
    
    if (ctx) {
      ctx.shadowBlur = 12;
      ctx.shadowColor = color;
      
      ctx.lineWidth = 4;
      ctx.strokeStyle = color;
      
      ctx.beginPath();
      ctx.ellipse(centerX, centerY, size, size * 1.5, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(centerX, centerY, size * 0.7, size * 1.05, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = 'rgba(15, 10, 25, 0.75)';
      ctx.beginPath();
      ctx.ellipse(centerX, centerY, size * 0.4, size * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
      
      this.textures.addCanvas(key, canvas);
    }
  }

  private createDetailedPlanetTexture(key: string, radius: number, type: string, glowColor: string) {
    const canvas = document.createElement('canvas');
    const extraSpace = type === 'saturn' ? 45 : 20;
    const size = (radius + extraSpace) * 2;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const center = size / 2;
    
    if (ctx) {
      ctx.shadowBlur = 15;
      ctx.shadowColor = glowColor;
      
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(center, center, radius, 0, Math.PI * 2);
      ctx.stroke();
      
      ctx.shadowBlur = 0;

      ctx.fillStyle = 'rgba(11, 15, 25, 0.9)';
      ctx.beginPath();
      ctx.arc(center, center, radius - 2, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.save();
      ctx.beginPath();
      ctx.arc(center, center, radius - 2, 0, Math.PI * 2);
      ctx.clip();

      switch (type) {
        case 'mercury': {
          ctx.fillStyle = '#475569';
          ctx.beginPath();
          ctx.arc(center - radius * 0.3, center - radius * 0.2, radius * 0.15, 0, Math.PI * 2);
          ctx.arc(center + radius * 0.4, center + radius * 0.3, radius * 0.2, 0, Math.PI * 2);
          ctx.arc(center - radius * 0.2, center + radius * 0.4, radius * 0.1, 0, Math.PI * 2);
          ctx.fill();
          
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(center - radius * 0.4, center + radius * 0.1, 3, 3);
          ctx.fillRect(center + radius * 0.2, center - radius * 0.3, 2, 2);
          ctx.fillRect(center + radius * 0.1, center + radius * 0.1, 3, 3);
          break;
        }
        case 'venus': {
          ctx.strokeStyle = '#ea580c';
          ctx.lineWidth = 4;
          for (let y = -radius; y < radius; y += 12) {
            ctx.beginPath();
            ctx.moveTo(center - radius, center + y);
            ctx.bezierCurveTo(
              center - radius / 2, center + y - 6,
              center + radius / 2, center + y + 6,
              center + radius, center + y
            );
            ctx.stroke();
          }
          break;
        }
        case 'earth': {
          ctx.fillStyle = '#0284c7';
          ctx.fillRect(center - radius, center - radius, radius * 2, radius * 2);

          ctx.fillStyle = '#22c55e';
          ctx.beginPath();
          ctx.arc(center - radius * 0.3, center - radius * 0.2, radius * 0.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(center + radius * 0.4, center + radius * 0.1, radius * 0.3, radius * 0.45, 0.2, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'mars': {
          ctx.fillStyle = '#b91c1c';
          ctx.beginPath();
          ctx.ellipse(center + radius * 0.2, center - radius * 0.1, radius * 0.35, radius * 0.25, -0.4, 0, Math.PI * 2);
          ctx.fill();
          
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(center, center - radius + 2, radius * 0.25, 0, Math.PI, true);
          ctx.fill();
          break;
        }
        case 'jupiter': {
          const colors = ['#ea580c', '#ca8a04', '#78350f', '#ca8a04', '#ca8a04'];
          for (let i = 0; i < 5; i++) {
            ctx.fillStyle = colors[i % colors.length];
            ctx.fillRect(center - radius, center - radius + (i * (radius * 2 / 5)), radius * 2, (radius * 2 / 5));
          }
          ctx.fillStyle = '#991b1b';
          ctx.beginPath();
          ctx.ellipse(center + radius * 0.3, center + radius * 0.2, radius * 0.22, radius * 0.13, 0, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'saturn': {
          ctx.fillStyle = '#ca8a04';
          ctx.fillRect(center - radius, center - radius, radius * 2, radius * 2);
          ctx.fillStyle = '#854d0e';
          ctx.fillRect(center - radius, center - 4, radius * 2, 8);
          break;
        }
        case 'uranus': {
          ctx.fillStyle = '#0d9488';
          ctx.fillRect(center - radius, center - radius, radius * 2, radius * 2);
          break;
        }
        case 'neptune': {
          ctx.fillStyle = '#1e3a8a';
          ctx.fillRect(center - radius, center - radius, radius * 2, radius * 2);
          ctx.strokeStyle = '#3b82f6';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(center - radius, center - radius * 0.2);
          ctx.lineTo(center + radius, center - radius * 0.2);
          ctx.moveTo(center - radius, center + radius * 0.3);
          ctx.lineTo(center + radius, center + radius * 0.3);
          ctx.stroke();
          break;
        }
      }
      ctx.restore();

      if (type === 'saturn') {
        ctx.save();
        ctx.strokeStyle = '#ca8a04';
        ctx.lineWidth = 7;
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#ca8a04';

        ctx.translate(center, center);
        ctx.rotate(-0.18);
        ctx.scale(1.0, 0.25);
        ctx.beginPath();
        ctx.arc(0, 0, radius * 1.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.8;
        ctx.translate(center, center);
        ctx.rotate(-0.18);
        ctx.scale(1.0, 0.25);
        ctx.beginPath();
        ctx.arc(0, 0, radius * 1.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (type === 'uranus') {
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 1.8;
        ctx.translate(center, center);
        ctx.rotate(1.4);
        ctx.scale(1.0, 0.15);
        ctx.beginPath();
        ctx.arc(0, 0, radius * 1.45, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      
      this.textures.addCanvas(key, canvas);
    }
  }

  private createNebulaTexture(key: string, color: string) {
    const canvas = document.createElement('canvas');
    const size = 300;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    
    if (ctx) {
      const center = size / 2;
      const radGrad = ctx.createRadialGradient(center, center, 5, center, center, size / 2);
      radGrad.addColorStop(0, color.replace('1)', '0.35)'));
      radGrad.addColorStop(0.4, color.replace('1)', '0.12)'));
      radGrad.addColorStop(0.8, color.replace('1)', '0.03)'));
      radGrad.addColorStop(1, 'rgba(0,0,0,0)');
      
      ctx.fillStyle = radGrad;
      ctx.beginPath();
      ctx.arc(center, center, size / 2, 0, Math.PI * 2);
      ctx.fill();
      
      this.textures.addCanvas(key, canvas);
    }
  }

  private createMoonTexture(key: string) {
    const canvas = document.createElement('canvas');
    const size = 42;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    
    if (ctx) {
      const center = size / 2;
      const radius = size / 2 - 2;
      
      ctx.shadowBlur = 8;
      ctx.shadowColor = '#94a3b8';
      
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.arc(center, center, radius, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.shadowBlur = 0;
      
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(center - 4, center - 3, 3.5, 0, Math.PI * 2);
      ctx.arc(center + 5, center + 4, 3, 0, Math.PI * 2);
      ctx.arc(center - 3, center + 5, 2.5, 0, Math.PI * 2);
      ctx.fill();
      
      this.textures.addCanvas(key, canvas);
    }
  }
}
