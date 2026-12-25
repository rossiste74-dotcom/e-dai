import { cn } from '../../utils/cn';

interface EdaiLogoProps {
  className?: string;
}

/**
 * Logo minimal "Speed e" (Proposta E):
 * 3 barre geometriche a taglio diagonale netto + stelo arrotondato
 * in bianco puro su gradiente verde smeraldo (#10B981 -> #047857).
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
      <defs>
        <linearGradient id="edaiSpeedEGrad" x1="0" y1="0" x2="108" y2="108" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
      </defs>
      <rect width="108" height="108" rx="26" fill="url(#edaiSpeedEGrad)" />
      <path d="M 30 31 L 78 31 L 71 44 L 30 44 Z" fill="#FFFFFF" />
      <path d="M 24 49 L 84 49 L 77 61 L 24 61 Z" fill="#FFFFFF" />
      <path d="M 30 66 L 78 66 L 71 79 L 30 79 Z" fill="#FFFFFF" />
      <rect x="24" y="31" width="13" height="48" rx="6.5" fill="#FFFFFF" />
    </svg>
  );
}
