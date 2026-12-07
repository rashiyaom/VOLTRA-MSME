import { Plug } from "lucide-react";
import "@/appliance-visual.css";

/** Decorative product artwork; device identity always comes from its visible label. */
export function ApplianceVisual({
  name,
  category = "",
  className = "",
}: {
  name: string;
  category?: string;
  className?: string;
}) {
  const value = `${category} ${name}`.toLowerCase();
  const kind = /fridge|refriger/.test(value)
    ? "refrigerator"
    : /air_conditioner|air conditioner|\bac\b|heat pump|hvac/.test(value)
      ? "ac"
      : /light|lamp|\bled\b/.test(value)
        ? "lighting"
        : null;
  return (
    <span
      aria-hidden="true"
      className={`appliance-visual ${kind ? `appliance-visual-${kind}` : "appliance-visual-generic"} ${className}`}
    >
      {!kind && <Plug size={24} />}
    </span>
  );
}
