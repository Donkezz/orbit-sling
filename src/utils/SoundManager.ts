class SoundManager {
  private ctx: AudioContext | null = null;
  private bgmInterval: any = null;
  private bgmOscillators: { osc: OscillatorNode; gain: GainNode }[] = [];
  private isBgmPlaying = false;
  public beatPulse = 0;
  
  // Rytmická basa pre Cyberpunk atmosféru
  private bgmSequence = [
    // Am (A2)
    55.00, 55.00, 82.41, 55.00,
    // F (F2)
    43.65, 43.65, 65.41, 43.65,
    // C (C2)
    32.70, 32.70, 49.00, 32.70,
    // G (G2)
    49.00, 49.00, 73.42, 49.00
  ];
  private currentStep = 0;

  constructor() {}

  private initContext() {
    try {
      if (!this.ctx) {
        // Podpora pre staršie iOS prehliadače
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioContextClass) {
          this.ctx = new AudioContextClass();
        } else {
          console.warn("Web Audio API is not supported on this device/simulator.");
        }
      }
      // Reštart ak bol suspendovaný (časté v iOS Safari)
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    } catch (e) {
      console.warn("Web Audio Context initialization failed:", e);
    }
  }

  // PREHRATIE EFEKTOV (SFX)
  public playSFX(type: 'pickup' | 'tether' | 'release' | 'powerup' | 'explosion' | 'shield_break' | 'laser' | 'warp' | 'boost') {
    this.initContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;

    switch (type) {
      case 'boost': {
        const osc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.exponentialRampToValueAtTime(1800, now + 0.22);

        gainNode.gain.setValueAtTime(0.07, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

        osc.connect(gainNode);
        gainNode.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.25);
        break;
      }
      case 'warp': {
        const osc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(1400, now + 0.25);

        gainNode.gain.setValueAtTime(0.06, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

        osc.connect(gainNode);
        gainNode.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.3);
        break;
      }
      case 'laser': {
        const osc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(800, now);
        osc.frequency.exponentialRampToValueAtTime(80, now + 0.18);

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1400, now);

        gainNode.gain.setValueAtTime(0.04, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

        osc.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.2);
        break;
      }
      case 'pickup': {
        // Zvuk mince / bodu: vysoký harmonický cinkot
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();

        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(587.33, now); // D5
        osc1.frequency.exponentialRampToValueAtTime(880, now + 0.12); // A5

        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(880, now); // A5
        osc2.frequency.exponentialRampToValueAtTime(1174.66, now + 0.12); // D6

        gainNode.gain.setValueAtTime(0.08, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

        osc1.connect(gainNode);
        osc2.connect(gainNode);
        gainNode.connect(this.ctx.destination);

        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + 0.16);
        osc2.stop(now + 0.16);
        break;
      }
      
      case 'tether': {
        // Gravitačné uchytenie: nízky modulovaný tón
        const osc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(120, now);
        osc.frequency.linearRampToValueAtTime(200, now + 0.08);

        gainNode.gain.setValueAtTime(0.12, now);
        gainNode.gain.linearRampToValueAtTime(0.01, now + 0.08);

        osc.connect(gainNode);
        gainNode.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.09);
        break;
      }

      case 'release': {
        // Vystrelenie: rýchly stúpajúci sweep
        const osc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(660, now + 0.12);

        gainNode.gain.setValueAtTime(0.1, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

        osc.connect(gainNode);
        gainNode.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.15);
        break;
      }

      case 'powerup': {
        // Získanie štítu / magnetu: stúpajúca arpeggio znelka
        const frequencies = [329.63, 392.00, 523.25, 659.25, 783.99, 1046.50]; // E4, G4, C5, E5, G5, C6
        frequencies.forEach((f, idx) => {
          if (!this.ctx) return;
          const osc = this.ctx.createOscillator();
          const gainNode = this.ctx.createGain();

          osc.type = 'sine';
          osc.frequency.setValueAtTime(f, now + idx * 0.05);

          gainNode.gain.setValueAtTime(0.08, now + idx * 0.05);
          gainNode.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.05 + 0.15);

          osc.connect(gainNode);
          gainNode.connect(this.ctx.destination);

          osc.start(now + idx * 0.05);
          osc.stop(now + idx * 0.05 + 0.16);
        });
        break;
      }

      case 'shield_break': {
        // Rozbitie štítu: kovový dezorientovaný tón
        const osc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(350, now);
        osc.frequency.linearRampToValueAtTime(100, now + 0.25);

        gainNode.gain.setValueAtTime(0.15, now);
        gainNode.gain.linearRampToValueAtTime(0.001, now + 0.25);

        osc.connect(gainNode);
        gainNode.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.26);
        break;
      }

      case 'explosion': {
        // Výbuch (crashed): šumový efekt s nízkou frekvenciou
        const bufferSize = this.ctx.sampleRate * 0.4;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        
        // Generovanie bieleho šumu
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }

        const noiseNode = this.ctx.createBufferSource();
        noiseNode.buffer = buffer;

        // Low-pass filter pre zahmlený hlboký efekt výbuchu
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(800, now);
        filter.frequency.exponentialRampToValueAtTime(50, now + 0.35);

        const gainNode = this.ctx.createGain();
        gainNode.gain.setValueAtTime(0.3, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

        noiseNode.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(this.ctx.destination);

        noiseNode.start(now);
        noiseNode.stop(now + 0.42);
        break;
      }
    }
  }

  // SPUSTENIE PROCEDURÁLNEJ HUDBY (BGM)
  public startBGM() {
    this.initContext();
    if (!this.ctx || this.isBgmPlaying) return;

    this.isBgmPlaying = true;
    this.currentStep = 0;

    // Plánovač nôt každých 250ms (osminové noty pri 120 BPM)
    const stepDuration = 0.25;

    this.bgmInterval = setInterval(() => {
      this.playBgmStep();
    }, stepDuration * 1000);
  }

  private playBgmStep() {
    if (!this.ctx || !this.isBgmPlaying) return;

    const now = this.ctx.currentTime;
    const freq = this.bgmSequence[this.currentStep];
    const duration = 0.22;

    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);

    // Filter pre príjemný retro analógový "plucky" zvuk basov (zvýšené hodnoty pre jasnejší zvuk)
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(550, now);
    filter.frequency.exponentialRampToValueAtTime(150, now + duration);

    gainNode.gain.setValueAtTime(0.08, now); // Zvýšená hlasitosť basov na pozadí pre dynamiku
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.05);

    // Spustenie rytmických bicích
    if (this.currentStep % 2 === 0) {
      this.playKickDrum(now);
    } else {
      this.playHiHat(now);
    }

    // Uloženie oscilátora na prípadné neskoršie okamžité stopnutie
    const track = { osc, gain: gainNode };
    this.bgmOscillators.push(track);
    
    // Vyčistenie starých trackov
    if (this.bgmOscillators.length > 16) {
      this.bgmOscillators.shift();
    }

    // Prechod na ďalší krok v sekvencii
    this.currentStep = (this.currentStep + 1) % this.bgmSequence.length;

    // Aktivovať beat pulse pre vizuálne efekty v hre
    this.beatPulse = 1.0;
  }

  private playKickDrum(now: number) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.12);

    gainNode.gain.setValueAtTime(0.24, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gainNode);
    gainNode.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.13);
  }

  private playHiHat(now: number) {
    if (!this.ctx) return;
    const bufferSize = this.ctx.sampleRate * 0.04;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noiseNode = this.ctx.createBufferSource();
    noiseNode.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(7500, now);

    const gainNode = this.ctx.createGain();
    gainNode.gain.setValueAtTime(0.018, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

    noiseNode.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(this.ctx.destination);

    noiseNode.start(now);
    noiseNode.stop(now + 0.04);
  }

  // ZASTAVENIE HUDBY (BGM)
  public stopBGM() {
    this.isBgmPlaying = false;
    if (this.bgmInterval) {
      clearInterval(this.bgmInterval);
      this.bgmInterval = null;
    }

    // Okamžité stlmenie všetkých doznievajúcich tónov
    this.bgmOscillators.forEach(track => {
      try {
        track.gain.gain.setValueAtTime(0, 0);
        track.osc.stop();
      } catch (e) {}
    });
    this.bgmOscillators = [];
  }
}

export const soundManager = new SoundManager();
