import { cn } from '../../utils/cn';

interface EdaiLogoProps {
  className?: string;
}

/**
 * Logo "F1 · Aero Italic":
 * Wordmark "eDai" inclinato -12° con 'e' smeraldo (#10B981),
 * 'Dai' bianco (#FFFFFF) e barra speed su sfondo obsidian (#09090B).
 */
export function EdaiLogo({ className }: EdaiLogoProps) {
  return (
    <svg
      viewBox="0 0 108 108"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('shrink-0', className)}
      aria-hidden="true"
    >
      <rect width="108" height="108" rx="26" fill="#09090B" />
      <rect x="2" y="2" width="104" height="104" rx="24" stroke="#27272A" strokeWidth="2" />
      <g transform="skewX(-12) translate(11,0)">
        <text
          x="54"
          y="61"
          textAnchor="middle"
          fontFamily="'Arial Black','Helvetica Neue',Impact,sans-serif"
          fontWeight="900"
          fontSize="31"
          letterSpacing="-1"
        >
          <tspan fill="#10B981">e</tspan>
          <tspan fill="#FFFFFF">Dai</tspan>
        </text>
      </g>
      <path d="M 22 71 L 88 71 L 82 78 L 19 78 Z" fill="#10B981" />
    </svg>
  );
}
