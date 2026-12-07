import {
  Bell,
  Car,
  Clock,
  Hash,
  House,
  KeyRound,
  Link as LinkIcon,
  MapPin,
  Phone,
  Ticket,
  User,
  Wifi,
  type LucideIcon,
} from "lucide-react";

import { toKeyInfoIcon, type KeyInfoIcon as IconName } from "@/lib/plans/key-info";

const ICONS: Record<IconName, LucideIcon> = {
  pin: MapPin,
  hash: Hash,
  key: KeyRound,
  phone: Phone,
  wifi: Wifi,
  car: Car,
  home: House,
  clock: Clock,
  user: User,
  ticket: Ticket,
  link: LinkIcon,
  bell: Bell,
};

export function KeyInfoIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[toKeyInfoIcon(name)];
  return <Icon className={className} aria-hidden />;
}
