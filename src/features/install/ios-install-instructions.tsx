import { Share } from "lucide-react";

/**
 * Le geste d'installation sur iPhone et iPad, qui n'ont pas d'API pour proposer un bouton. Repris par l'écran
 * d'activation des notifications (#44) : sur iPhone, les notifications demandent l'appli installée.
 */
export default function IosInstallInstructions({ className = "" }: { className?: string }) {
  return (
    <p className={`text-[13px] text-sub ${className}`}>
      Touchez Partager
      <Share aria-hidden className="ml-1 inline size-3.5 align-[-2px] text-ink" />, puis « Sur l'écran d'accueil ».
    </p>
  );
}
