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
 * Live procedural dark-fantasy key art scene for the Shehab Souls title screen:
 * towering gothic ruins, eclipsed slate moon, volumetric light shafts, hanging chains,
 * resting Eclipse Knight in weathered steel plate & tattered dark-blue cloak beside a cyan bonfire
 * with cracked cyan-veined greatsword, rim lighting, drifting mist, and rising embers.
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

      // 9. Resting Shehab Eclipse Knight + Cyan Bonfire + Cracked Cyan Greatsword
      const kx = cliffCenter + (isLandscape ? -18 : -10);
      const ky = cliffTopY - 2;
      const kScale = Math.min(1.24, Math.max(0.82, height / 640));

      ctx.save();
      ctx.translate(kx, ky);
      ctx.scale(kScale, kScale);

      // Ground contact AO beneath knight and bonfire
      ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
      ctx.beginPath();
      ctx.ellipse(-6, 3, 44, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(58, 4, 30, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cyan bonfire bounce glow washing across the knight & stone terrace
      const bonfireX = 56;
      const bonfireY = 2;
      const firePulse = 1 + Math.sin(time * 8.4) * 0.08 + Math.cos(time * 14.2) * 0.04;
      const bfGlow = ctx.createRadialGradient(bonfireX, bonfireY - 18, 4, bonfireX - 18, bonfireY - 26, 128);
      bfGlow.addColorStop(0, 'rgba(125, 211, 252, 0.44)');
      bfGlow.addColorStop(0.32, 'rgba(56, 189, 248, 0.22)');
      bfGlow.addColorStop(0.68, 'rgba(30, 64, 175, 0.09)');
      bfGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = bfGlow;
      ctx.beginPath();
      ctx.arc(bonfireX - 12, bonfireY - 24, 128, 0, Math.PI * 2);
      ctx.fill();

      // Tattered dark-blue cloak cascading behind resting knight in the breeze
      const w1 = Math.sin(time * 2.5) * 6;
      const w2 = Math.cos(time * 3.3 + 0.8) * 9;
      const w3 = Math.sin(time * 4.1 + 1.6) * 11;
      const cloakGrad = ctx.createLinearGradient(-4, -64, -92, 2);
      cloakGrad.addColorStop(0, '#1c3b63');
      cloakGrad.addColorStop(0.55, '#102442');
      cloakGrad.addColorStop(1, '#08111f');
      ctx.fillStyle = cloakGrad;
      ctx.beginPath();
      ctx.moveTo(-4, -60);
      ctx.bezierCurveTo(-34, -64 + w1, -68, -46 + w2, -96, -24 + w3);
      ctx.lineTo(-82, -10 + w2 * 0.8);
      ctx.lineTo(-92, 2 + w3 * 0.5);
      ctx.lineTo(-56, 1);
      ctx.lineTo(-30, 4);
      ctx.lineTo(-10, -6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#05080f';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Subtle cyan rim highlight along cloak fold
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.5)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-4, -60);
      ctx.bezierCurveTo(-34, -64 + w1, -68, -46 + w2, -94, -24 + w3);
      ctx.stroke();

      // Kneeling / resting armored legs (left knee down on stone, right knee bent upward)
      ctx.fillStyle = '#252f3d';
      ctx.strokeStyle = '#070a10';
      ctx.lineWidth = 1.5;
      // Back knee resting on stone terrace
      ctx.beginPath();
      ctx.moveTo(-14, -22);
      ctx.lineTo(-24, -4);
      ctx.lineTo(-34, 0);
      ctx.lineTo(-16, 2);
      ctx.lineTo(-5, -14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Forward bent knee & sabaton planted toward bonfire
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(-2, -24);
      ctx.lineTo(14, -20);
      ctx.lineTo(17, 1);
      ctx.lineTo(6, 2);
      ctx.lineTo(5, -13);
      ctx.lineTo(-4, -14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Knee-cop highlight catching bonfire cyan light
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.ellipse(13, -18, 4.5, 4.0, 0.2, 0, Math.PI * 2);
      ctx.fill();

      // Weathered steel cuirass & layered tassets (leaning slightly forward toward fire)
      const chestGrad = ctx.createLinearGradient(-14, -60, 14, -18);
      chestGrad.addColorStop(0, '#475569');
      chestGrad.addColorStop(0.55, '#2b3647');
      chestGrad.addColorStop(1, '#141b26');
      ctx.fillStyle = chestGrad;
      ctx.strokeStyle = '#06090f';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(-13, -58);
      ctx.lineTo(11, -56);
      ctx.lineTo(8, -18);
      ctx.lineTo(-14, -20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Facing cyan rim light along chest plate
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.65)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(10.5, -55);
      ctx.lineTo(7.5, -20);
      ctx.stroke();

      // Tattered dark-blue scarf / mantle draping over steel pauldrons
      ctx.fillStyle = '#173256';
      ctx.strokeStyle = '#05080f';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-16, -57);
      ctx.quadraticCurveTo(0, -64, 14, -55);
      ctx.lineTo(11, -43);
      ctx.quadraticCurveTo(-2, -47, -15, -44);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Armored shoulder pauldron & resting arm braced on raised knee
      ctx.fillStyle = '#3b4a5e';
      ctx.beginPath();
      ctx.ellipse(-2, -52, 8.5, 6.5, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 5.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(2, -48);
      ctx.lineTo(9, -34);
      ctx.lineTo(14, -22);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.52)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(5, -46);
      ctx.lineTo(11, -33);
      ctx.stroke();

      // Iconic ridged visor helm tilted thoughtfully toward the fire
      ctx.save();
      ctx.translate(2, -60);
      ctx.rotate(0.14);
      // Neck cowl
      ctx.fillStyle = '#122847';
      ctx.beginPath();
      ctx.moveTo(-12, 4);
      ctx.quadraticCurveTo(0, -3, 12, 4);
      ctx.lineTo(10, 10);
      ctx.lineTo(-10, 10);
      ctx.closePath();
      ctx.fill();
      // Ridged steel helm dome
      const helmGrad = ctx.createLinearGradient(-12, -26, 12, 2);
      helmGrad.addColorStop(0, '#5a6b80');
      helmGrad.addColorStop(0.55, '#334155');
      helmGrad.addColorStop(1, '#1a2332');
      ctx.fillStyle = helmGrad;
      ctx.strokeStyle = '#06090f';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-12, 3);
      ctx.lineTo(-13, -12);
      ctx.quadraticCurveTo(-11, -24, 0, -27);
      ctx.quadraticCurveTo(11, -24, 13, -12);
      ctx.lineTo(12, 3);
      ctx.quadraticCurveTo(0, 6, -12, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Central ridge crest
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.moveTo(0, -30);
      ctx.lineTo(3.5, -18);
      ctx.lineTo(2, -3);
      ctx.lineTo(-2, -3);
      ctx.lineTo(-3.5, -18);
      ctx.closePath();
      ctx.fill();
      // Dark T-visor & subtle glowing cyan eye glint
      ctx.fillStyle = '#04070d';
      ctx.fillRect(-7, -11, 16, 2.6);
      ctx.fillRect(-1.2, -11, 3.2, 9);
      ctx.fillStyle = '#38bdf8';
      if (isHigh) {
        ctx.shadowColor = '#7dd3fc';
        ctx.shadowBlur = 9;
      }
      ctx.fillRect(1, -10.5, 5.5, 1.8);
      if (isHigh) ctx.shadowBlur = 0;
      ctx.restore();

      // Planted Cracked Cyan Greatsword tilted slightly in front of the knight
      ctx.save();
      ctx.translate(25, 2);
      ctx.rotate(-0.18);
      const bladeGrad = ctx.createLinearGradient(0, -86, 0, 2);
      bladeGrad.addColorStop(0, '#94a3b8');
      bladeGrad.addColorStop(0.55, '#475569');
      bladeGrad.addColorStop(0.85, '#1e293b');
      bladeGrad.addColorStop(1, '#38bdf8');
      ctx.fillStyle = bladeGrad;
      ctx.strokeStyle = '#05080f';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-4.8, -76);
      ctx.lineTo(4.8, -76);
      ctx.lineTo(3.6, 3);
      ctx.lineTo(-3.6, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Jagged cyan fracture runes along the greatsword blade
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-1, -64);
      ctx.lineTo(2.4, -52);
      ctx.lineTo(-2.1, -38);
      ctx.lineTo(2.2, -22);
      ctx.lineTo(-0.5, -8);
      ctx.stroke();

      // Crossguard & hilt
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#05080f';
      ctx.lineWidth = 1.3;
      ctx.fillRect(-14, -80, 28, 5);
      ctx.strokeRect(-14, -80, 28, 5);
      ctx.fillRect(-2.4, -99, 4.8, 19);
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(0, -101, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Cyan Bonfire hearth: ringed dark slate stones, ash mound, coiled sword shard, and dual-layer cyan flame
      ctx.save();
      ctx.translate(bonfireX, bonfireY);
      // Stone ring & ash mound
      ctx.fillStyle = '#0c131f';
      ctx.beginPath();
      ctx.ellipse(0, 1, 22, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      const hearthStones = [-18, -11, -4, 4, 11, 18];
      hearthStones.forEach((sxOff, idx) => {
        ctx.fillStyle = idx % 2 === 0 ? '#1e293b' : '#334155';
        ctx.beginPath();
        ctx.ellipse(sxOff, idx % 2 === 0 ? 2 : 0.5, 5.5, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
      });
      // Coiled fractured iron shard in fire
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(2, -1);
      ctx.quadraticCurveTo(5, -16, -2, -29);
      ctx.stroke();

      // Animated outer & inner cyan-cobalt flames
      const fH = (26 + Math.sin(time * 11) * 4.5) * firePulse;
      const fW = 12 + Math.cos(time * 9.5) * 2;
      const fSw = Math.sin(time * 7.2) * 3.5;
      ctx.fillStyle = pal.flameOuter;
      ctx.beginPath();
      ctx.moveTo(-fW, -1);
      ctx.quadraticCurveTo(-fW * 0.45, -fH * 0.68, fSw, -fH);
      ctx.quadraticCurveTo(fW * 0.45, -fH * 0.62, fW, -1);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = pal.flameInner;
      ctx.beginPath();
      ctx.moveTo(-fW * 0.52, -1);
      ctx.quadraticCurveTo(fSw * 0.4, -fH * 0.7, fW * 0.52, -1);
      ctx.closePath();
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
