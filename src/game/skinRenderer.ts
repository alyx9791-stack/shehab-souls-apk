import { CharacterSkinDef, SwordSkinDef, WorldChestDef } from './types';

export interface HelmAnimOpts {
  bobY?: number;
  tilt?: number;
  glint?: number;
  stage?: 1 | 2 | 3;
}

export function drawCharacterHelm(
  ctx: CanvasRenderingContext2D,
  skin: CharacterSkinDef,
  hitFlash: number,
  comboHigh: boolean,
  headOpts?: HelmAnimOpts
): void {
  const baseFill = hitFlash > 0.2 ? '#fff0eb' : skin.trimColor;
  const darkFill = hitFlash > 0.2 ? '#e69d94' : skin.armorColor;
  ctx.strokeStyle = '#0c0b0e';
  ctx.lineWidth = 1.9;

  switch (skin.helmStyle) {
    case 'eclipse_ridged': {
      const stage = headOpts?.stage ?? 1;
      // Stage 3 Eclipse Sovereign radiant halo + iron thorn crown behind helm
      if (stage >= 3) {
        ctx.save();
        ctx.strokeStyle = hitFlash > 0.2 ? '#fff0eb' : '#38bdf8';
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.arc(1, -46, 17.5, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 6; i++) {
          const a = -Math.PI * 0.9 + (i / 5) * Math.PI * 0.85;
          ctx.beginPath();
          ctx.moveTo(1 + Math.cos(a) * 14, -46 + Math.sin(a) * 14);
          ctx.lineTo(1 + Math.cos(a) * 21.5, -46 + Math.sin(a) * 21.5);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Dark tattered neck cowl / throat drape
      ctx.fillStyle = hitFlash > 0.2 ? '#e69d94' : skin.cloakColor;
      ctx.beginPath();
      ctx.moveTo(-13, -33);
      ctx.quadraticCurveTo(-11, -44, 0, -45);
      ctx.quadraticCurveTo(11, -44, 12, -33);
      ctx.lineTo(5, -31);
      ctx.lineTo(0, -34);
      ctx.lineTo(-6, -31);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Weathered steel rounded domed skull plate
      const steelGrad = ctx.createRadialGradient(-3, -50, 2, 2, -44, 15);
      if (hitFlash > 0.2) {
        steelGrad.addColorStop(0, '#fff2eb');
        steelGrad.addColorStop(1, '#c97870');
      } else {
        steelGrad.addColorStop(0, stage >= 2 ? '#8fa4bf' : '#7b8796');
        steelGrad.addColorStop(0.55, skin.armorColor);
        steelGrad.addColorStop(1, '#252c37');
      }
      ctx.fillStyle = steelGrad;
      ctx.beginPath();
      ctx.moveTo(-10.5, -37);
      ctx.quadraticCurveTo(-11.5, -56, 1, -57.5);
      ctx.quadraticCurveTo(13, -56.5, 11.5, -37.5);
      ctx.lineTo(4, -34.5);
      ctx.lineTo(-4, -34.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Central vertical steel ridge crest & lateral cheek-plate ridges
      ctx.fillStyle = hitFlash > 0.2 ? '#fff' : baseFill;
      ctx.beginPath();
      ctx.moveTo(0, -59.5);
      ctx.lineTo(4.2, -56.5);
      ctx.lineTo(5.2, -35);
      ctx.lineTo(1.5, -35);
      ctx.lineTo(0.8, -56);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Weathered diagonal scratch etching & Stage 2+ brow flange
      ctx.strokeStyle = stage >= 2 ? '#bae6fd' : '#aebbc9';
      ctx.lineWidth = stage >= 2 ? 1.3 : 1;
      ctx.beginPath();
      ctx.moveTo(-7, -50);
      ctx.lineTo(-3, -47);
      if (stage >= 2) {
        ctx.moveTo(-8, -46);
        ctx.lineTo(10, -46);
      }
      ctx.stroke();

      // Narrow shadowed T-shaped visor slit with cyan glint
      ctx.fillStyle = '#070a10';
      ctx.fillRect(0.5, -45.5, 10.2, 3);
      ctx.fillRect(5.2, -45.5, 2.2, 7.2);

      // Faint cyan eye slit energy (brighter in Stage 2/3 and high combo)
      ctx.fillStyle = skin.eyeColor;
      ctx.beginPath();
      ctx.arc(6.6, -44, comboHigh || stage >= 2 ? 2.1 : 1.5, 0, Math.PI * 2);
      ctx.fill();
      if (stage >= 2) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.beginPath();
        ctx.arc(6.6, -44, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'horned_mask': {
      // Iconic horned vessel mask
      const maskGrad = ctx.createRadialGradient(-2, -46, 2, 1, -43, 14);
      maskGrad.addColorStop(0, '#fbf8f2');
      maskGrad.addColorStop(0.7, baseFill);
      maskGrad.addColorStop(1, '#7c828f');
      ctx.fillStyle = maskGrad;
      ctx.beginPath();
      ctx.moveTo(-6, -50);
      ctx.quadraticCurveTo(-16, -67, -3, -70);
      ctx.quadraticCurveTo(-4, -58, 1, -52);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(1, -43.5, 11.8, 11.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(6, -50);
      ctx.quadraticCurveTo(16, -65, 8, -68);
      ctx.quadraticCurveTo(7.5, -57, 2.5, -52);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      drawEye(ctx, 6.2, -42.5, 3.4, 4.5, skin.eyeColor, comboHigh);
      break;
    }
    case 'capirote': {
      // Tall Blasphemous-inspired conical iron penitent helm
      ctx.fillStyle = darkFill;
      ctx.beginPath();
      ctx.moveTo(-11, -36);
      ctx.lineTo(-9, -49);
      ctx.lineTo(0, -78);
      ctx.lineTo(10, -49);
      ctx.lineTo(11, -36);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Trim band
      ctx.fillStyle = baseFill;
      ctx.fillRect(-9.5, -47, 19, 3.5);
      // Small crown thorns around brow
      ctx.strokeStyle = baseFill;
      ctx.lineWidth = 1.4;
      for (const tx of [-7, 0, 7]) {
        ctx.beginPath();
        ctx.moveTo(tx, -47);
        ctx.lineTo(tx + 1, -53);
        ctx.stroke();
      }
      ctx.fillStyle = '#09090b';
      ctx.fillRect(1, -43, 8, 2.5);
      ctx.fillStyle = skin.eyeColor;
      ctx.fillRect(4.5, -42.5, 3.5, 1.5);
      break;
    }
    case 'crown_spires': {
      // Gothic spiked crown over shadowed helm
      ctx.fillStyle = darkFill;
      ctx.beginPath();
      ctx.ellipse(0, -43.5, 11.5, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = baseFill;
      ctx.beginPath();
      ctx.moveTo(-11, -49);
      ctx.lineTo(-9, -63);
      ctx.lineTo(-4, -54);
      ctx.lineTo(1, -69);
      ctx.lineTo(6, -54);
      ctx.lineTo(10, -64);
      ctx.lineTo(11, -49);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      drawEye(ctx, 5.5, -43, 3.2, 3, skin.eyeColor, comboHigh);
      break;
    }
    case 'halo_veil':
    case 'solar_halo': {
      // Luminous halo ring behind veiled head
      const haloR = skin.helmStyle === 'solar_halo' ? 18 : 15;
      ctx.save();
      ctx.strokeStyle = skin.trimColor;
      ctx.lineWidth = skin.helmStyle === 'solar_halo' ? 2.6 : 1.8;
      ctx.beginPath();
      ctx.arc(-1, -46, haloR, 0, Math.PI * 2);
      ctx.stroke();
      if (skin.helmStyle === 'solar_halo') {
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(-1 + Math.cos(a) * haloR, -46 + Math.sin(a) * haloR);
          ctx.lineTo(-1 + Math.cos(a) * (haloR + 7), -46 + Math.sin(a) * (haloR + 7));
          ctx.stroke();
        }
      }
      ctx.restore();

      ctx.fillStyle = skin.cloakColor;
      ctx.beginPath();
      ctx.moveTo(-13, -34);
      ctx.quadraticCurveTo(-11, -55, 2, -55);
      ctx.quadraticCurveTo(13, -54, 11, -35);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0c0b10';
      ctx.beginPath();
      ctx.ellipse(4.5, -43, 5.5, 6.2, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = skin.eyeColor;
      ctx.beginPath();
      ctx.arc(6.5, -43.5, comboHigh ? 2.3 : 1.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'seraph_wings': {
      // Valkyrie winged helm
      ctx.fillStyle = baseFill;
      ctx.beginPath();
      ctx.moveTo(-5, -48);
      ctx.lineTo(-22, -62);
      ctx.lineTo(-15, -52);
      ctx.lineTo(-20, -48);
      ctx.lineTo(-8, -42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = darkFill;
      ctx.beginPath();
      ctx.ellipse(1, -44, 11, 10.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = baseFill;
      ctx.beginPath();
      ctx.moveTo(0, -54);
      ctx.lineTo(12, -46);
      ctx.lineTo(10, -41);
      ctx.lineTo(0, -44);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = skin.eyeColor;
      ctx.fillRect(4.5, -43.5, 5, 2);
      break;
    }
    case 'plague_beak': {
      // Beaked plague warden hat + mask
      ctx.fillStyle = darkFill;
      ctx.beginPath();
      ctx.ellipse(0, -49, 17, 4.5, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-9, -49);
      ctx.lineTo(-7, -60);
      ctx.lineTo(7, -60);
      ctx.lineTo(9, -49);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = baseFill;
      ctx.beginPath();
      ctx.ellipse(0, -43, 9.5, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Long curved beak
      ctx.beginPath();
      ctx.moveTo(6, -45);
      ctx.quadraticCurveTo(21, -42, 23, -34);
      ctx.quadraticCurveTo(14, -36, 5, -39);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = skin.eyeColor;
      ctx.beginPath();
      ctx.arc(5, -44, comboHigh ? 2.6 : 2.1, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'skull_visage': {
      // Bone reaper skull + draped hood
      ctx.fillStyle = skin.cloakColor;
      ctx.beginPath();
      ctx.moveTo(-14, -35);
      ctx.quadraticCurveTo(-13, -58, 2, -57);
      ctx.quadraticCurveTo(12, -56, 11, -43);
      ctx.lineTo(-2, -35);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = baseFill;
      ctx.beginPath();
      ctx.ellipse(2, -43.5, 9.5, 9.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Jaw notches
      ctx.fillRect(-2, -37, 8, 4);
      ctx.strokeRect(-2, -37, 8, 4);
      drawEye(ctx, 6.2, -44, 2.9, 3.2, skin.eyeColor, comboHigh);
      break;
    }
    case 'thorn_wreath': {
      // Draped brow bound with thorny bronze wreath
      ctx.fillStyle = skin.cloakColor;
      ctx.beginPath();
      ctx.ellipse(0, -44, 11.5, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = baseFill;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, -51, 13, 4.2, -0.05, 0, Math.PI * 2);
      ctx.stroke();
      for (const tx of [-11, -5, 2, 8, 12]) {
        ctx.beginPath();
        ctx.moveTo(tx, -51);
        ctx.lineTo(tx + (tx > 0 ? 3 : -3), -57);
        ctx.stroke();
      }
      drawEye(ctx, 5.5, -43, 3, 2.8, skin.eyeColor, comboHigh);
      break;
    }
    case 'ember_crown': {
      // Dark iron sovereign helm with blazing ember spikes
      ctx.fillStyle = darkFill;
      ctx.beginPath();
      ctx.ellipse(0, -44, 11.5, 11.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = skin.trimColor;
      for (const [bx, topY] of [
        [-9, -64],
        [-3, -72],
        [4, -70],
        [10, -61],
      ]) {
        ctx.beginPath();
        ctx.moveTo(bx - 3, -50);
        ctx.lineTo(bx, topY);
        ctx.lineTo(bx + 3, -50);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#0a0707';
      ctx.fillRect(0, -45, 10, 4);
      ctx.fillStyle = skin.eyeColor;
      ctx.fillRect(3.5, -44.2, 5.5, 2.2);
      break;
    }
    case 'void_hood': {
      // Deep shadow cowl with floating runes/horns
      ctx.fillStyle = skin.cloakColor;
      ctx.beginPath();
      ctx.moveTo(-14, -34);
      ctx.quadraticCurveTo(-15, -60, 0, -62);
      ctx.quadraticCurveTo(13, -56, 12, -41);
      ctx.lineTo(2, -35);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#09060e';
      ctx.beginPath();
      ctx.ellipse(4, -43.5, 6.2, 7, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = skin.eyeColor;
      ctx.beginPath();
      ctx.ellipse(6.5, -43.5, 2.8, 1.8, -0.1, 0, Math.PI * 2);
      ctx.fill();
      // Floating crescent horn
      ctx.strokeStyle = skin.trimColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-2, -62, 7, Math.PI * 0.15, Math.PI * 0.85, false);
      ctx.stroke();
      break;
    }
    case 'blocky_owner': {
      ctx.fillStyle = '#3d2817';
      ctx.fillRect(-11, -62, 22, 10);
      ctx.fillRect(-12, -54, 4, 14);

      ctx.fillStyle = '#e8c39e';
      ctx.fillRect(-8, -54, 18, 16);

      ctx.fillStyle = '#1e1b18';
      ctx.fillRect(-3, -48, 3, 3);
      ctx.fillRect(3, -48, 3, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-2, -47, 1.5, 1.5);
      ctx.fillRect(4, -47, 1.5, 1.5);

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-2, -41, 7, 2);

      ctx.fillStyle = skin.trimColor;
      ctx.fillRect(-9, -64, 20, 3);
      break;
    }
    case 'oversized_iron_head': {
      const bobY = headOpts?.bobY ?? 0;
      const tilt = headOpts?.tilt ?? 0;
      const glint = headOpts?.glint ?? 0;

      ctx.save();
      ctx.translate(1, -33 + bobY);
      ctx.rotate(tilt);

      // Reinforced thick gorget collar
      ctx.fillStyle = hitFlash > 0.2 ? '#e69d94' : '#1b191d';
      ctx.strokeStyle = '#070608';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-13, 3);
      ctx.lineTo(13, 3);
      ctx.lineTo(15, -6);
      ctx.lineTo(-14, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Oversized forged dark-iron skull-battering greathelm (about 2.1x standard size!)
      const domeGrad = ctx.createRadialGradient(-6, -29, 3, 2, -20, 31);
      if (hitFlash > 0.2) {
        domeGrad.addColorStop(0, '#fff2eb');
        domeGrad.addColorStop(0.65, '#e89e93');
        domeGrad.addColorStop(1, '#8c3730');
      } else {
        domeGrad.addColorStop(0, '#625b58');
        domeGrad.addColorStop(0.38, darkFill);
        domeGrad.addColorStop(0.85, '#171518');
        domeGrad.addColorStop(1, '#0c0b0e');
      }
      ctx.fillStyle = domeGrad;
      ctx.beginPath();
      ctx.moveTo(-21, -2);
      ctx.lineTo(-24, -22);
      ctx.quadraticCurveTo(-22, -45, 2, -46);
      ctx.quadraticCurveTo(25, -45, 27, -21);
      ctx.lineTo(24, -3);
      ctx.lineTo(12, 3);
      ctx.lineTo(-12, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Forge highlight arc on iron dome
      ctx.strokeStyle = 'rgba(235, 224, 206, 0.34)';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, -23, 19, -2.55, -0.78);
      ctx.stroke();

      // Heavy central iron crest ridge
      ctx.fillStyle = hitFlash > 0.2 ? '#f5cfc4' : '#3a3436';
      ctx.strokeStyle = '#09080a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-2, -47);
      ctx.lineTo(3, -47);
      ctx.lineTo(5, -40);
      ctx.lineTo(4, 2);
      ctx.lineTo(-2, 2);
      ctx.lineTo(-3, -40);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Hammered bronze-gold Iron Crown band with front battering spikes
      ctx.fillStyle = baseFill;
      ctx.beginPath();
      ctx.moveTo(-24, -25);
      ctx.quadraticCurveTo(2, -30, 27, -25);
      ctx.lineTo(26, -18);
      ctx.quadraticCurveTo(2, -23, -23, -18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Crown battering spikes (the Iron Crown!)
      ctx.beginPath();
      ctx.moveTo(-9, -25);
      ctx.lineTo(-5, -34);
      ctx.lineTo(0, -27);
      ctx.lineTo(4, -38);
      ctx.lineTo(10, -27);
      ctx.lineTo(15, -33);
      ctx.lineTo(18, -25);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Crown rivets
      ctx.fillStyle = '#181008';
      for (const [rx, ry] of [
        [-15, -22.5],
        [0, -24],
        [15, -22.5],
        [-14, -6],
        [-6, -4.5],
      ]) {
        ctx.beginPath();
        ctx.arc(rx, ry, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Battle dent scar across side cheekplate
      ctx.strokeStyle = '#7c7066';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-16, -11);
      ctx.lineTo(-8, -14);
      ctx.stroke();

      // Menacing visor slit
      ctx.fillStyle = '#070607';
      ctx.beginPath();
      ctx.moveTo(-4, -15.5);
      ctx.lineTo(22.5, -14.5);
      ctx.lineTo(20.5, -8);
      ctx.lineTo(-4, -9);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#574a3e';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Glowing amber-crimson eyes with charge/combo flare
      const eyeGlow = Math.max(glint, comboHigh ? 0.65 : 0);
      if (eyeGlow > 0.05) {
        const g = ctx.createRadialGradient(14, -11.8, 1, 14, -11.8, 18 + eyeGlow * 14);
        g.addColorStop(0, `rgba(255, 232, 160, ${Math.min(0.85, eyeGlow * 0.85)})`);
        g.addColorStop(0.5, `rgba(255, 130, 48, ${Math.min(0.45, eyeGlow * 0.45)})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(14, -11.8, 18 + eyeGlow * 14, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = eyeGlow > 0.5 ? '#fff3c4' : skin.eyeColor;
      ctx.beginPath();
      ctx.ellipse(6.5, -11.8, 3.2, 1.8 + eyeGlow * 0.5, 0.08, 0, Math.PI * 2);
      ctx.ellipse(16.2, -11.6, 3.1, 1.8 + eyeGlow * 0.6, -0.05, 0, Math.PI * 2);
      ctx.fill();

      // Sharp Sekiro-style 4-point visor glint star on charge / dive / deflect
      if (glint > 0.25) {
        const sx = 16.5;
        const sy = -11.8;
        const arm = 10 + glint * 14;
        ctx.save();
        ctx.globalAlpha = Math.min(1, glint);
        ctx.fillStyle = '#fff9df';
        ctx.beginPath();
        ctx.moveTo(sx - arm, sy);
        ctx.lineTo(sx - 1.8, sy - 1.8);
        ctx.lineTo(sx, sy - arm * 0.78);
        ctx.lineTo(sx + 1.8, sy - 1.8);
        ctx.lineTo(sx + arm, sy);
        ctx.lineTo(sx + 1.8, sy + 1.8);
        ctx.lineTo(sx, sy + arm * 0.78);
        ctx.lineTo(sx - 1.8, sy + 1.8);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
      break;
    }
    case 'athlete_miasma': {
      // Swirling pale-green/chartreuse miasma wisps behind the fighter's shoulders
      ctx.save();
      ctx.strokeStyle = 'rgba(163, 230, 53, 0.55)';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-2, -46, 17, 0.85, 2.55);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(190, 242, 100, 0.42)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(4, -42, 19, -0.7, 0.9);
      ctx.stroke();
      ctx.restore();

      // Athletic neck
      ctx.fillStyle = hitFlash > 0.2 ? '#f5cfc4' : '#c69570';
      ctx.fillRect(-3.5, -39, 7, 6);

      // Head silhouette (warm olive skin matching portrait)
      ctx.fillStyle = hitFlash > 0.2 ? '#fff2eb' : '#d6a47e';
      ctx.strokeStyle = '#0d0b09';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(1.5, -45.5, 9.2, 10.2, 0.04, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Thick dark curly hair cap (clusters of curls)
      ctx.fillStyle = hitFlash > 0.2 ? '#e69d94' : '#231c18';
      ctx.beginPath();
      ctx.arc(-3.5, -53, 5.2, 0, Math.PI * 2);
      ctx.arc(1.5, -56, 5.8, 0, Math.PI * 2);
      ctx.arc(7, -53.5, 5.1, 0, Math.PI * 2);
      ctx.arc(-7.2, -49.2, 4.1, 0, Math.PI * 2);
      ctx.arc(-5.5, -45.8, 3.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Defined brows + sharp dark eyes + slight confident grin
      ctx.fillStyle = '#1d1612';
      ctx.fillRect(0.2, -48.6, 4.6, 1.5);
      ctx.fillRect(6.2, -48.8, 4.0, 1.5);
      ctx.fillStyle = '#18120e';
      ctx.beginPath();
      ctx.arc(2.6, -45.4, comboHigh ? 1.5 : 1.2, 0, Math.PI * 2);
      ctx.arc(8.1, -45.6, comboHigh ? 1.5 : 1.2, 0, Math.PI * 2);
      ctx.fill();
      if (comboHigh) {
        ctx.fillStyle = '#bef264';
        ctx.beginPath();
        ctx.arc(8.4, -45.8, 0.75, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#5c3826';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(2.4, -40.5);
      ctx.quadraticCurveTo(5.6, -38.8, 8.2, -41.0);
      ctx.stroke();
      break;
    }
    case 'brawler_cap': {
      const glint = headOpts?.glint ?? 0;
      // Subtle ember heat halo behind head when combo high or counter-jab ready
      if (comboHigh || glint > 0.15) {
        ctx.save();
        const aura = ctx.createRadialGradient(0, -45, 4, 0, -45, 22);
        aura.addColorStop(0, `rgba(245, 158, 11, ${0.38 + glint * 0.35})`);
        aura.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, -45, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Muscular brawler neck
      ctx.fillStyle = hitFlash > 0.2 ? '#f5cfc4' : '#c48f6b';
      ctx.fillRect(-4.2, -39.5, 8.4, 6.5);

      // Determined jawline & warm olive-bronze skin matching portrait
      ctx.fillStyle = hitFlash > 0.2 ? '#fff2eb' : '#d5a07a';
      ctx.strokeStyle = '#0d0b09';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(1.5, -45.5, 9.2, 9.8, 0.03, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Short dark hairline peeking under front of backward cap
      ctx.fillStyle = hitFlash > 0.2 ? '#e69d94' : '#1f1814';
      ctx.beginPath();
      ctx.moveTo(-1.5, -52.5);
      ctx.quadraticCurveTo(4.5, -55.2, 9.2, -51.4);
      ctx.lineTo(7.4, -49.6);
      ctx.quadraticCurveTo(3.2, -51.4, -1.5, -50.2);
      ctx.closePath();
      ctx.fill();

      // Backward charcoal cap dome + rear strap + backward brim
      ctx.fillStyle = hitFlash > 0.2 ? '#c4b8b4' : '#2b2d33';
      ctx.strokeStyle = '#0a0909';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0.4, -50.6, 9.8, Math.PI * 0.98, -0.08);
      ctx.quadraticCurveTo(4.5, -52.5, -9.2, -49.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Seam ridge & cap button
      ctx.strokeStyle = '#474b54';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0.2, -60.2);
      ctx.quadraticCurveTo(3.2, -55.6, 3.8, -51.6);
      ctx.stroke();

      // Backward bill / visor pointing behind the fighter
      ctx.fillStyle = hitFlash > 0.2 ? '#b8acab' : '#1d1f24';
      ctx.strokeStyle = '#0a0909';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-7.8, -50.6);
      ctx.lineTo(-17.2, -47.2);
      ctx.quadraticCurveTo(-16.2, -44.6, -7.2, -47.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Front strap buckle notch across forehead edge of backward cap
      ctx.fillStyle = '#18191e';
      ctx.fillRect(-1.5, -52.2, 10.6, 2.5);
      ctx.strokeStyle = '#8b929e';
      ctx.lineWidth = 1;
      ctx.strokeRect(2.2, -52.4, 3.0, 2.8);

      // Sharp brows, focused eyes, ember glint on charge/counter
      ctx.fillStyle = '#18120e';
      ctx.fillRect(0.2, -48.2, 4.4, 1.5);
      ctx.fillRect(6.0, -48.4, 4.0, 1.5);
      ctx.fillStyle = comboHigh || glint > 0.3 ? '#ffbe66' : '#17110d';
      ctx.beginPath();
      ctx.arc(2.6, -45.3, comboHigh ? 1.45 : 1.2, 0, Math.PI * 2);
      ctx.arc(7.9, -45.4, comboHigh ? 1.45 : 1.2, 0, Math.PI * 2);
      ctx.fill();

      // Determined mouth line
      ctx.strokeStyle = '#5c3826';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(2.8, -40.3);
      ctx.lineTo(7.4, -40.5);
      ctx.stroke();
      break;
    }
    default: {
      // ash_knight: classic hooded dark-fantasy knight visor
      ctx.fillStyle = skin.cloakColor;
      ctx.beginPath();
      ctx.moveTo(-14, -34);
      ctx.quadraticCurveTo(-13, -56, 0, -56);
      ctx.quadraticCurveTo(12, -55, 12, -41);
      ctx.lineTo(4, -34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = darkFill;
      ctx.beginPath();
      ctx.ellipse(2.5, -43, 8.6, 8.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0d0b0e';
      ctx.fillRect(1, -44.8, 9.5, 3.6);
      ctx.fillStyle = skin.eyeColor;
      ctx.beginPath();
      ctx.arc(6.8, -43, comboHigh ? 1.9 : 1.4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }
}

function drawEye(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  glowColor: string,
  comboHigh: boolean
): void {
  ctx.fillStyle = '#0d0b0f';
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = glowColor;
  ctx.beginPath();
  ctx.arc(x + 0.8, y - 0.5, comboHigh ? 1.9 : 1.35, 0, Math.PI * 2);
  ctx.fill();
}

export function drawHeldBlade(
  ctx: CanvasRenderingContext2D,
  sword: SwordSkinDef,
  starterSwordStage: 1 | 2 | 3 = 1
): void {
  const grad = ctx.createLinearGradient(0, -4, 0, 4);
  grad.addColorStop(0, sword.coreColor);
  grad.addColorStop(0.55, sword.bladeColor);
  grad.addColorStop(1, sword.hiltColor);

  ctx.fillStyle = grad;
  ctx.strokeStyle = '#141216';
  ctx.lineWidth = 1.25;

  switch (sword.bladeStyle) {
    case 'cracked_greatsword': {
      // Weathered steel greatsword silhouette evolving across 3 tiers with cyan fracture energy
      const bladeLen = starterSwordStage >= 3 ? 58 : starterSwordStage === 2 ? 56 : 54;
      const shoulderX = bladeLen - 11;
      const bladeHalfW = starterSwordStage >= 3 ? 6.0 : starterSwordStage === 2 ? 5.7 : 5.4;

      if (starterSwordStage >= 2) {
        ctx.save();
        ctx.fillStyle =
          starterSwordStage >= 3 ? 'rgba(56, 189, 248, 0.24)' : 'rgba(56, 189, 248, 0.13)';
        ctx.beginPath();
        ctx.moveTo(0, -(bladeHalfW + 3));
        ctx.lineTo(shoulderX, -7.2);
        ctx.lineTo(bladeLen + 3.5, 0);
        ctx.lineTo(shoulderX, 7.2);
        ctx.lineTo(0, bladeHalfW + 3);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      ctx.beginPath();
      ctx.moveTo(0, -bladeHalfW);
      ctx.lineTo(shoulderX, -4.6);
      ctx.lineTo(bladeLen, 0);
      ctx.lineTo(shoulderX, 4.6);
      ctx.lineTo(0, bladeHalfW);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Tempered cyan cutting edge in Tier 2+
      if (starterSwordStage >= 2) {
        ctx.strokeStyle = starterSwordStage >= 3 ? '#e0f2fe' : '#7dd3fc';
        ctx.lineWidth = starterSwordStage >= 3 ? 1.55 : 1.05;
        ctx.beginPath();
        ctx.moveTo(3, -bladeHalfW + 0.5);
        ctx.lineTo(shoulderX, -4.4);
        ctx.lineTo(bladeLen, 0);
        ctx.stroke();
      }

      // Jagged cyan crack veins pulsing along blade face
      ctx.save();
      ctx.strokeStyle = starterSwordStage >= 3 ? '#a5f3fc' : sword.sparkColor;
      ctx.lineWidth = starterSwordStage >= 3 ? 1.9 : starterSwordStage === 2 ? 1.6 : 1.35;
      ctx.beginPath();
      ctx.moveTo(8, -1.2);
      ctx.lineTo(14, 1.8);
      ctx.lineTo(20, -2.4);
      ctx.lineTo(27, 2.2);
      ctx.lineTo(35, -1.5);
      ctx.lineTo(bladeLen - 6, 0.2);
      ctx.stroke();

      if (starterSwordStage >= 2) {
        ctx.strokeStyle = sword.coreColor;
        ctx.lineWidth = starterSwordStage >= 3 ? 1.15 : 0.9;
        ctx.beginPath();
        ctx.moveTo(15, 1.6);
        ctx.lineTo(18, 4.0);
        ctx.moveTo(27, 2.1);
        ctx.lineTo(31, 4.1);
        ctx.moveTo(20, -2.2);
        ctx.lineTo(25, -4.2);
        if (starterSwordStage >= 3) {
          ctx.moveTo(35, -1.5);
          ctx.lineTo(41, -3.9);
          ctx.moveTo(39, 0.8);
          ctx.lineTo(44, 3.6);
        }
        ctx.stroke();
      } else {
        ctx.strokeStyle = sword.coreColor;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(15, 1.6);
        ctx.lineTo(18, 3.8);
        ctx.moveTo(27, 2.1);
        ctx.lineTo(31, 3.9);
        ctx.stroke();
      }

      // Crossguard fracture core gem for Tier 2/3
      if (starterSwordStage >= 2) {
        ctx.fillStyle = starterSwordStage >= 3 ? '#e0f2fe' : '#38bdf8';
        ctx.beginPath();
        ctx.arc(1.5, 0, starterSwordStage >= 3 ? 2.4 : 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      break;
    }
    case 'cleaver':
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.lineTo(38, -7);
      ctx.lineTo(44, 0);
      ctx.lineTo(39, 7);
      ctx.lineTo(0, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case 'curved':
      ctx.beginPath();
      ctx.moveTo(0, -2.8);
      ctx.quadraticCurveTo(22, -9, 48, -2);
      ctx.quadraticCurveTo(24, 1.5, 0, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case 'rapier':
      ctx.beginPath();
      ctx.moveTo(0, -2);
      ctx.lineTo(52, 0);
      ctx.lineTo(0, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case 'greatsword':
      ctx.beginPath();
      ctx.moveTo(0, -5);
      ctx.lineTo(44, -4);
      ctx.lineTo(54, 0);
      ctx.lineTo(44, 4);
      ctx.lineTo(0, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case 'serrated':
      ctx.beginPath();
      ctx.moveTo(0, -3.5);
      ctx.lineTo(12, -5.5);
      ctx.lineTo(18, -3);
      ctx.lineTo(28, -5.5);
      ctx.lineTo(35, -3);
      ctx.lineTo(48, 0);
      ctx.lineTo(36, 4);
      ctx.lineTo(0, 3.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case 'halberd':
      ctx.fillStyle = sword.hiltColor;
      ctx.fillRect(-8, -1.8, 52, 3.6);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(30, -2);
      ctx.lineTo(54, 0);
      ctx.lineTo(32, 3);
      ctx.lineTo(28, 12);
      ctx.lineTo(22, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case 'scythe':
      ctx.fillStyle = sword.hiltColor;
      ctx.fillRect(-8, -1.8, 48, 3.6);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(36, -1);
      ctx.quadraticCurveTo(50, 8, 38, 22);
      ctx.quadraticCurveTo(39, 10, 30, 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case 'flamberge':
      ctx.beginPath();
      ctx.moveTo(0, -3.8);
      ctx.bezierCurveTo(12, -7, 22, -1, 34, -5.5);
      ctx.lineTo(53, 0);
      ctx.lineTo(34, 5.5);
      ctx.bezierCurveTo(22, 1, 12, 7, 0, 3.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case 'minecraft_pixel':
      ctx.fillStyle = sword.hiltColor;
      ctx.fillRect(-10, -3, 8, 6);
      ctx.fillStyle = sword.bladeColor;
      ctx.fillRect(-12, -2, 3, 4);

      ctx.fillStyle = sword.arcColor;
      ctx.fillRect(-4, -8, 5, 16);

      ctx.fillStyle = sword.coreColor;
      for (let i = 0; i < 7; i++) {
        ctx.fillRect(1 + i * 6, -4 + i * 0.4, 6, 8 - i * 0.6);
      }
      ctx.fillStyle = sword.bladeColor;
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(2 + i * 6, -2, 6, 4);
      }
      ctx.fillStyle = '#1e1b4b';
      for (let i = 0; i < 5; i++) {
        ctx.fillRect(4 + i * 6, -1, 5, 2);
      }
      return;
    default:
      ctx.beginPath();
      ctx.moveTo(0, -3.5);
      ctx.quadraticCurveTo(22, -4.5, 47, 0);
      ctx.quadraticCurveTo(22, 3.8, 0, 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
  }

  // Fuller shine
  ctx.strokeStyle = sword.coreColor;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(4, -1);
  ctx.lineTo(36, -0.3);
  ctx.stroke();

  // Crossguard & grip
  ctx.fillStyle = sword.arcColor;
  ctx.fillRect(-3, -6.5, 4.5, 13);
  ctx.fillStyle = sword.hiltColor;
  ctx.fillRect(-10, -2, 8, 4);
}

export function drawWorldChest(
  ctx: CanvasRenderingContext2D,
  chest: WorldChestDef,
  opened: boolean,
  ambientTime: number
): void {
  const x = chest.x;
  const y = chest.y;
  const w = 44;
  const h = 30;
  const trim =
    chest.rarity === 'epic' ? '#f5b951' : chest.rarity === 'rare' ? '#7ac7f0' : '#b8965d';
  const body =
    chest.rarity === 'epic' ? '#3d1d17' : chest.rarity === 'rare' ? '#1c2a36' : '#332419';

  ctx.save();
  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(x, y + 2, 26, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm ambient beacon glow when closed
  if (!opened) {
    const pulse = 0.22 + Math.sin(ambientTime * 3.8 + x) * 0.08;
    const g = ctx.createRadialGradient(x, y - 18, 4, x, y - 18, 44);
    g.addColorStop(0, `${trim}${Math.round(pulse * 255).toString(16).padStart(2, '0')}`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y - 18, 44, 0, Math.PI * 2);
    ctx.fill();
  }

  // Chest base
  ctx.fillStyle = body;
  ctx.strokeStyle = trim;
  ctx.lineWidth = 2;
  ctx.fillRect(x - w * 0.5, y - h + 8, w, h - 8);
  ctx.strokeRect(x - w * 0.5, y - h + 8, w, h - 8);

  // Iron bands
  ctx.fillStyle = trim;
  ctx.fillRect(x - w * 0.5 + 7, y - h + 8, 3.5, h - 8);
  ctx.fillRect(x + w * 0.5 - 10.5, y - h + 8, 3.5, h - 8);

  if (opened) {
    // Open dark interior + tilted lid
    ctx.fillStyle = '#0d0907';
    ctx.fillRect(x - w * 0.5 + 3, y - h + 6, w - 6, 8);
    ctx.save();
    ctx.translate(x - w * 0.5, y - h + 8);
    ctx.rotate(-0.68);
    ctx.fillStyle = body;
    ctx.fillRect(0, -11, w, 11);
    ctx.strokeRect(0, -11, w, 11);
    ctx.restore();
  } else {
    // Arched closed lid
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.5 - 1, y - h + 8);
    ctx.quadraticCurveTo(x, y - h - 10, x + w * 0.5 + 1, y - h + 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Central clasp + sparkle
    ctx.fillStyle = trim;
    ctx.fillRect(x - 4, y - h + 6, 8, 10);
    ctx.fillStyle = '#fff9df';
    const sp = 2 + Math.sin(ambientTime * 6 + x) * 0.8;
    ctx.beginPath();
    ctx.arc(x, y - h + 11, sp, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
