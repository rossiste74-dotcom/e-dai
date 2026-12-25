import { cn } from '../../utils/cn';

interface EdaiLogoProps {
  className?: string;
}

/**
 * Logo minimal geometrico e-Dai:
 * - Arco circolare aperto (batteria biologica + "e" dinamica)
 * - Impulso/scintilla centrale (energia vitale + spinta "Dai!")
 * - Gradiente Emerald -> Teal -> Sky su squircle moderno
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
        <linearGradient id="edaiBrandGrad" x1="8" y1="6" x2="100" y2="102" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="52%" stopColor="#0D9488" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
      </defs>
      <rect width="108" height="108" rx="26" fill="url(#edaiBrandGrad)" />
      {/* Arco batteria biologica / "e" aperta */}
      <path
        d="M 79.5 41.5 A 28 28 0 1 0 74.2 73.4"
        stroke="#FFFFFF"
        strokeWidth="9.5"
        strokeLinecap="round"
      />
      {/* Impulso vitale / scintilla centrale */}
      <path
        d="M 38 56 L 49.5 56 L 56.5 41 L 62.5 64 L 68.5 51.5 L 81 51.5"
        stroke="#FFFFFF"
        strokeWidth="8.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Punto energia (spark) */}
      <circle cx="81.5" cy="30.5" r="5" fill="#FFFFFF" />
    </svg>
  );
}
