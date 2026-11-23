import Svg, { Path } from "react-native-svg";

/** A circle with an exclamation mark, for errors and alerts (never colour alone). */
export default function AlertCircleIcon({
  size = 20,
  color = "#A52F22",
  strokeWidth = 2.2,
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 21C16.9706 21 21 16.9706 21 12C21 7.02944 16.9706 3 12 3C7.02944 3 3 7.02944 3 12C3 16.9706 7.02944 21 12 21Z"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path d="M12 7.5V12.5" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
      <Path d="M12 16.25V16.3" stroke={color} strokeWidth={strokeWidth + 0.6} strokeLinecap="round" />
    </Svg>
  );
}
