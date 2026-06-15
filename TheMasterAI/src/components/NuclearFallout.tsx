import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';

export type NukeStage = 'idle' | 'countdown' | 'missile' | 'flash' | 'explosion' | 'emp-blackout' | 'aftermath';

interface NuclearFalloutProps {
  stage: NukeStage;
  onComplete?: () => void;
  center?: { x: number; y: number };
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  baseSize: number;
  type: 'core' | 'cap' | 'stem' | 'spark' | 'debris' | 'shockwave' | 'smoke' | 'ash' | 'dust' | 'slag';
  life: number;
  maxLife: number;
  friction: number;
  gravity: number;
  colorStage: number;
  colorSpeed: number;
  delay: number;
}

// High contrast retro game palette for fire and smoke
const PALETTE = [
  '#ffffff', // 0: Pure White (Core)
  '#ffffa8', // 1: Pale Yellow
  '#ffea00', // 2: Bright Yellow
  '#ffb300', // 3: Orange-Yellow
  '#ff7b00', // 4: Orange
  '#ff3d00', // 5: Red-Orange
  '#d50000', // 6: Red
  '#8e0000', // 7: Dark Red
  '#3e2723', // 8: Dark Brown/Soot
  '#212121', // 9: Very Dark Gray
  '#424242', // 10: Dark Gray
  '#616161', // 11: Medium Gray
  '#9e9e9e', // 12: Light Gray
  '#212121', // 13: Fade out to dark
];

