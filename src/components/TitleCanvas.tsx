import { useEffect, useRef } from 'react';
import { getUiThemeById } from '../game/themes';
import { GraphicsQualityId } from '../game/types';

interface Ember {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  warm: boolean;
}

interface TitleCanvasProps {
  className?: string;
  graphicsQuality?: GraphicsQualityId;
  uiTheme?: string;
}

/**
 * Live procedural dark-fantasy key art scene for the Cinderfall title screen:
 * towering gothic ruins, eclipsed ash moon, volumetric light shafts, hanging chains,
 * lone knight silhouette with wind-driven cloak & glowing planted blade,
 * rim lighting, flickering braziers, drifting mist, and rising embers.
 */
export function TitleCanvas({ className = '', graphicsQuality = 'medium', uiTheme }: TitleCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const pal = getUiThemeById(uiTheme).canvas;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const isLow = graphicsQuality === 'low';
    const isHigh = graphicsQuality === 'high';
    const maxDpr = isLow ? 1 : isHigh ? 2.5 : 1.5;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    let pointerX = 0;
    let pointerY = 0;
    let smoothPx = 0;
    let smoothPy = 0;
    let rafId = 0;
    let time = 0;
    let lastTs = performance.now();

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const embers: Ember[] = [];
    const spawnEmber = (initial = false): Ember => ({
      x: Math.random() * width,
      y: initial ? Math.random() * height : height + 10 + Math.random() * 40,
      vx: -14 + Math.random() * 38,
      vy: -(22 + Math.random() * 58),
      size: 1 + Math.random() * 2.8,
      alpha: 0.35 + Math.random() * 0.65,
      life: initial ? Math.random() * 8 : 0,
      maxLife: 4.5 + Math.random() * 6.5,
      warm: Math.random() > 0.28,
    });
    const emberCount = isLow ? 0 : isHigh ? 68 : 34;
    for (let i = 0; i < emberCount; i++) embers.push(spawnEmber(true));

    const onPointerMove = (e: PointerEvent) => {
      pointerX = (e.clientX / Math.max(1, width) - 0.5) * 2;
      pointerY = (e.clientY / Math.max(1, height) - 0.5) * 2;
    };

    const drawGothicArch = (
      x: number,
      bottomY: number,
      archW: number,
      archH: number,
      pillarW: number,
      color: string
    ) => {
      ctx.fillStyle = color;
      // Left & right piers
      ctx.fillRect(x - archW * 0.5 - pillarW, bottomY - archH, pillarW, archH);
      ctx.fillRect(x + archW * 0.5, bottomY - archH, pillarW, archH);
      // Pointed ogival arch spandrel
      ctx.beginPath();
      ctx.moveTo(x - archW * 0.5 - pillarW, bottomY - archH);
      ctx.lineTo(x + archW * 0.5 + pillarW, bottomY - archH);
      ctx.lineTo(x + archW * 0.5 + pillarW, bottomY - archH - archW * 0.52);
      ctx.lineTo(x - archW * 0.5 - pillarW, bottomY - archH - archW * 0.52);
      ctx.closePath();
      ctx.moveTo(x - archW * 0.5, bottomY - archH + 2);
      ctx.quadraticCurveTo(x - archW * 0.44, bottomY - archH - archW * 0.28, x, bottomY - archH - archW * 0.44);
      ctx.quadraticCurveTo(x + archW * 0.44, bottomY - archH - archW * 0.28, x + archW * 0.5, bottomY - archH + 2);
      ctx.closePath();
      ctx.fill('evenodd');
    };

    const drawFrame = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      if (!reducedMotion) time += dt;

      smoothPx += (pointerX - smoothPx) * Math.min(1, dt * 3.5);
      smoothPy += (pointerY - smoothPy) * Math.min(1, dt * 3.5);

      const isLandscape = width >= height;
      const horizonY = isLandscape ? height * 0.62 : height * 0.52;
      const sunX = width * (isLandscape ? 0.5 : 0.5) - smoothPx * 10;
      const sunY = height * (isLandscape ? 0.29 : 0.24) - smoothPy * 6;
      const moonR = Math.min(width, height) * (isLandscape ? 0.165 : 0.19);

      // 1. Deep nocturnal themed sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, height);
      sky.addColorStop(0, pal.skyStops[0]);
      sky.addColorStop(0.32, pal.skyStops[1]);
      sky.addColorStop(0.58, pal.skyStops[2]);
      sky.addColorStop(0.76, pal.skyStops[3]);
      sky.addColorStop(1, pal.skyStops[4]);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);

      // 2. Radiant horizon bloom behind eclipsed moon
      const sunGlow = ctx.createRadialGradient(sunX, sunY, moonR * 0.45, sunX, sunY, moonR * 3.6);
      sunGlow.addColorStop(0, pal.sunGlow[0]);
      sunGlow.addColorStop(0.28, pal.sunGlow[1]);
      sunGlow.addColorStop(0.6, pal.sunGlow[2]);
      sunGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = sunGlow;
      ctx.fillRect(0, 0, width, height);

      // 3. Eclipsed Ashen Sun / Cathedral Rose Moon
      const coronaPulse = 1 + Math.sin(time * 1.4) * 0.03;
      ctx.save();
      ctx.translate(sunX, sunY);
      ctx.strokeStyle = pal.coronaStroke;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 0, moonR * coronaPulse, 0, Math.PI * 2);
      ctx.stroke();

      // Delicate gothic rose tracery behind eclipse
      ctx.strokeStyle = pal.traceryStroke;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, moonR * 1.24, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + time * 0.025;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * moonR * 1.03, Math.sin(a) * moonR * 1.03);
        ctx.lineTo(Math.cos(a) * moonR * 1.24, Math.sin(a) * moonR * 1.24);
        ctx.stroke();
      }

      // Dark core disc
      const discGrad = ctx.createRadialGradient(-moonR * 0.15, -moonR * 0.15, moonR * 0.1, 0, 0, moonR);
      discGrad.addColorStop(0, pal.discStops[0]);
      discGrad.addColorStop(0.84, pal.discStops[1]);
      discGrad.addColorStop(1, pal.discStops[2]);
      ctx.fillStyle = discGrad;
      ctx.beginPath();
      ctx.arc(0, 0, moonR * 0.99, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 4. Diagonal volumetric light shafts slicing through ruins (skipped on Low)
      if (!isLow) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const rayCount = isHigh ? 4 : 2;
        for (let i = 0; i < rayCount; i++) {
          const offset = (i - (rayCount - 1) * 0.5) * width * 0.22 + Math.sin(time * 0.32 + i * 1.7) * 18;
          const beamW = 70 + i * 26;
          const bx = sunX + offset - smoothPx * 18;
          const grad = ctx.createLinearGradient(bx, 0, bx - 120, height * 0.85);
          grad.addColorStop(0, pal.rayColors[0]);
          grad.addColorStop(0.55, pal.rayColors[1]);
          grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(bx - beamW * 0.4, 0);
          ctx.lineTo(bx + beamW * 0.4, 0);
          ctx.lineTo(bx - 160 + beamW, height * 0.9);
          ctx.lineTo(bx - 160 - beamW * 0.6, height * 0.9);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // 5. Distant cathedral skyline & broken needle spires (0.2x parallax)
      const p1x = -smoothPx * 20;
      const p1y = -smoothPy * 8;
      ctx.fillStyle = pal.spireFill;
      const spires = [
        { rx: 0.08, w: 0.045, h: 0.46 },
        { rx: 0.16, w: 0.06, h: 0.56 },
        { rx: 0.25, w: 0.04, h: 0.38 },
        { rx: 0.74, w: 0.04, h: 0.42 },
        { rx: 0.83, w: 0.065, h: 0.58 },
        { rx: 0.92, w: 0.045, h: 0.44 },
      ];
      for (const s of spires) {
        const sx = s.rx * width + p1x;
        const sw = Math.max(24, s.w * width);
        const sh = s.h * height;
        const baseY = horizonY + 80 + p1y;
        ctx.beginPath();
        ctx.moveTo(sx - sw * 0.6, baseY);
        ctx.lineTo(sx - sw * 0.36, baseY - sh * 0.65);
        ctx.lineTo(sx, baseY - sh);
        ctx.lineTo(sx + sw * 0.36, baseY - sh * 0.65);
        ctx.lineTo(sx + sw * 0.6, baseY);
        ctx.closePath();
        ctx.fill();

        // Subtle rim stroke on inner sun-facing edge
        ctx.strokeStyle = pal.spireRim;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        const innerSide = s.rx < 0.5 ? 1 : -1;
        ctx.moveTo(sx, baseY - sh);
        ctx.lineTo(sx + innerSide * sw * 0.36, baseY - sh * 0.65);
        ctx.stroke();

        // Slit lancet glowing window
        ctx.fillStyle = pal.windowGlow;
        ctx.fillRect(sx - 2, baseY - sh * 0.52, 4, sh * 0.12);
        ctx.fillStyle = pal.spireFill;
      }

      // 6. Atmospheric low haze between distant spires and mid ruins
      const midHaze = ctx.createLinearGradient(0, horizonY - 120, 0, horizonY + 140);
      midHaze.addColorStop(0, pal.hazeStops[0]);
      midHaze.addColorStop(0.55, pal.hazeStops[1]);
      midHaze.addColorStop(1, pal.hazeStops[2]);
      ctx.fillStyle = midHaze;
      ctx.fillRect(0, horizonY - 120, width, 260);

      // 7. Midground ruined gothic colonnade & hanging chains (0.45x parallax)
      const p2x = -smoothPx * 36;
      const p2y = -smoothPy * 14;
      const colonnadeBase = horizonY + 58 + p2y;
      const archSpan = Math.max(115, width * 0.14);
      const archH = Math.max(145, height * 0.28);
      drawGothicArch(width * 0.16 + p2x, colonnadeBase, archSpan, archH, 24, pal.archFill);
      drawGothicArch(width * 0.84 + p2x, colonnadeBase, archSpan, archH, 24, pal.archFill);

      // Broken viaduct bridge across horizon
      ctx.fillStyle = pal.archFill;
      ctx.fillRect(0, colonnadeBase - 14, width * 0.34 + p2x, 22);
      ctx.fillRect(width * 0.66 + p2x, colonnadeBase - 14, width * 0.4, 22);

      // Swaying hanging iron chains from upper vaults
      ctx.strokeStyle = 'rgba(20, 16, 15, 0.9)';
      ctx.lineWidth = 3;
      const chains = [0.09, 0.21, 0.78, 0.91];
      chains.forEach((rx, idx) => {
        const cx = rx * width + p2x * 1.15;
        const len = height * (0.28 + (idx % 2) * 0.12);
        const sway = Math.sin(time * (0.7 + idx * 0.15) + idx) * 10;
        ctx.beginPath();
        ctx.moveTo(cx, -10);
        ctx.quadraticCurveTo(cx + sway * 0.5, len * 0.5, cx + sway, len);
        ctx.stroke();
        // Faint lantern ember on two chains
        if (idx === 1 || idx === 2) {
          const ly = len + 6;
          const lx = cx + sway;
          const lg = ctx.createRadialGradient(lx, ly, 1, lx, ly, 36);
          lg.addColorStop(0, pal.cliffRim);
          lg.addColorStop(0.35, pal.brazierGlow[1]);
          lg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = lg;
          ctx.beginPath();
          ctx.arc(lx, ly, 36, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = pal.flameInner;
          ctx.fillRect(lx - 2.5, ly - 3, 5, 6);
        }
      });

      // 8. Foreground Obsidian Cliff / Cathedral Terrace (0.75x parallax)
      const p3x = -smoothPx * 52;
      const p3y = -smoothPy * 18;
      const cliffTopY = isLandscape ? height * 0.67 + p3y : height * 0.59 + p3y;
      const cliffCenter = width * 0.5 + p3x * 0.4;

      const cliffGrad = ctx.createLinearGradient(0, cliffTopY, 0, height);
      cliffGrad.addColorStop(0, pal.cliffStops[0]);
      cliffGrad.addColorStop(0.16, pal.cliffStops[1]);
      cliffGrad.addColorStop(1, pal.cliffStops[2]);
      ctx.fillStyle = cliffGrad;
      ctx.beginPath();
      ctx.moveTo(0, cliffTopY + 34);
      ctx.lineTo(cliffCenter - 190, cliffTopY + 12);
      ctx.lineTo(cliffCenter - 120, cliffTopY - 4);
      ctx.lineTo(cliffCenter + 120, cliffTopY - 4);
      ctx.lineTo(cliffCenter + 195, cliffTopY + 14);
      ctx.lineTo(width, cliffTopY + 38);
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();

      // Dramatic rim highlight along top stone terrace edge
      const edgeGrad = ctx.createLinearGradient(cliffCenter - 220, 0, cliffCenter + 220, 0);
      edgeGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      edgeGrad.addColorStop(0.5, pal.cliffRim);
      edgeGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.strokeStyle = edgeGrad;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cliffCenter - 200, cliffTopY + 10);
      ctx.lineTo(cliffCenter - 120, cliffTopY - 4);
      ctx.lineTo(cliffCenter + 120, cliffTopY - 4);
      ctx.lineTo(cliffCenter + 200, cliffTopY + 12);
      ctx.stroke();

      // Twin flickering brass braziers flanking the lone knight
      const brazierOffsets = [-145, 145];
      const flicker = Math.sin(time * 9) * 0.06 + Math.cos(time * 16) * 0.035;
      for (const bo of brazierOffsets) {
        const bx = cliffCenter + bo;
        const by = cliffTopY + 3;
        const glow = ctx.createRadialGradient(bx, by - 36, 3, bx, by - 36, 130);
        glow.addColorStop(0, pal.brazierGlow[0]);
        glow.addColorStop(0.45, pal.brazierGlow[1]);
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(bx, by - 36, 130, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#090707';
        ctx.fillRect(bx - 4, by - 28, 8, 28);
        ctx.beginPath();
        ctx.moveTo(bx - 16, by - 34);
        ctx.lineTo(bx + 16, by - 34);
        ctx.lineTo(bx + 10, by - 24);
        ctx.lineTo(bx - 10, by - 24);
        ctx.closePath();
        ctx.fill();

        const fl = 14 + Math.sin(time * 13 + bo) * 4 + flicker * 18;
        const fsw = Math.cos(time * 10 + bo) * 3;
        ctx.fillStyle = pal.flameOuter;
        ctx.beginPath();
        ctx.moveTo(bx - 9, by - 34);
        ctx.quadraticCurveTo(bx - 4, by - 34 - fl * 1.4, bx + fsw, by - 34 - fl * 2.1);
        ctx.quadraticCurveTo(bx + 5, by - 34 - fl * 1.3, bx + 9, by - 34);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = pal.flameInner;
        ctx.beginPath();
        ctx.moveTo(bx - 4, by - 34);
        ctx.quadraticCurveTo(bx + fsw * 0.4, by - 34 - fl * 1.2, bx + 4, by - 34);
        ctx.closePath();
        ctx.fill();
      }

      // 9. Lone Knight Hero Silhouette (planted glowing greatsword + flowing wind cloak + rim light)
      const kx = cliffCenter + (isLandscape ? -14 : 0);
      const ky = cliffTopY - 3;
      const kScale = Math.min(1.28, Math.max(0.84, height / 640));

      ctx.save();
      ctx.translate(kx, ky);
      ctx.scale(kScale, kScale);

      // Ground contact AO
      ctx.fillStyle = 'rgba(0,0,0,0.68)';
      ctx.beginPath();
      ctx.ellipse(0, 2, 34, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Backlit warm silhouette halo
      const kHalo = ctx.createRadialGradient(0, -56, 6, 0, -56, 92);
      kHalo.addColorStop(0, 'rgba(255, 192, 108, 0.24)');
      kHalo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = kHalo;
      ctx.beginPath();
      ctx.arc(0, -56, 92, 0, Math.PI * 2);
      ctx.fill();

      // Billowing layered cloak sweeping right in wind
      const w1 = Math.sin(time * 2.6) * 8;
      const w2 = Math.cos(time * 3.4 + 0.9) * 11;
      const w3 = Math.sin(time * 4.1 + 1.8) * 14;
      const cloakGrad = ctx.createLinearGradient(-10, -76, 118, -8);
      cloakGrad.addColorStop(0, pal.cloakStops[0]);
      cloakGrad.addColorStop(0.65, pal.cloakStops[1]);
      cloakGrad.addColorStop(1, pal.cloakStops[2]);
      ctx.fillStyle = cloakGrad;
      ctx.beginPath();
      ctx.moveTo(-4, -76);
      ctx.bezierCurveTo(34, -84 + w1, 76, -68 + w2, 116, -54 + w3);
      ctx.lineTo(96, -34 + w2 * 0.9);
      ctx.lineTo(108, -16 + w3 * 0.7);
      ctx.lineTo(66, -12 + w2 * 0.5);
      ctx.lineTo(38, -2 + w1 * 0.3);
      ctx.lineTo(-10, -14);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = pal.cloakRim;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-4, -76);
      ctx.bezierCurveTo(34, -84 + w1, 76, -68 + w2, 116, -54 + w3);
      ctx.stroke();

      // Armored boots & greaves
      ctx.fillStyle = pal.armorFill;
      ctx.beginPath();
      ctx.roundRect(-14, -30, 10, 30, 2);
      ctx.roundRect(4, -30, 10, 30, 2);
      ctx.fill();

      // Broad knight torso & pauldrons
      ctx.fillStyle = pal.armorFill;
      ctx.beginPath();
      ctx.moveTo(-18, -74);
      ctx.lineTo(18, -74);
      ctx.lineTo(14, -26);
      ctx.lineTo(-14, -26);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = pal.armorRim;
      ctx.lineWidth = 1.3;
      ctx.stroke();

      // Iconic Cinderfall horned / peaked gothic helm
      ctx.fillStyle = pal.armorFill;
      ctx.beginPath();
      ctx.moveTo(-12, -74);
      ctx.lineTo(-13, -94);
      ctx.lineTo(-19, -110);
      ctx.lineTo(-4, -99);
      ctx.lineTo(0, -122);
      ctx.lineTo(5, -99);
      ctx.lineTo(19, -109);
      ctx.lineTo(13, -94);
      ctx.lineTo(12, -74);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = pal.armorRim;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Glowing visor slit
      ctx.fillStyle = pal.visorFill;
      if (isHigh) {
        ctx.shadowColor = pal.visorShadow;
        ctx.shadowBlur = 10;
      }
      ctx.fillRect(-5, -89, 10, 2.2);
      if (isHigh) ctx.shadowBlur = 0;

      // Planted colossal glowing greatsword in front
      const sx = -26;
      ctx.save();
      ctx.translate(sx, 0);
      ctx.rotate(0.06);
      const bladeGrad = ctx.createLinearGradient(0, -100, 0, 0);
      bladeGrad.addColorStop(0, pal.bladeStops[0]);
      bladeGrad.addColorStop(0.5, pal.bladeStops[1]);
      bladeGrad.addColorStop(0.85, pal.bladeStops[2]);
      bladeGrad.addColorStop(1, pal.bladeStops[3]);
      ctx.fillStyle = bladeGrad;
      ctx.beginPath();
      ctx.moveTo(-4, -82);
      ctx.lineTo(4, -82);
      ctx.lineTo(3, 4);
      ctx.lineTo(-3, 4);
      ctx.closePath();
      ctx.fill();
      // Crossguard & pommel
      ctx.fillStyle = '#2e231c';
      ctx.fillRect(-15, -86, 30, 5);
      ctx.fillRect(-2.5, -106, 5, 20);
      ctx.fillStyle = pal.flameInner;
      ctx.beginPath();
      ctx.arc(0, -108, 4.2, 0, Math.PI * 2);
      ctx.fill();
      // Warm blade glow at hilt/tip
      const bGlow = ctx.createRadialGradient(0, -2, 2, 0, -2, 28);
      bGlow.addColorStop(0, pal.bladeGlow);
      bGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bGlow;
      ctx.beginPath();
      ctx.arc(0, -2, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.restore();

      // 10. Rising embers & ash motes across depth
      for (let i = 0; i < embers.length; i++) {
        const em = embers[i];
        if (!reducedMotion) {
          em.life += dt;
          em.x += (em.vx + Math.sin(time * 2 + i) * 14) * dt;
          em.y += em.vy * dt;
          if (em.life >= em.maxLife || em.y < -20 || em.x > width + 30 || em.x < -30) {
            embers[i] = spawnEmber(false);
            continue;
          }
        }
        const fade = Math.sin((em.life / em.maxLife) * Math.PI);
        ctx.globalAlpha = em.alpha * fade;
        ctx.fillStyle = em.warm ? pal.emberWarm : pal.emberCool;
        ctx.beginPath();
        ctx.arc(em.x, em.y, em.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 11. Subtle bottom & outer vignette scrim for crisp menu typography contrast
      const scrim = ctx.createLinearGradient(0, 0, 0, height);
      scrim.addColorStop(0, 'rgba(6, 5, 7, 0.56)');
      scrim.addColorStop(0.32, 'rgba(6, 5, 7, 0.14)');
      scrim.addColorStop(0.66, 'rgba(6, 5, 7, 0.58)');
      scrim.addColorStop(1, 'rgba(4, 3, 5, 0.92)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, width, height);

      if (!reducedMotion) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    rafId = requestAnimationFrame(drawFrame);
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, [graphicsQuality, uiTheme]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`absolute inset-0 h-full w-full block ${className}`}
    />
  );
}
