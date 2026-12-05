import React, { useId } from "react";
import { Patron } from "../types";

export type PatronMood = "ordering" | "delighted" | "pleased" | "unsure" | "unhappy";

interface PatronVisualProps {
  patron: Patron;
  mood?: PatronMood;
  className?: string;
}

function adjustHex(hex: string, amount: number): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  const r = Math.min(255, Math.max(0, (num >> 16) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + amount));
  const b = Math.min(255, Math.max(0, (num & 0xff) + amount));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

export const PatronVisual: React.FC<PatronVisualProps> = ({
  patron,
  mood = "ordering",
  className = "w-full h-full",
}) => {
  const uid = useId().replace(/:/g, "");
  const { skin, hair, shirt, hairStyle, beard, glasses, hat, smile } = patron;

  const skinHighlight = adjustHex(skin, 20);
  const skinShadow = adjustHex(skin, -36);
  const hairHighlight = adjustHex(hair, 30);
  const hairShadow = adjustHex(hair, -28);
  const coatDark = adjustHex(shirt, -26);
  const coatLight = adjustHex(shirt, 18);

  // Subtle deterministic style traits from patron name
  const seed = patron.name.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const hasBowtie = !beard && seed % 3 === 0;
  const hasScarf = hairStyle === 2 && seed % 2 === 0;

  // Dynamic facial expression geometry
  const renderEyebrows = () => {
    if (mood === "delighted") {
      return (
        <g stroke={hairShadow} strokeWidth="2.2" strokeLinecap="round" fill="none">
          <path d="M51 64 Q58 59 64 62" />
          <path d="M76 62 Q82 59 89 64" />
        </g>
      );
    }
    if (mood === "unhappy") {
      return (
        <g stroke={hairShadow} strokeWidth="2.4" strokeLinecap="round" fill="none">
          <path d="M51 63 L64 67" />
          <path d="M89 63 L76 67" />
        </g>
      );
    }
    if (mood === "unsure") {
      return (
        <g stroke={hairShadow} strokeWidth="2.2" strokeLinecap="round" fill="none">
          <path d="M51 66 Q58 64 64 65" />
          <path d="M76 64 Q82 59 89 63" />
        </g>
      );
    }
    return (
      <g stroke={hairShadow} strokeWidth="2.2" strokeLinecap="round" fill="none">
        <path d="M51 65 Q58 61.5 64 64" />
        <path d="M76 64 Q82 61.5 89 65" />
      </g>
    );
  };

  const renderMouth = () => {
    if (mood === "delighted") {
      return (
        <g>
          <path
            d="M59 91 Q70 101 81 91 Z"
            fill="#6b251c"
            stroke="#541c14"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path d="M62 91.5 Q70 94.5 78 91.5" fill="none" stroke="#f7eedb" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );
    }
    if (mood === "pleased") {
      return (
        <path
          d="M60 91 Q70 98 81 90"
          fill="none"
          stroke="#6b2c20"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      );
    }
    if (mood === "unsure") {
      return (
        <path
          d="M62 93 Q67 91 72 93 Q76 94.5 80 92"
          fill="none"
          stroke="#6b2c20"
          strokeWidth="2"
          strokeLinecap="round"
        />
      );
    }
    if (mood === "unhappy") {
      return (
        <path
          d="M61 95 Q70 88 79 95"
          fill="none"
          stroke="#6b2c20"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      );
    }
    // Ordering default
    return (
      <path
        d={smile ? "M60 91 Q70 97.5 80 91" : "M62 92.5 Q70 94 78 92"}
        fill="none"
        stroke="#6b2c20"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    );
  };

  return (
    <svg
      viewBox="0 0 140 175"
      className={className}
      role="img"
      aria-label={`Portrait of ${patron.name}`}
    >
      <defs>
        {/* Warm candlelight facial shading */}
        <radialGradient id={`skin-${uid}`} cx="36%" cy="32%" r="72%">
          <stop offset="0%" stopColor={skinHighlight} />
          <stop offset="58%" stopColor={skin} />
          <stop offset="100%" stopColor={skinShadow} />
        </radialGradient>

        {/* Hair richness gradient */}
        <linearGradient id={`hair-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={hairHighlight} />
          <stop offset="45%" stopColor={hair} />
          <stop offset="100%" stopColor={hairShadow} />
        </linearGradient>

        {/* Tailored coat shading */}
        <linearGradient id={`coat-${uid}`} x1="0" y1="0" x2="1" y2="0.8">
          <stop offset="0%" stopColor={coatLight} />
          <stop offset="45%" stopColor={shirt} />
          <stop offset="100%" stopColor={coatDark} />
        </linearGradient>

        {/* Warm candlelight rim glow on left edge */}
        <linearGradient id={`rim-${uid}`} x1="0" y1="0.2" x2="0.6" y2="0.8">
          <stop offset="0%" stopColor="#ffc878" stopOpacity="0.48" />
          <stop offset="100%" stopColor="#ffc878" stopOpacity="0" />
        </linearGradient>

        {/* Subtle warm ambient aura behind portrait */}
        <radialGradient id={`aura-${uid}`} cx="50%" cy="46%" r="50%">
          <stop offset="0%" stopColor="#e7a94e" stopOpacity="0.24" />
          <stop offset="65%" stopColor="#8a4d1a" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>

        {/* Soft drop shadow */}
        <filter id={`shadow-${uid}`} x="-15%" y="-10%" width="130%" height="130%">
          <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#090402" floodOpacity="0.55" />
        </filter>
      </defs>

      {/* Warm atmospheric candlelight halo */}
      <ellipse cx="70" cy="80" rx="58" ry="62" fill={`url(#aura-${uid})`} />

      <g filter={`url(#shadow-${uid})`}>
        {/* Back Hair Layer (for long hair style 2) */}
        {hairStyle === 2 && (
          <path
            d="M36 58 Q24 94 28 142 Q42 150 52 140 L52 76 Z M104 58 Q116 94 112 142 Q98 150 88 140 L88 76 Z"
            fill={hairShadow}
          />
        )}

        {/* Shoulders & Tailored Speakeasy Coat */}
        <path
          d="M12 175 Q14 134 45 122 L70 116 L95 122 Q126 134 128 175 Z"
          fill={`url(#coat-${uid})`}
          stroke="rgba(10,5,2,0.55)"
          strokeWidth="1.4"
        />

        {/* Coat Shoulder Rim Light */}
        <path
          d="M14 174 Q16 136 45 123 L52 121"
          fill="none"
          stroke="#ffca7a"
          strokeOpacity="0.32"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Crisp Cream Dress Shirt V-Neck */}
        <path d="M52 120 L70 154 L88 120 Z" fill="#f3ead8" />
        <path d="M52 120 L70 154 L88 120" fill="none" stroke="rgba(30,18,10,0.2)" strokeWidth="1" />

        {/* Tailored Jacket Notched Lapels */}
        <path
          d="M52 120 L40 132 L49 138 L44 148 L70 162 L62 138 Z"
          fill={coatDark}
          stroke="rgba(255,220,165,0.12)"
          strokeWidth="0.9"
        />
        <path
          d="M88 120 L100 132 L91 138 L96 148 L70 162 L78 138 Z"
          fill={coatDark}
          stroke="rgba(255,220,165,0.12)"
          strokeWidth="0.9"
        />

        {/* Brass Pocket Square */}
        <path d="M94 152 L106 150 L103 144 L97 146 Z" fill="#e7c878" opacity="0.88" />
        <line x1="92" y1="152" x2="108" y2="150" stroke={coatDark} strokeWidth="1.4" />

        {/* Necktie, Bowtie, or Silk Scarf */}
        {hasScarf ? (
          <path
            d="M54 120 Q70 133 86 120 Q84 134 70 137 Q56 134 54 120 Z"
            fill="#9b2c2c"
            stroke="#c9a24b"
            strokeWidth="0.7"
          />
        ) : hasBowtie ? (
          <g>
            <path d="M62 124 L70 128 L62 132 Z" fill="#7c1d1d" />
            <path d="M78 124 L70 128 L78 132 Z" fill="#7c1d1d" />
            <circle cx="70" cy="128" r="2.6" fill="#991b1b" />
          </g>
        ) : (
          <g>
            <path d="M66 125 L74 125 L72 133 L68 133 Z" fill="#5c2818" />
            <path d="M68 133 L72 133 L74 152 L70 156 L66 152 Z" fill="#7c3620" />
          </g>
        )}

        {/* Neck & Chin Cast Shadow */}
        <path d="M58 98 L58 122 Q70 130 82 122 L82 98 Z" fill={`url(#skin-${uid})`} />
        <path d="M58 102 Q70 114 82 102 L82 109 Q70 119 58 109 Z" fill="#2a1408" opacity="0.28" />

        {/* Shirt Collar Tips */}
        <path d="M55 117 L66 128 L57 127 Z" fill="#f7eedb" stroke="rgba(40,22,10,0.18)" strokeWidth="0.7" />
        <path d="M85 117 L74 128 L83 127 Z" fill="#f7eedb" stroke="rgba(40,22,10,0.18)" strokeWidth="0.7" />

        {/* Ears */}
        <ellipse cx="42" cy="76" rx="5.2" ry="8.5" fill={skin} stroke={skinShadow} strokeWidth="0.9" />
        <path d="M41 72 Q39 76 42 80" fill="none" stroke={skinShadow} strokeWidth="1" strokeLinecap="round" />
        <ellipse cx="98" cy="76" rx="5.2" ry="8.5" fill={skinShadow} stroke={skinShadow} strokeWidth="0.9" />
        <path d="M99 72 Q101 76 98 80" fill="none" stroke="rgba(30,14,6,0.35)" strokeWidth="1" strokeLinecap="round" />

        {/* Sculpted Head Silhouette */}
        <path
          d="M43 66 C43 44 54 34 70 34 C86 34 97 44 97 66 C97 86 88 106 70 108 C52 106 43 86 43 66 Z"
          fill={`url(#skin-${uid})`}
          stroke="rgba(35,16,8,0.32)"
          strokeWidth="1.1"
        />

        {/* Warm Candlelight Facial Rim */}
        <path
          d="M44 66 C44 45 54 36 69 35 C56 41 49 54 49 69 C49 85 55 99 66 106 C51 103 44 85 44 66 Z"
          fill={`url(#rim-${uid})`}
        />

        {/* Soft Cheek Warmth */}
        <ellipse cx="53" cy="83" rx="6.2" ry="3.8" fill="#c95b3c" opacity="0.16" />
        <ellipse cx="87" cy="83" rx="6.2" ry="3.8" fill="#c95b3c" opacity="0.14" />

        {/* Sculpted Nose */}
        <path
          d="M70 67 L68.5 81 Q70 83.5 73 81.5"
          fill="none"
          stroke={skinShadow}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <line x1="69" y1="69" x2="68.5" y2="78" stroke={skinHighlight} strokeWidth="1.1" opacity="0.65" strokeLinecap="round" />

        {/* Full Sculpted Beard & Mustache */}
        {beard && (
          <g>
            <path
              d="M44 77 C44 96 54 111 70 113 C86 111 96 96 96 77 C92 86 86 92 78 93 C74 87 66 87 62 93 C54 92 48 86 44 77 Z"
              fill={`url(#hair-${uid})`}
              opacity="0.96"
            />
            {/* Sculpted Mustache */}
            <path
              d="M57 88 Q64 83 70 86.5 Q76 83 83 88 Q76 90 70 88.8 Q64 90 57 88 Z"
              fill={hairShadow}
            />
          </g>
        )}

        {/* Eyes (sclera, iris, pupil, candle catchlight, upper lid) */}
        <g>
          {/* Left eye */}
          <ellipse cx="58" cy="72.5" rx="4.7" ry="3.4" fill="#fbf7ef" />
          <circle cx="58.4" cy="72.5" r="2.5" fill="#2c1b12" />
          <circle cx="58.4" cy="72.5" r="1.2" fill="#0d0704" />
          <circle cx="57.2" cy="71.3" r="0.9" fill="#ffe6b8" />
          <path d="M52.8 71.2 Q58 67.6 63.2 71.2" fill="none" stroke="#22130b" strokeWidth="1.5" strokeLinecap="round" />

          {/* Right eye */}
          <ellipse cx="82" cy="72.5" rx="4.7" ry="3.4" fill="#fbf7ef" />
          <circle cx="81.6" cy="72.5" r="2.5" fill="#2c1b12" />
          <circle cx="81.6" cy="72.5" r="1.2" fill="#0d0704" />
          <circle cx="80.4" cy="71.3" r="0.9" fill="#ffe6b8" />
          <path d="M76.8 71.2 Q82 67.6 87.2 71.2" fill="none" stroke="#22130b" strokeWidth="1.5" strokeLinecap="round" />
        </g>

        {/* Expressive Eyebrows */}
        {renderEyebrows()}

        {/* Expressive Mouth */}
        {renderMouth()}

        {/* Hair Styles (Foreground Layers) */}
        {hairStyle === 0 && (
          <g>
            {/* Classic Swept Salon Waves */}
            <path
              d="M41 68 C37 44 50 26 70 26 C90 26 103 44 99 68 C97 56 90 48 82 44 C73 41 62 42 52 49 C45 54 43 61 41 68 Z"
              fill={`url(#hair-${uid})`}
            />
            <path
              d="M52 38 Q67 31 84 37"
              fill="none"
              stroke={hairHighlight}
              strokeWidth="1.6"
              strokeLinecap="round"
              opacity="0.55"
            />
          </g>
        )}

        {hairStyle === 1 && (
          <g>
            {/* Dapper Side-Parted Pompadour */}
            <path
              d="M42 64 C39 40 50 23 72 24 C91 25 101 41 98 64 C96 52 90 46 82 44 C69 40 58 46 49 48 C45 50 43 57 42 64 Z"
              fill={`url(#hair-${uid})`}
            />
            <path
              d="M53 42 Q66 30 86 35"
              fill="none"
              stroke={hairHighlight}
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.45"
            />
          </g>
        )}

        {hairStyle === 2 && (
          <g>
            {/* Lush 1920s Shoulder-Length Waves */}
            <path
              d="M37 78 C33 45 48 24 70 24 C92 24 107 45 103 78 C99 62 93 48 82 43 C72 48 56 46 47 56 C41 62 39 70 37 78 Z"
              fill={`url(#hair-${uid})`}
            />
            <path
              d="M49 39 Q65 29 88 38"
              fill="none"
              stroke={hairHighlight}
              strokeWidth="1.8"
              strokeLinecap="round"
              opacity="0.5"
            />
          </g>
        )}

        {hairStyle === 3 && (
          <g>
            {/* Sculpted Vintage Updo / Chignon */}
            <circle cx="70" cy="21" r="13" fill={`url(#hair-${uid})`} stroke={hairShadow} strokeWidth="0.9" />
            <path d="M62 17 Q70 12 78 17" fill="none" stroke={hairHighlight} strokeWidth="1.4" opacity="0.5" />
            <path
              d="M42 66 C40 42 52 28 70 28 C88 28 100 42 98 66 C95 54 88 45 77 42 C67 40 54 45 46 55 C44 58 43 62 42 66 Z"
              fill={`url(#hair-${uid})`}
            />
            {/* Brass Hairpin */}
            <line x1="78" y1="16" x2="88" y2="10" stroke="#e7c878" strokeWidth="1.4" strokeLinecap="round" />
            <circle cx="88.5" cy="9.5" r="2" fill="#e7c878" />
          </g>
        )}

        {/* Tortoiseshell & Brass Spectacles */}
        {glasses && (
          <g>
            {/* Lens subtle reflection */}
            <circle cx="57.5" cy="72.5" r="9.2" fill="rgba(220, 238, 245, 0.14)" stroke="#c9a24b" strokeWidth="1.7" />
            <circle cx="82.5" cy="72.5" r="9.2" fill="rgba(220, 238, 245, 0.14)" stroke="#c9a24b" strokeWidth="1.7" />
            <path d="M66.7 71.5 Q70 69 73.3 71.5" fill="none" stroke="#c9a24b" strokeWidth="1.7" />
            <line x1="43" y1="71" x2="48.3" y2="72" stroke="#c9a24b" strokeWidth="1.4" />
            <line x1="91.7" y1="72" x2="97" y2="71" stroke="#c9a24b" strokeWidth="1.4" />
            {/* Glint strokes */}
            <line x1="53" y1="68" x2="56" y2="66" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1.2" strokeLinecap="round" />
            <line x1="78" y1="68" x2="81" y2="66" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1.2" strokeLinecap="round" />
          </g>
        )}

        {/* Vintage Felt Fedora Hat */}
        {hat && (
          <g>
            {/* Subtle brim shadow across forehead */}
            <ellipse cx="70" cy="45" rx="28" ry="4" fill="#120a06" opacity="0.35" />
            {/* Crown */}
            <path
              d="M42 40 L48 16 Q59 11 70 15 Q81 11 92 16 L98 40 Z"
              fill="#27201b"
              stroke="#140f0c"
              strokeWidth="1.1"
            />
            {/* Crown highlight */}
            <path d="M51 18 Q58 14 66 17" fill="none" stroke="#524338" strokeWidth="1.6" strokeLinecap="round" opacity="0.6" />
            {/* Grosgrain Brass Ribbon Band */}
            <path d="M43 35 Q70 39 97 35 L98 40 Q70 44 42 40 Z" fill="#8b261d" />
            <path d="M43 36 Q70 40 97 36" fill="none" stroke="#c9a24b" strokeWidth="0.7" opacity="0.8" />
            {/* Sweeping Fedora Brim */}
            <path
              d="M25 42 Q70 49 115 42 Q112 37 97 37 Q70 43 43 37 Q28 37 25 42 Z"
              fill="#1b1512"
              stroke="#3a2e25"
              strokeWidth="0.9"
            />
          </g>
        )}
      </g>
    </svg>
  );
};

export default PatronVisual;