export const NuclearFallout: React.FC<NuclearFalloutProps> = ({ stage, onComplete, center }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const [dimensions, setDimensions] = useState({ width: window.innerWidth, height: window.innerHeight });
  const particlesRef = useRef<Particle[]>([]);
  const requestRef = useRef<number | undefined>(undefined);
  const startTimeRef = useRef<number>(0);

  // Low resolution for chunky, high-quality pixel art look
  const LOW_RES_W = 320;
  const LOW_RES_H = 180;
  const TOTAL_FADE_TIME = 20;

  const mouseRef = useRef({ x: -1000, y: -1000, vx: 0, vy: 0 });

  useEffect(() => {
    const handleResize = () => {
      setDimensions({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener('resize', handleResize);
    
    const handleMouseMove = (e: MouseEvent) => {
      mouseRef.current.vx = e.clientX - mouseRef.current.x;
      mouseRef.current.vy = e.clientY - mouseRef.current.y;
      mouseRef.current.x = e.clientX;
      mouseRef.current.y = e.clientY;
    };
    window.addEventListener('mousemove', handleMouseMove);
    
    const offscreen = document.createElement('canvas');
    offscreen.width = LOW_RES_W;
    offscreen.height = LOW_RES_H;
    offscreenCanvasRef.current = offscreen;

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  const initAudio = () => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume();
    }
    return audioContextRef.current;
  };

  const playWhistle = (duration: number) => {
    const audio = new Audio('https://assets.mixkit.co/sfx/preview/mixkit-falling-bomb-415.mp3');
    audio.volume = 0.5;
    audio.play().catch(e => console.log(e));
  };

  const playExplosion = () => {
    const audio = new Audio('https://assets.mixkit.co/sfx/preview/mixkit-massive-explosion-in-battle-2621.mp3');
    audio.volume = 1.0;
    audio.play().catch(e => console.log(e));

    const bass = new Audio('https://assets.mixkit.co/sfx/preview/mixkit-cinematic-bass-impact-2287.mp3');
    bass.volume = 1.0;
    bass.play().catch(e => console.log(e));
  };

  const playCrack = () => {
    const ctx = initAudio();
    const bufferSize = ctx.sampleRate * 0.5;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 2000;
    
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
    
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    
    noise.start();
  };

  const playGeigerClick = () => {
    const ctx = initAudio();
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(800 + Math.random() * 400, ctx.currentTime);
    
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.05, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.start();
    osc.stop(ctx.currentTime + 0.05);
  };

  const createParticle = (props: Partial<Particle>): Particle => ({
    x: 0, y: 0, vx: 0, vy: 0, size: 10, baseSize: 10,
    type: 'cap', life: 1, maxLife: TOTAL_FADE_TIME,
    friction: 0.95, gravity: 0, colorStage: 0, colorSpeed: 1, delay: 0,
    ...props
  });

  const spawnExplosion = () => {
    const centerX = LOW_RES_W / 2;
    const centerY = LOW_RES_H - 10;
    const newParticles: Particle[] = [];

    // 1. Ground Shockwave (Expanding pixel ring)
    for (let i = 0; i < 4; i++) {
      newParticles.push(createParticle({
        x: centerX, y: centerY,
        type: 'shockwave',
        size: 3 + i * 5,
        baseSize: 3 + i * 5,
        life: 1,
        maxLife: 1.5 + i * 0.3,
        colorStage: 0,
        colorSpeed: 10
      }));
    }

    // 2. Bright Core (Center of blast)
    for (let i = 0; i < 50; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 6.5;
      newParticles.push(createParticle({
        x: centerX, y: centerY - 5,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1,
        type: 'core',
        size: Math.random() * 10 + 5,
        baseSize: Math.random() * 10 + 5,
        friction: 0.82,
        life: 1,
        maxLife: 1.2,
        colorStage: 0,
        colorSpeed: 6
      }));
    }

    // 3. Sparks (Flying embers)
    for (let i = 0; i < 120; i++) {
      const angle = Math.random() * Math.PI + Math.PI; // Upwards hemisphere
      const speed = Math.random() * 13 + 3;
      newParticles.push(createParticle({
        x: centerX, y: centerY - 5,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        type: 'spark',
        size: Math.random() * 1.5 + 0.5,
        baseSize: Math.random() * 1.5 + 0.5,
        friction: 0.95,
        gravity: 0.15,
        life: 1,
        maxLife: 2 + Math.random() * 2,
        colorStage: 2,
        colorSpeed: 4
      }));
    }

    // 4. Ground Debris
    for (let i = 0; i < 80; i++) {
      const angle = Math.random() * Math.PI;
      const speed = Math.random() * 10 + 1.5;
      newParticles.push(createParticle({
        x: centerX, y: centerY,
        vx: Math.cos(angle) * speed * (Math.random() > 0.5 ? 1 : -1),
        vy: -Math.random() * 2.5,
        type: 'debris',
        size: Math.random() * 2 + 0.5,
        baseSize: Math.random() * 2 + 0.5,
        friction: 0.90,
        gravity: 0.25,
        life: 1,
        maxLife: 3 + Math.random() * 2,
        colorStage: 9,
        colorSpeed: 0
      }));
    }

    particlesRef.current = newParticles;
  };

  const updateParticles = (time: number, mouseX: number, mouseY: number, mouseVx: number, mouseVy: number) => {
    const elapsed = (time - startTimeRef.current) / 1000;
    const centerX = LOW_RES_W / 2;
    const centerY = LOW_RES_H - 10;
    const currentParticles = particlesRef.current;

    // Continuous Spawning for Mushroom Cloud
    if (elapsed < 3.0) {
      const maxRise = LOW_RES_H * 0.75; // Chân dài ra
      // Ease out the rise
      const riseProgress = 1 - Math.pow(1 - Math.min(elapsed / 2.5, 1), 3);
      const headY = centerY - riseProgress * maxRise;
      
      // Stem (Thick swirling column)
      for (let i = 0; i < 8; i++) {
        const heightRatio = (centerY - headY) / maxRise;
        const widthMultiplier = 1 - Math.sin(heightRatio * Math.PI) * 0.1; 
        const baseMultiplier = heightRatio > 0.9 ? 1 + (heightRatio - 0.9) * 2 : 1;
        const xOff = (Math.random() - 0.5) * 1.5 * widthMultiplier * baseMultiplier; // Thân hẹp lại
        
        currentParticles.push(createParticle({
          x: centerX + xOff,
          y: centerY - Math.random() * (centerY - headY),
          vx: (Math.random() - 0.5) * 0.6 + Math.sin(elapsed * 6 + headY * 0.1) * 0.6,
          vy: -Math.random() * 1.3 - 0.6,
          type: 'stem',
          size: Math.random() * 4 + 2.5,
          baseSize: Math.random() * 4 + 2.5,
          friction: 0.94,
          life: 1,
          maxLife: 3 + Math.random() * 1.5,
          colorStage: 0,
          colorSpeed: 3 + Math.random() * 1.5
        }));
      }

      // Cap (Large, fluffy, rounded, 1.5-2x wider than stem)
      for (let i = 0; i < 25; i++) {
        const angle = Math.random() * Math.PI * 2;
        // Cap expands outward over time
        const radiusX = Math.random() * 55 * Math.min(elapsed * 0.7 + 0.3, 1);
        const radiusY = Math.random() * 30 * Math.min(elapsed * 0.7 + 0.3, 1);
        
        let yOffset = Math.sin(angle) * radiusY;
        if (yOffset > 0) {
          yOffset *= 0.2; // Đầu ra hình nấm (phẳng ở dưới)
        }
        
        currentParticles.push(createParticle({
          x: centerX + Math.cos(angle) * radiusX,
          y: headY + yOffset - 10,
          vx: Math.cos(angle) * 1.8,
          vy: Math.sin(angle) * 0.8 - 0.6,
          type: 'cap',
          size: Math.random() * 10 + 6,
          baseSize: Math.random() * 10 + 6,
          friction: 0.91,
          life: 1,
          maxLife: 4 + Math.random() * 2,
          colorStage: 0,
          colorSpeed: 2.5 + Math.random() * 1.5
        }));
      }
    }

    // Ground Dust Avalanche
    if (elapsed < 1.5) {
      for (let i = 0; i < 5; i++) {
        const isLeft = Math.random() > 0.5;
        const speed = Math.random() * 15 + 5;
        currentParticles.push(createParticle({
          x: centerX + (isLeft ? -10 : 10),
          y: centerY,
          vx: isLeft ? -speed : speed,
          vy: -Math.random() * 2,
          type: 'dust',
          size: Math.random() * 8 + 4,
          baseSize: Math.random() * 8 + 4,
          friction: 0.92,
          gravity: 0.1,
          life: 1,
          maxLife: 2 + Math.random(),
          colorStage: 8 + Math.random() * 3,
          colorSpeed: 1
        }));
      }
    }

    // Secondary Micro-Explosions
    if (elapsed > 0.5 && elapsed < 4.0 && Math.random() > 0.9) {
      const microX = centerX + (Math.random() - 0.5) * 100;
      const microY = centerY - Math.random() * 20;
      
      currentParticles.push(createParticle({
        x: microX, y: microY,
        type: 'core',
        size: Math.random() * 15 + 5,
        baseSize: Math.random() * 15 + 5,
        life: 1, maxLife: 0.5,
        colorStage: 1, colorSpeed: 10
      }));
      
      for (let i = 0; i < 10; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 5 + 2;
        currentParticles.push(createParticle({
          x: microX, y: microY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          type: 'spark',
          size: 1, baseSize: 1,
          friction: 0.9, gravity: 0.2,
          life: 1, maxLife: 1,
          colorStage: 2, colorSpeed: 5
        }));
      }
    }

    // Falling Slag
    if (elapsed > 5.0 && elapsed < 12.0 && Math.random() > 0.9) {
      currentParticles.push(createParticle({
        x: Math.random() * LOW_RES_W,
        y: -20,
        vx: (Math.random() - 0.5) * 2,
        vy: Math.random() * 2 + 2,
        type: 'slag',
        size: Math.random() * 4 + 2,
        baseSize: Math.random() * 4 + 2,
        friction: 0.99,
        gravity: 0.15,
        life: 1,
        maxLife: 4,
        colorStage: 1,
        colorSpeed: 2
      }));
    }

    // Ash falling in aftermath
    if (elapsed > 4.0 && Math.random() > 0.5) {
      currentParticles.push(createParticle({
        x: Math.random() * LOW_RES_W,
        y: -10,
        vx: (Math.random() - 0.5) * 0.5,
        vy: Math.random() * 0.5 + 0.2,
        type: 'ash',
        size: Math.random() * 2 + 1,
        baseSize: Math.random() * 2 + 1,
        friction: 0.98,
        gravity: 0.01,
        life: 1,
        maxLife: 10,
        colorStage: 10 + Math.random() * 2,
        colorSpeed: 0
      }));
    }

    // Update existing particles
    for (let p of currentParticles) {
      if (p.delay > 0) {
        p.delay -= 1/60;
        continue;
      }

      p.x += p.vx;
      p.y += p.vy;
      p.vx *= p.friction;
      p.vy *= p.friction;
      p.vy += p.gravity;

      if (p.type === 'slag') {
        if (p.y >= LOW_RES_H - 10 && p.vy > 0) {
          p.y = LOW_RES_H - 10;
          p.vy = 0;
          p.vx = 0;
          p.life = 0; // kill slag
          // spawn explosion
          for(let i=0; i<8; i++) {
             currentParticles.push(createParticle({
               x: p.x, y: p.y,
               vx: (Math.random() - 0.5) * 5,
               vy: -Math.random() * 4,
               type: 'spark',
               size: 1.5, baseSize: 1.5,
               life: 1, maxLife: 1, colorStage: 2, colorSpeed: 5
             }));
          }
        } else if (Math.random() > 0.3) {
          // spawn smoke trail
          currentParticles.push(createParticle({
            x: p.x, y: p.y,
            vx: p.vx * 0.1, vy: p.vy * 0.1 - 0.5,
            type: 'smoke',
            size: 2, baseSize: 2,
            life: 1, maxLife: 1.5, colorStage: 8, colorSpeed: 2
          }));
        }
      }

      // Interactive Fallout
      if (p.type === 'ash' || p.type === 'smoke') {
        const dx = p.x - mouseX;
        const dy = p.y - mouseY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 30) {
          const force = (30 - dist) / 30;
          p.vx += (dx / dist) * force * 0.5 + mouseVx * 0.02;
          p.vy += (dy / dist) * force * 0.5 + mouseVy * 0.02;
        }
      }

      // Trailing Debris & Sparks (Spawn smoke behind them)
      if ((p.type === 'debris' || p.type === 'spark') && Math.random() > 0.6 && p.life > 0.2) {
        currentParticles.push(createParticle({
          x: p.x, y: p.y,
          vx: p.vx * 0.1, vy: p.vy * 0.1 - 0.5,
          type: 'smoke',
          size: p.type === 'debris' ? Math.random() * 3 + 1 : Math.random() * 1.5 + 0.5,
          baseSize: p.type === 'debris' ? Math.random() * 3 + 1 : Math.random() * 1.5 + 0.5,
          friction: 0.9,
          gravity: -0.05,
          life: 1,
          maxLife: Math.random() * 1.5 + 0.5,
          colorStage: p.type === 'debris' ? 9 : 4,
          colorSpeed: 5
        }));
      }

      // Aftermath logic: particles evaporate (shrink and fade out quickly)
      if (elapsed > 3.0) {
        p.vy -= 0.3; // Evaporate upwards slower
        p.baseSize *= 0.92; // Shrink slower
        p.life -= 0.02; // Age slower
      }

      if (p.type === 'shockwave') {
        p.size += 4;
      } else if (p.type === 'cap' || p.type === 'stem' || p.type === 'smoke' || p.type === 'dust') {
        // Grow over time to simulate expanding smoke
        p.size = p.baseSize * (1 + (1 - p.life) * 1.8);
      } else if (p.type === 'core') {
        p.size = p.baseSize * (1 + (1 - p.life) * 0.8);
      }

      // Color progression
      p.colorStage += (p.colorSpeed / 60);
      
      // Life decay
      p.life -= 1 / (p.maxLife * 60);
    }

    particlesRef.current = currentParticles.filter(p => p.life > 0);
  };

  // Draw a pixel cluster with shading to avoid "simple circles"
  const drawPixelCluster = (ctx: CanvasRenderingContext2D, x: number, y: number, size: number, colorIdx: number) => {
    const baseColor = PALETTE[Math.min(Math.floor(colorIdx), PALETTE.length - 1)];
    const shadowColor = PALETTE[Math.min(Math.floor(colorIdx) + 1, PALETTE.length - 1)];
    const highlightColor = PALETTE[Math.max(0, Math.floor(colorIdx) - 1)];

    const s = Math.max(1, Math.floor(size));
    const half = Math.floor(s / 2);
    const px = Math.floor(x);
    const py = Math.floor(y);

    // Shadow layer (offset bottom-right)
    ctx.fillStyle = shadowColor;
    ctx.fillRect(px - half + 1, py - half + 1, s, s);

    // Base layer
    ctx.fillStyle = baseColor;
    ctx.fillRect(px - half, py - half, s, s);
    
    // Cross shape for organic, fluffy look (removes perfect square edges)
    ctx.fillRect(px - half - 1, py - half + 1, s + 2, s - 2);
    ctx.fillRect(px - half + 1, py - half - 1, s - 2, s + 2);

    // Highlight layer (offset top-left)
    if (s > 4) {
      ctx.fillStyle = highlightColor;
      ctx.fillRect(px - half, py - half, Math.floor(s/2), Math.floor(s/2));
      ctx.fillRect(px - half + 1, py - half + 1, Math.floor(s/3), Math.floor(s/3));
    }
  };

  const drawOffscreen = (ctx: CanvasRenderingContext2D, elapsed: number) => {
    ctx.clearRect(0, 0, LOW_RES_W, LOW_RES_H);
    
    const centerX = LOW_RES_W / 2;
    const centerY = LOW_RES_H - 10;

    // Draw Wilson Cloud (Condensation Cloud)
    if (elapsed > 0.1 && elapsed < 1.5) {
      const wilsonLife = 1 - (elapsed - 0.1) / 1.4;
      const wilsonRadiusX = 80 * Math.pow(elapsed, 0.5);
      const wilsonRadiusY = 40 * Math.pow(elapsed, 0.5);
      
      ctx.beginPath();
      // Draw a dome shape
      ctx.ellipse(centerX, centerY - 10, wilsonRadiusX, wilsonRadiusY, 0, Math.PI, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, ' + (0.3 * wilsonLife) + ')';
      ctx.fill();
      
      // Outline
      ctx.beginPath();
      ctx.ellipse(centerX, centerY - 10, wilsonRadiusX, wilsonRadiusY, 0, Math.PI, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, ' + (0.5 * wilsonLife) + ')';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Draw Nuclear Shadows
    const shockwaveRadius = elapsed * 150;
    
    const drawSilhouette = (x: number, y: number, type: 'person' | 'tree') => {
      const dist = Math.abs(x - centerX);
      const isDestroyed = dist < shockwaveRadius;
      
      if (!isDestroyed && elapsed < 2) {
        ctx.fillStyle = '#000000';
      } else {
        ctx.fillStyle = `rgba(0, 0, 0, ${Math.max(0.05, 0.3 - elapsed * 0.01)})`;
        ctx.save();
        ctx.translate(x, y);
        const skew = x < centerX ? 1.5 : -1.5;
        ctx.transform(1, 0, skew, 1, 0, 0);
        ctx.scale(1, 0.1);
        x = 0;
        y = 0;
      }
      
      if (type === 'person') {
        ctx.fillRect(x - 2, y - 15, 4, 15);
        ctx.fillRect(x - 4, y - 10, 8, 2);
        ctx.fillRect(x - 2, y - 18, 4, 4);
      } else if (type === 'tree') {
        ctx.fillRect(x - 1.5, y - 25, 3, 25);
        ctx.beginPath();
        ctx.arc(x, y - 25, 10, 0, Math.PI * 2);
        ctx.fill();
      }
      
      if (isDestroyed || elapsed >= 2) {
        ctx.restore();
      }
    };

    // Draw order: Shockwave -> Dust -> Stem -> Cap -> Core -> Smoke -> Debris -> Spark -> Slag -> Ash
    const order = ['shockwave', 'dust', 'stem', 'cap', 'core', 'smoke', 'debris', 'spark', 'slag', 'ash'];
    
    const layers: Record<string, Particle[]> = {
      shockwave: [], dust: [], stem: [], cap: [], core: [], smoke: [], debris: [], spark: [], slag: [], ash: []
    };
    
    for (const p of particlesRef.current) {
      if (p.delay <= 0 && layers[p.type]) {
        layers[p.type].push(p);
      }
    }

    for (const type of order) {
      // Sort cap and stem particles by colorStage descending (darker smoke in back, bright fire in front)
      // This creates the layered, volumetric look of a real explosion
      if (type === 'cap' || type === 'stem') {
        layers[type].sort((a, b) => b.colorStage - a.colorStage);
      }

      for (const p of layers[type]) {
        const colorIdx = Math.min(Math.floor(p.colorStage), PALETTE.length - 1);
        
        if (type === 'shockwave') {
          ctx.beginPath();
          ctx.ellipse(Math.floor(p.x), Math.floor(p.y), Math.floor(p.size * 2), Math.floor(p.size * 0.4), 0, 0, Math.PI * 2);
          ctx.strokeStyle = PALETTE[colorIdx];
          ctx.lineWidth = 1;
          ctx.stroke();
          continue;
        }

        if (type === 'spark' || type === 'debris' || type === 'ash' || type === 'slag') {
          ctx.fillStyle = PALETTE[colorIdx];
          ctx.fillRect(Math.floor(p.x), Math.floor(p.y), Math.floor(p.size), Math.floor(p.size));
          continue;
        }

        // Draw organic pixel clusters for smoke, fire, and core
        drawPixelCluster(ctx, p.x, p.y, p.size, colorIdx);
      }
    }
  };

  useEffect(() => {
    if (stage === 'idle') {
      particlesRef.current = [];
      const timer = setTimeout(() => {
        if (canvasRef.current) {
          const ctx = canvasRef.current.getContext('2d');
          if (ctx) ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
        }
        if (offscreenCanvasRef.current) {
          const offCtx = offscreenCanvasRef.current.getContext('2d');
          if (offCtx) offCtx.clearRect(0, 0, offscreenCanvasRef.current.width, offscreenCanvasRef.current.height);
        }
      }, 2000);
      return () => clearTimeout(timer);
    }

    const canvas = canvasRef.current;
    const offscreenCanvas = offscreenCanvasRef.current;
    if (!canvas || !offscreenCanvas) return;
    
    const ctx = canvas.getContext('2d');
    const offCtx = offscreenCanvas.getContext('2d');
    if (!ctx || !offCtx) return;

    // Ensure crisp pixel scaling
    ctx.imageSmoothingEnabled = false;
    offCtx.imageSmoothingEnabled = false;

    const render = (time: number) => {
      if (startTimeRef.current === 0) startTimeRef.current = time;
      
      const elapsed = (time - startTimeRef.current) / 1000;

      if (stage === 'missile') {
        offCtx.clearRect(0, 0, LOW_RES_W, LOW_RES_H);
        const duration = 1.5;
        const progress = Math.min(elapsed / duration, 1);
        const t = Math.pow(progress, 2);

        const startX = LOW_RES_W * 0.9;
        const startY = -20;
        const endX = LOW_RES_W / 2;
        const endY = LOW_RES_H - 10;

        const currentX = startX + (endX - startX) * t;
        const currentY = startY + (endY - startY) * t;

        // Pixelated Missile Trail
        for (let i = 0; i < 30; i++) {
          const stepT = i / 30;
          const px = startX + (currentX - startX) * stepT;
          const py = startY + (currentY - startY) * stepT;
          const jitter = (Math.random() - 0.5) * 6 * (1 - stepT);
          
          offCtx.fillStyle = i % 2 === 0 ? PALETTE[4] : PALETTE[2];
          offCtx.fillRect(Math.floor(px + jitter), Math.floor(py + jitter), 2, 2);
        }
        
        // Missile Head (Clearer shape)
        const angle = Math.atan2(endY - startY, endX - startX);
        offCtx.save();
        offCtx.translate(currentX, currentY);
        offCtx.rotate(angle - Math.PI / 2);
        
        // Body
        offCtx.fillStyle = '#cccccc';
        offCtx.fillRect(-2, -20, 4, 15);
        
        // Tip
        offCtx.fillStyle = '#d50000';
        offCtx.beginPath();
        offCtx.moveTo(-2, -5);
        offCtx.lineTo(0, 0);
        offCtx.lineTo(2, -5);
        offCtx.fill();
        
        // Fins
        offCtx.fillStyle = '#aa0000';
        offCtx.beginPath();
        offCtx.moveTo(-2, -15);
        offCtx.lineTo(-6, -20);
        offCtx.lineTo(-2, -20);
        offCtx.fill();
        
        offCtx.beginPath();
        offCtx.moveTo(2, -15);
        offCtx.lineTo(6, -20);
        offCtx.lineTo(2, -20);
        offCtx.fill();
        
        // Engine Flame
        offCtx.fillStyle = Math.random() > 0.5 ? '#ffaa00' : '#ff0000';
        offCtx.beginPath();
        offCtx.moveTo(-1, -20);
        offCtx.lineTo(0, -20 - (Math.random() * 10 + 5));
        offCtx.lineTo(1, -20);
        offCtx.fill();
        
        offCtx.restore();
      }

      const scale = canvas.width / LOW_RES_W;
      const scaledHeight = LOW_RES_H * scale;
      const yOffset = canvas.height - scaledHeight; // Align to bottom
      
      const mouseLowX = mouseRef.current.x / scale;
      const mouseLowY = (mouseRef.current.y - yOffset) / scale;

      if (stage === 'explosion' || stage === 'emp-blackout' || stage === 'aftermath') {
        updateParticles(time, mouseLowX, mouseLowY, mouseRef.current.vx / scale, mouseRef.current.vy / scale);
        drawOffscreen(offCtx, elapsed);
        
        // Geiger Counter
        const clickProbability = Math.max(0.005, 0.3 - elapsed * 0.015);
        if (Math.random() < clickProbability) {
          playGeigerClick();
        }
      }

      mouseRef.current.vx *= 0.5;
      mouseRef.current.vy *= 0.5;

      // Draw offscreen canvas to main canvas, scaling it up for chunky pixels
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      ctx.drawImage(offscreenCanvas, 0, yOffset, canvas.width, scaledHeight);

      requestRef.current = requestAnimationFrame(render);
    };

    if (stage === 'missile') {
      startTimeRef.current = 0;
      playWhistle(3);
    }
    if (stage === 'flash') {
      playCrack();
    }
    if (stage === 'explosion') {
      startTimeRef.current = performance.now();
      spawnExplosion();
      playExplosion();
    }

    requestRef.current = requestAnimationFrame(render);
    return () => {
      if (requestRef.current !== undefined) cancelAnimationFrame(requestRef.current);
    };
  }, [stage, dimensions]);

  return (
    <div className={`fixed inset-0 z-[9999] pointer-events-none overflow-hidden transition-opacity duration-[2000ms] ${stage === 'idle' ? 'opacity-0' : 'opacity-100'} ${(stage === 'explosion' || stage === 'emp-blackout' || stage === 'aftermath') ? 'sensor-glitch-active' : ''}`}>
      
      {stage === 'explosion' && <div className="shattered-glass" />}
      {stage === 'emp-blackout' && <div className="vhs-tracking" />}
      {stage === 'aftermath' && (
        <div className="fixed inset-0 pointer-events-none z-[9999]">
          {[...Array(50)].map((_, i) => (
            <div 
              key={i} 
              className="absolute w-0.5 h-4 bg-green-500/30 blur-[1px] animate-fallout-rain"
              style={{ 
                left: `${Math.random() * 100}%`, 
                top: `-20px`,
                animationDelay: `${Math.random() * 5}s`,
                animationDuration: `${2 + Math.random() * 2}s`
              }}
            />
          ))}
        </div>
      )}

      {/* Sensor Overload UI */}
      <AnimatePresence>
        {(stage === 'explosion' || stage === 'emp-blackout' || stage === 'aftermath') && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-[10005] pointer-events-none flex flex-col justify-between p-8"
            style={{
              background: 'repeating-linear-gradient(transparent, transparent 2px, rgba(0,0,0,0.1) 2px, rgba(0,0,0,0.1) 4px)',
            }}
          >
            <div className="text-red-500 font-mono text-xl font-bold animate-pulse">
              <span className="bg-black/50 px-2">[ RADIATION WARNING ]</span><br/>
              <span className="bg-black/50 px-2">SENSOR OVERLOAD</span>
            </div>
            <div className="text-red-500 font-mono text-sm opacity-70">
              <span className="bg-black/50 px-2">SYS.ERR: 0x{Math.floor(Math.random() * 1000000).toString(16).toUpperCase()}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* EMP Glitch Effect */}
      <AnimatePresence>
        {stage === 'explosion' && (
          <motion.div
            initial={{ opacity: 1 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 1.5, ease: "easeOut" }}
            className="absolute inset-0 z-[10001] mix-blend-difference pointer-events-none"
            style={{
              backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(255,255,255,0.1) 2px, rgba(255,255,255,0.1) 4px)',
              animation: 'emp-glitch 0.2s infinite'
            }}
          />
        )}
      </AnimatePresence>

      <style>{`
        @keyframes emp-glitch {
          0% { transform: translate(0, 0) scale(1); filter: hue-rotate(0deg); }
          20% { transform: translate(-5px, 5px) scale(1.02); filter: hue-rotate(90deg); }
          40% { transform: translate(5px, -5px) scale(0.98); filter: hue-rotate(180deg); }
          60% { transform: translate(-5px, -5px) scale(1.01); filter: hue-rotate(270deg); }
          80% { transform: translate(5px, 5px) scale(0.99); filter: hue-rotate(360deg); }
          100% { transform: translate(0, 0) scale(1); filter: hue-rotate(0deg); }
        }
        @keyframes sensor-glitch {
          0% { filter: none; }
          1% { filter: grayscale(100%) contrast(200%); }
          2% { filter: none; }
          15% { filter: none; }
          16% { filter: invert(100%) hue-rotate(180deg); }
          17% { filter: none; }
          100% { filter: none; }
        }
        .sensor-glitch-active {
          animation: sensor-glitch 3s infinite;
        }
        .heat-shimmer {
          animation: shimmer 3s infinite alternate ease-in-out;
        }
        @keyframes shimmer {
          0% { filter: blur(0px) contrast(1); transform: scale(1) skewX(0deg); }
          50% { filter: blur(1px) contrast(1.1); transform: scale(1.01) skewX(0.5deg); }
          100% { filter: blur(0px) contrast(1); transform: scale(1) skewX(-0.5deg); }
        }
      `}</style>

      {/* Dynamic Lighting Glow from Core */}
      <AnimatePresence>
        {(stage === 'explosion' || stage === 'aftermath') && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ 
              opacity: stage === 'explosion' ? [0.8, 0.2, 0.9, 0.3, 0.6, 0.4] : 0.05 
            }}
            transition={{
              duration: stage === 'explosion' ? 2 : 10,
              times: stage === 'explosion' ? [0, 0.1, 0.3, 0.5, 0.7, 1] : undefined,
              ease: "linear"
            }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-[#ffb300] mix-blend-screen blur-[80px]"
          />
        )}
      </AnimatePresence>

      {/* Flash Stage */}
      <AnimatePresence>
        {stage === 'flash' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.05 }}
            className="absolute inset-0 bg-white z-[10000]"
          />
        )}
      </AnimatePresence>

      {/* Refraction Shockwave Ring */}
      <AnimatePresence>
        {stage === 'explosion' && (
          <motion.div
            initial={{ scale: 0, opacity: 1 }}
            animate={{ scale: 30, opacity: 0 }}
            transition={{ duration: 2.5, ease: "easeOut" }}
            className="absolute left-1/2 bottom-[10%] -translate-x-1/2 translate-y-1/2 rounded-full border-[40px] border-white/10 z-[10003] pointer-events-none"
            style={{
              width: '100px', height: '100px',
              backdropFilter: 'blur(8px) contrast(1.5)',
              WebkitBackdropFilter: 'blur(8px) contrast(1.5)',
            }}
          />
        )}
      </AnimatePresence>

      {/* Retinal Burn-in / Afterimage */}
      <AnimatePresence>
        {stage === 'explosion' && (
          <motion.div
            initial={{ opacity: 0.8, scale: 1 }}
            animate={{ opacity: 0, scale: 1.5 }}
            transition={{ duration: 4, ease: "easeOut" }}
            className="absolute left-1/2 bottom-0 -translate-x-1/2 translate-y-1/2 w-[400px] h-[400px] rounded-full bg-cyan-400 mix-blend-difference blur-2xl z-[10002] pointer-events-none"
          />
        )}
      </AnimatePresence>

      {/* Screen Shake & Heat Shimmer */}
      <motion.div
        animate={stage === 'explosion' ? {
          x: [0, -15, 15, -10, 10, -5, 5, 0],
          y: [0, 15, -15, 10, -10, 5, -5, 0],
        } : {}}
        transition={{
          duration: 0.6,
          repeat: stage === 'explosion' ? 3 : 0,
          ease: "linear"
        }}
        className={`absolute inset-0 ${stage === 'explosion' || stage === 'aftermath' ? 'heat-shimmer' : ''}`}
      >
        <canvas
          ref={canvasRef}
          width={dimensions.width}
          height={dimensions.height}
          className="w-full h-full"
          style={{ imageRendering: 'pixelated' }}
        />
      </motion.div>

      {/* Aftermath Darkening */}
      <AnimatePresence>
        {stage === 'aftermath' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.5 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black z-[9998]"
          />
        )}
      </AnimatePresence>
    </div>
  );
};
