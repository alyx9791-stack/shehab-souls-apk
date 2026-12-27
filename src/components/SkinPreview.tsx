import { useState } from 'react';
import { CharacterSkinDef, StarterEvolutionStage, SwordSkinDef } from '../game/types';

export function CharacterSkinPreview({
  skin,
  size = 64,
  starterStage = 1,
  starterSwordStage = 1,
}: {
  skin: CharacterSkinDef;
  size?: number;
  starterStage?: StarterEvolutionStage;
  starterSwordStage?: StarterEvolutionStage;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  if (skin.portraitUrl && !imgFailed) {
    return (
      <img
        src={skin.portraitUrl}
        alt={skin.id}
        width={size}
        height={size}
        onError={() => setImgFailed(true)}
        className="h-full w-full object-cover object-top select-none"
        draggable={false}
      />
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="-36 -84 72 88"
      className="shrink-0 overflow-visible"
      aria-hidden="true"
    >
      {/* Subtle aura */}
      <circle
        cx="0"
        cy="-42"
        r={skin.evolvableStarter && starterStage >= 3 ? 30 : 26}
        fill={skin.particleColor}
        opacity={skin.evolvableStarter ? (starterStage === 3 ? 0.24 : starterStage === 2 ? 0.16 : 0.1) : 0.1}
      />

      {/* Tattered Cloak */}
      {skin.helmStyle === 'eclipse_ridged' ? (
        <g>
          <path
            d="M-6,-34 C-19,-22 -26,-6 -22,3 L-13,-1 L-9,3 L-2,-2 L5,1 L7,-34 Z"
            fill={skin.cloakColor}
            stroke={starterStage >= 2 ? '#38bdf8' : '#0b0908'}
            strokeWidth={starterStage >= 2 ? '1.6' : '1.8'}
          />
          {/* Cracked greatsword slung behind */}
          <g transform="translate(11,-12) rotate(-52)" stroke="#090c12" strokeWidth="1.2">
            <rect x="-12" y="-1.8" width="9" height="3.6" fill="#1e293b" />
            <rect x="-4" y="-5" width="3" height="10" fill={starterSwordStage >= 3 ? '#7dd3fc' : '#64748b'} />
            <path
              d="M-1,-3.2 L24,-2.5 L29,0 L24,2.5 L-1,3.2 Z"
              fill={starterSwordStage >= 3 ? '#93c5fd' : starterSwordStage === 2 ? '#8ca0b8' : '#7c8a9c'}
            />
            <path
              d="M3,-0.6 L8,1.2 L14,-1.4 L21,1"
              fill="none"
              stroke={starterSwordStage >= 3 ? '#bae6fd' : '#67e8f9'}
              strokeWidth={starterSwordStage >= 3 ? '1.7' : '1.2'}
            />
          </g>
        </g>
      ) : skin.cloakStyle === 'wing_cape' ? (
        <path
          d="M-4,-34 L-26,-10 L-14,-4 L-22,2 L2,-4 Z"
          fill={skin.cloakColor}
          stroke="#0b0908"
          strokeWidth="1.8"
        />
      ) : skin.cloakStyle === 'flowing_royal' ? (
        <path
          d="M-6,-34 C-22,-24 -28,-6 -24,2 L8,0 L4,-34 Z"
          fill={skin.cloakColor}
          stroke="#0b0908"
          strokeWidth="1.8"
        />
      ) : skin.cloakStyle === 'shadow_wisps' ? (
        <path
          d="M-6,-34 L-24,-18 L-16,-14 L-28,-2 L-10,-4 L-6,2 L4,-4 Z"
          fill={skin.cloakColor}
          stroke="#0b0908"
          strokeWidth="1.8"
        />
      ) : skin.cloakStyle === 'split' ? (
        <>
          <path
            d="M-4,-34 L-22,0 L-10,-2 L0,-28 Z"
            fill={skin.cloakColor}
            stroke="#0b0908"
            strokeWidth="1.8"
          />
          <path
            d="M2,-32 L-10,2 L4,-2 L8,-30 Z"
            fill={skin.cloakAccent}
            stroke="#0b0908"
            strokeWidth="1.5"
          />
        </>
      ) : (
        <path
          d="M-6,-34 C-18,-22 -24,-8 -20,1 L4,-2 L6,-34 Z"
          fill={skin.cloakColor}
          stroke="#0b0908"
          strokeWidth="1.8"
        />
      )}

      {/* Armored Torso */}
      <path
        d="M-9,-32 L9,-32 L11,-8 L-10,-8 Z"
        fill={skin.armorColor}
        stroke="#0b0908"
        strokeWidth="1.8"
      />
      <rect x="-10" y="-14" width="21" height="4" fill={skin.trimColor} opacity="0.85" />
      <rect x="-8" y="-33" width="16" height="4" fill={skin.trimColor} opacity="0.9" />
      {skin.helmStyle === 'eclipse_ridged' && (
        <g>
          {/* Reinforced pauldrons in Stage 2+ & cyan chest fracture runes in Stage 3 */}
          {starterStage >= 2 && (
            <>
              <ellipse cx="-10" cy="-31" rx="4.6" ry="3.6" fill={skin.trimColor} stroke="#090d14" strokeWidth="1.3" />
              <ellipse cx="10" cy="-31" rx="4.6" ry="3.6" fill={skin.trimColor} stroke="#090d14" strokeWidth="1.3" />
            </>
          )}
          {starterStage >= 3 && (
            <path
              d="M-4,-26 L0,-20 L4,-26 M0,-20 L0,-14"
              fill="none"
              stroke="#67e8f9"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          )}
        </g>
      )}

      {/* Distinct Helm / Mask Silhouette */}
      {skin.helmStyle === 'eclipse_ridged' && (
        <g stroke="#090d14" strokeWidth="1.7">
          {starterStage >= 3 && (
            <g stroke="#38bdf8" strokeWidth="1.8" fill="none" opacity="0.85">
              <circle cx="1" cy="-46" r="18" />
              <path d="M-13,-57 L-17,-63 M-5,-62 L-7,-69 M5,-62 L7,-69 M13,-57 L17,-63" />
            </g>
          )}
          {/* Dark neck cowl */}
          <path d="M-12,-33 Q0,-45 12,-33 L5,-31 L0,-34 L-6,-31 Z" fill={skin.cloakColor} />
          {/* Weathered steel ridged dome */}
          <path
            d="M-10.5,-37 Q-11.5,-56 1,-58 Q13,-56.5 11.5,-37.5 L4,-34.5 L-4,-34.5 Z"
            fill={skin.armorColor}
          />
          {/* Central ridge crest */}
          <path d="M0,-60 L4.5,-56.5 L5.2,-35 L1.4,-35 L0.8,-56 Z" fill={skin.trimColor} />
          {/* T-visor shadow + cyan eye spark */}
          <rect x="0.5" y="-45.5" width="10" height="3" fill="#070a10" stroke="none" />
          <rect x="5" y="-45.5" width="2.2" height="7" fill="#070a10" stroke="none" />
          <circle cx="6.6" cy="-44" r={starterStage >= 2 ? 2.2 : 1.6} fill={skin.eyeColor} stroke="none" />
          {starterStage >= 2 && (
            <line x1="-8" y1="-46" x2="10" y2="-46" stroke="#bae6fd" strokeWidth="1.2" />
          )}
        </g>
      )}
      {skin.helmStyle === 'horned_mask' && (
        <g stroke="#0b0908" strokeWidth="1.7">
          <path d="M-6,-50 Q-16,-67 -3,-71 Q-4,-58 1,-52 Z" fill={skin.trimColor} />
          <path d="M6,-50 Q16,-65 8,-68 Q7.5,-57 2.5,-52 Z" fill={skin.trimColor} />
          <ellipse cx="1" cy="-43.5" rx="11.5" ry="11" fill={skin.trimColor} />
          <ellipse cx="6.2" cy="-42.5" rx="3" ry="4.2" fill="#0b090e" stroke="none" />
          <circle cx="6.6" cy="-42.5" r="1.8" fill={skin.eyeColor} stroke="none" />
        </g>
      )}
      {skin.helmStyle === 'capirote' && (
        <g stroke="#0b0908" strokeWidth="1.7">
          <path d="M-11,-36 L-9,-49 L0,-79 L10,-49 L11,-36 Z" fill={skin.armorColor} />
          <rect x="-9.5" y="-47" width="19" height="3.5" fill={skin.trimColor} stroke="none" />
          <rect x="1" y="-43" width="8" height="2.6" fill="#09090b" stroke="none" />
          <rect x="4.5" y="-42.5" width="3.5" height="1.5" fill={skin.eyeColor} stroke="none" />
        </g>
      )}
      {skin.helmStyle === 'crown_spires' && (
        <g stroke="#0b0908" strokeWidth="1.7">
          <ellipse cx="0" cy="-43.5" rx="11.5" ry="11" fill={skin.armorColor} />
          <path
            d="M-11,-49 L-9,-64 L-4,-54 L1,-70 L6,-54 L10,-65 L11,-49 Z"
            fill={skin.trimColor}
          />
          <circle cx="5.5" cy="-43" r="2.4" fill={skin.eyeColor} stroke="none" />
        </g>
      )}
      {(skin.helmStyle === 'halo_veil' || skin.helmStyle === 'solar_halo') && (
        <g stroke="#0b0908" strokeWidth="1.7">
          <circle
            cx="-1"
            cy="-46"
            r={skin.helmStyle === 'solar_halo' ? 18 : 15}
            fill="none"
            stroke={skin.trimColor}
            strokeWidth={skin.helmStyle === 'solar_halo' ? 2.6 : 1.9}
          />
          {skin.helmStyle === 'solar_halo' &&
            [0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
              const rad = (deg * Math.PI) / 180;
              return (
                <line
                  key={deg}
                  x1={-1 + Math.cos(rad) * 18}
                  y1={-46 + Math.sin(rad) * 18}
                  x2={-1 + Math.cos(rad) * 25}
                  y2={-46 + Math.sin(rad) * 25}
                  stroke={skin.trimColor}
                  strokeWidth="2"
                />
              );
            })}
          <path d="M-13,-34 Q-11,-55 2,-55 Q13,-54 11,-35 Z" fill={skin.cloakColor} />
          <ellipse cx="4.5" cy="-43" rx="5.5" ry="6.2" fill="#0b0a0e" stroke="none" />
          <circle cx="6.4" cy="-43.5" r="2.1" fill={skin.eyeColor} stroke="none" />
        </g>
      )}
      {skin.helmStyle === 'seraph_wings' && (
        <g stroke="#0b0908" strokeWidth="1.7">
          <path d="M-5,-48 L-24,-64 L-16,-53 L-21,-48 L-8,-42 Z" fill={skin.trimColor} />
          <ellipse cx="1" cy="-44" rx="11" ry="10.5" fill={skin.armorColor} />
          <path d="M-6,-52 L0,-61 L6,-52 Z" fill={skin.trimColor} />
          <rect x="2" y="-44.5" width="7" height="2.4" fill={skin.eyeColor} stroke="none" />
        </g>
      )}
      {skin.helmStyle === 'plague_beak' && (
        <g stroke="#0b0908" strokeWidth="1.7">
          <ellipse cx="0" cy="-45" rx="12" ry="10" fill={skin.armorColor} />
          <path d="M-15,-51 L15,-51 L0,-57 Z" fill={skin.cloakColor} />
          <path d="M6,-45 L22,-39 L7,-36 Z" fill={skin.trimColor} />
          <circle cx="6" cy="-45.5" r="2.6" fill={skin.eyeColor} stroke="none" />
        </g>
      )}
      {skin.helmStyle === 'void_hood' && (
        <g stroke="#0b0908" strokeWidth="1.7">
          <path d="M-15,-34 Q-16,-58 0,-60 Q14,-56 12,-35 Z" fill={skin.cloakColor} />
          <ellipse cx="3.5" cy="-43" rx="6.5" ry="7.5" fill="#07050a" stroke="none" />
          <circle cx="5.5" cy="-43.5" r="2.6" fill={skin.eyeColor} stroke="none" />
        </g>
      )}
      {skin.helmStyle === 'skull_visage' && (
        <g stroke="#0b0908" strokeWidth="1.7">
          <path d="M-10,-36 L-12,-46 Q-10,-57 1,-57 Q12,-57 11,-45 L9,-36 Z" fill={skin.trimColor} />
          <rect x="-4" y="-39" width="11" height="4" fill="#181512" stroke="none" />
          <circle cx="5.5" cy="-45.5" r="2.7" fill={skin.eyeColor} stroke="none" />
        </g>
      )}
      {skin.helmStyle === 'thorn_wreath' && (
        <g stroke="#0b0908" strokeWidth="1.7">
          <ellipse cx="0" cy="-43.5" rx="11.5" ry="10.5" fill={skin.armorColor} />
          <path d="M-13,-50 Q0,-60 13,-50" fill="none" stroke={skin.trimColor} strokeWidth="2.8" />
          <path d="M-9,-54 L-12,-63 M0,-56 L0,-66 M9,-54 L12,-63" stroke={skin.trimColor} strokeWidth="2.1" />
          <circle cx="5.8" cy="-43" r="2.3" fill={skin.eyeColor} stroke="none" />
        </g>
      )}
      {skin.helmStyle === 'ember_crown' && (
        <g stroke="#0b0908" strokeWidth="1.7">
          <ellipse cx="0" cy="-43.5" rx="11.5" ry="11" fill={skin.armorColor} />
          <path
            d="M-12,-50 L-10,-65 L-4,-56 L0,-74 L5,-56 L11,-66 L12,-50 Z"
            fill={skin.trimColor}
          />
          <circle cx="0" cy="-64" r="3" fill={skin.eyeColor} stroke="none" opacity="0.9" />
          <rect x="2" y="-44" width="7.5" height="2.4" fill={skin.eyeColor} stroke="none" />
        </g>
      )}
      {skin.helmStyle === 'hood_visor' && (
        <g stroke="#0b0908" strokeWidth="1.7">
          <path d="M-14,-34 Q-13,-57 2,-57 Q14,-54 12,-35 Z" fill={skin.cloakColor} />
          <path d="M-4,-49 L10,-46 L9,-38 L-4,-38 Z" fill={skin.armorColor} />
          <rect x="2" y="-44" width="7" height="2.5" fill={skin.eyeColor} stroke="none" />
        </g>
      )}
      {skin.helmStyle === 'oversized_iron_head' && (
        <g stroke="#0a0807" strokeWidth="1.9">
          {/* Reinforced thick neck gorget */}
          <path d="M-12,-32 L13,-32 L15,-25 L-13,-25 Z" fill="#1e1c1f" />
          {/* Oversized forged dark-iron skull-battering greathelm */}
          <path
            d="M-21,-33 L-23,-54 Q-21,-76 2,-77 Q24,-76 26,-53 L23,-34 L12,-29 L-12,-29 Z"
            fill={skin.armorColor}
          />
          {/* Specular steel dome highlight */}
          <path
            d="M-14,-66 Q-2,-74 14,-67"
            fill="none"
            stroke="#8a827d"
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity="0.55"
          />
          {/* Central battered iron ridge crest */}
          <path d="M0,-79 L5,-74 L4,-31 L-2,-31 L-3,-74 Z" fill="#3a3537" strokeWidth="1.4" />
          {/* Forged bronze-gold crown band & rivets */}
          <path
            d="M-23,-57 Q2,-62 26,-57 L25,-50 Q2,-55 -22,-50 Z"
            fill={skin.trimColor}
          />
          <circle cx="-14" cy="-54.5" r="1.5" fill="#1a120a" stroke="none" />
          <circle cx="1" cy="-56.2" r="1.6" fill="#1a120a" stroke="none" />
          <circle cx="16" cy="-54.5" r="1.5" fill="#1a120a" stroke="none" />
          {/* Heavy spiked battering brow plate */}
          <path d="M-10,-57 L-6,-65 L-1,-58 L4,-68 L9,-58 L15,-64 L17,-57 Z" fill={skin.trimColor} strokeWidth="1.3" />
          {/* Deep menacing visor slit */}
          <path d="M-4,-47 L22,-46 L20,-39 L-4,-40 Z" fill="#090708" stroke="#52463d" strokeWidth="1" />
          {/* Glowing amber-crimson eyes */}
          <ellipse cx="7" cy="-43" rx="3.4" ry="1.9" fill={skin.eyeColor} stroke="none" />
          <ellipse cx="16.5" cy="-43" rx="3.2" ry="1.9" fill={skin.eyeColor} stroke="none" />
          <circle cx="16.5" cy="-43" r="4.8" fill={skin.eyeColor} stroke="none" opacity="0.22" />
          {/* Battle dent & rivet cheek studs */}
          <path d="M-15,-43 L-8,-46" stroke="#6c625b" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="-15" cy="-37" r="1.4" fill={skin.trimColor} stroke="none" />
          <circle cx="-7" cy="-35.5" r="1.4" fill={skin.trimColor} stroke="none" />
        </g>
      )}
      {skin.helmStyle === 'athlete_miasma' && (
        <g stroke="#0a0807" strokeWidth="1.5">
          <circle cx="0" cy="-45" r="17" fill="none" stroke="#a3e635" strokeWidth="2.4" opacity="0.55" />
          <ellipse cx="1.5" cy="-45.5" rx="9.5" ry="10.2" fill="#d6a47e" />
          <circle cx="-3.5" cy="-53" r="5" fill="#231c18" />
          <circle cx="1.5" cy="-56" r="5.6" fill="#231c18" />
          <circle cx="7" cy="-53.5" r="4.9" fill="#231c18" />
          <circle cx="-7" cy="-49" r="3.9" fill="#231c18" />
          <rect x="0.5" y="-48.5" width="4.4" height="1.5" fill="#1d1612" stroke="none" />
          <rect x="6" y="-48.5" width="4" height="1.5" fill="#1d1612" stroke="none" />
          <circle cx="2.8" cy="-45.2" r="1.2" fill="#18120e" stroke="none" />
          <circle cx="8" cy="-45.4" r="1.2" fill="#18120e" stroke="none" />
          <path d="M2.5,-40.5 Q5.6,-38.8 8.2,-41" fill="none" stroke="#5c3826" strokeWidth="1.3" />
        </g>
      )}
      {skin.helmStyle === 'brawler_cap' && (
        <g stroke="#0a0807" strokeWidth="1.5">
          <circle cx="0" cy="-45" r="17" fill="none" stroke="#f59e0b" strokeWidth="2.2" opacity="0.5" />
          <ellipse cx="1.5" cy="-45.5" rx="9.2" ry="9.8" fill="#d5a07a" />
          <path d="M-9,-49.5 A9.8,9.8 0 0,1 10,-51.5 Z" fill="#2b2d33" />
          <path d="M-7.8,-50.6 L-17,-47.2 Q-16,-44.6 -7.2,-47.6 Z" fill="#1d1f24" />
          <rect x="-1.5" y="-52.2" width="10.6" height="2.5" fill="#18191e" stroke="none" />
          <rect x="2.2" y="-52.4" width="3" height="2.8" fill="none" stroke="#8b929e" strokeWidth="1" />
          <rect x="0.2" y="-48.2" width="4.4" height="1.5" fill="#18120e" stroke="none" />
          <rect x="6" y="-48.4" width="4" height="1.5" fill="#18120e" stroke="none" />
          <circle cx="2.6" cy="-45.3" r="1.2" fill="#17110d" stroke="none" />
          <circle cx="7.9" cy="-45.4" r="1.2" fill="#17110d" stroke="none" />
          <line x1="2.8" y1="-40.3" x2="7.4" y2="-40.5" stroke="#5c3826" strokeWidth="1.2" />
        </g>
      )}
    </svg>
  );
}

export function SwordSkinPreview({
  sword,
  size = 64,
  starterSwordStage = 1,
}: {
  sword: SwordSkinDef;
  size?: number;
  starterSwordStage?: StarterEvolutionStage;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="-36 -36 72 72"
      className="shrink-0 overflow-visible"
      aria-hidden="true"
    >
      {/* Subtle slash arc behind blade */}
      <path
        d="M-22,18 A28,28 0 0,1 22,-18"
        fill="none"
        stroke={sword.arcColor}
        strokeWidth={sword.bladeStyle === 'cracked_greatsword' && starterSwordStage >= 3 ? '7' : '5'}
        strokeLinecap="round"
        opacity={sword.bladeStyle === 'cracked_greatsword' && starterSwordStage >= 2 ? '0.52' : '0.32'}
      />
      <path
        d="M-20,16 A28,28 0 0,1 20,-16"
        fill="none"
        stroke={sword.coreColor}
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.55"
      />

      <g transform="rotate(-42)" stroke="#0d0b09" strokeWidth="1.5" strokeLinejoin="round">
        {/* Hilt & Crossguard */}
        <rect x="-26" y="-2.5" width="12" height="5" fill={sword.hiltColor} />
        <rect
          x="-15"
          y="-7.5"
          width="4"
          height="15"
          fill={sword.bladeStyle === 'cracked_greatsword' && starterSwordStage >= 3 ? '#7dd3fc' : sword.hiltColor}
        />

        {/* Distinct Blade Shape */}
        {sword.bladeStyle === 'cracked_greatsword' && (
          <>
            <path
              d="M-11,-5.8 L22,-4.6 L32,0 L22,4.6 L-11,5.8 Z"
              fill={
                starterSwordStage >= 3
                  ? '#93c5fd'
                  : starterSwordStage === 2
                    ? '#8ca0b8'
                    : sword.bladeColor
              }
            />
            <path
              d="M-6,-1.2 L1,1.8 L8,-2.4 L15,2.1 L23,-1.2 L29,0"
              fill="none"
              stroke={starterSwordStage >= 3 ? '#e0f2fe' : sword.sparkColor}
              strokeWidth={starterSwordStage >= 3 ? '2.1' : starterSwordStage === 2 ? '1.8' : '1.5'}
              strokeLinecap="round"
            />
            {starterSwordStage >= 2 && (
              <path
                d="M1,1.8 L4,4.3 M8,-2.3 L12,-4.2 M16,2.1 L20,4.2"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="1.15"
                strokeLinecap="round"
              />
            )}
            {starterSwordStage >= 2 && (
              <circle
                cx="-12"
                cy="0"
                r={starterSwordStage >= 3 ? 2.4 : 1.7}
                fill="#bae6fd"
                stroke="none"
              />
            )}
          </>
        )}
        {sword.bladeStyle === 'nail' && (
          <path d="M-11,-3.5 L20,-2 L30,0 L20,2.5 L-11,3.5 Z" fill={sword.bladeColor} />
        )}
        {sword.bladeStyle === 'cleaver' && (
          <path d="M-11,-4 L20,-5.5 L28,0 L20,7.5 L-11,4.5 Z" fill={sword.bladeColor} />
        )}
        {sword.bladeStyle === 'curved' && (
          <path d="M-11,-3 Q10,-6 30,-11 Q24,4 -11,3.5 Z" fill={sword.bladeColor} />
        )}
        {sword.bladeStyle === 'rapier' && (
          <path d="M-11,-2 L33,0 L-11,2 Z" fill={sword.bladeColor} />
        )}
        {sword.bladeStyle === 'greatsword' && (
          <path d="M-11,-5.5 L22,-4.5 L31,0 L22,4.5 L-11,5.5 Z" fill={sword.bladeColor} />
        )}
        {sword.bladeStyle === 'serrated' && (
          <path
            d="M-11,-4 L-2,-6 L4,-3.5 L10,-6.5 L16,-3.5 L23,-6 L31,0 L22,4.5 L-11,4 Z"
            fill={sword.bladeColor}
          />
        )}
        {sword.bladeStyle === 'halberd' && (
          <>
            <rect x="-11" y="-2" width="38" height="4" fill={sword.hiltColor} />
            <path d="M10,-2 L18,-13 L26,-2 L32,0 L22,4 L10,2 Z" fill={sword.bladeColor} />
          </>
        )}
        {sword.bladeStyle === 'scythe' && (
          <>
            <rect x="-11" y="-2" width="32" height="4" fill={sword.hiltColor} />
            <path d="M18,-2 Q30,2 18,22 Q18,7 12,-2 Z" fill={sword.bladeColor} />
          </>
        )}
        {sword.bladeStyle === 'flamberge' && (
          <path
            d="M-11,-4.5 Q-4,-7 3,-3.5 Q10,-7 17,-3.5 Q24,-6 32,0 Q24,6 17,3.5 Q10,7 3,3.5 Q-4,7 -11,4.5 Z"
            fill={sword.bladeColor}
          />
        )}

        {/* Inner specular sheen */}
        <line
          x1="-8"
          y1="0"
          x2="21"
          y2="0"
          stroke={sword.coreColor}
          strokeWidth="1.2"
          opacity="0.7"
        />
      </g>
    </svg>
  );
}
