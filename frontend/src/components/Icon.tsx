import {
  Alert02Icon, ArrowRight01Icon, ArrowUpLeft01Icon, Copy01Icon, FilterHorizontalIcon, InformationCircleIcon,
  Link02Icon, Moon02Icon, Settings01Icon, Sun03Icon, ComputerIcon, StarIcon, TextIcon, Tick02Icon, Cancel01Icon, ArrowDown01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

const ICONS = {
  alert: Alert02Icon, info: InformationCircleIcon, right: ArrowRight01Icon, down: ArrowDown01Icon, use: ArrowUpLeft01Icon,
  copy: Copy01Icon, link: Link02Icon, text: TextIcon, check: Tick02Icon, cross: Cancel01Icon, star: StarIcon,
  options: FilterHorizontalIcon, setup: Settings01Icon, light: Sun03Icon, dark: Moon02Icon, system: ComputerIcon,
};
export type IconName = keyof typeof ICONS;

/** Decorative. The accessible name belongs on the control around it. */
export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return <HugeiconsIcon icon={ICONS[name]} size={size} strokeWidth={1.7} color="currentColor" aria-hidden="true" />;
}
