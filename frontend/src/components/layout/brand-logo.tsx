import Image from "next/image";
import { UtensilsCrossed } from "lucide-react";

export default function BrandLogo({ logo, name, size }: { logo?: string; name: string; size: number }) {
  return logo ? <Image src={logo} alt={`${name} logo`} width={size} height={size} unoptimized className="h-full w-full rounded-lg object-contain" />
    : <UtensilsCrossed size={size} strokeWidth={2.6} aria-hidden="true" />;
}
