import { Colors } from "@/constants/theme";
// Avatar colors for backup contacts, cycled by position so each person keeps the same color on every screen
const AVATAR_COLORS = [
  { background: Colors.mint, text: Colors.mintInk }, // mint
  { background: Colors.amberPale, text: Colors.amberInk }, // amber
  { background: Colors.lilac, text: Colors.indigo }, // lilac
];

export function avatarColors(index: number) {
  return AVATAR_COLORS[index % AVATAR_COLORS.length];
}
