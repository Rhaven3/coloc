import logoUrl from "../../../assets/logo/logo.svg?url";
import logoDarkUrl from "../../../assets/logo/logo-dark.svg?url";

interface LogoProps {
  /** `dark` : variante pour fond sombre (fond blanc, lettres encre), en attendant le mode sombre du site. */
  variant?: "default" | "dark";
  className?: string;
}

// Décoratif : le nom « Coloc » est toujours écrit à côté.
export default function Logo({ variant = "default", className }: LogoProps) {
  return (
    <img
      src={variant === "dark" ? logoDarkUrl : logoUrl}
      alt=""
      width={40}
      height={40}
      className={`size-10 rounded-xl ${className ?? ""}`.trim()}
    />
  );
}
