import { ReactNode, useState } from "react";
import { Animated, Easing, LayoutChangeEvent, StyleSheet, View } from "react-native";
import Svg, { Circle, G } from "react-native-svg";

import { DOT_COLORS as c, DotShape } from "@/components/dot";
import { EASE_POP, useEntrance, useLoop } from "@/hooks/use-entrance";

import { Colors } from "@/constants/theme";
/**
 * The picture in the middle of the Welcome screen:
 * a peach "sunrise" circle, two faint rings, Dot waving inside the logo ring,
 * and three small coloured dots.
 *
 * It's drawn in the design's own 300 × 290 space and scaled as one piece,
 * so it looks identical on every phone.
 *
 * Canvas animation, once on open:
 *   0ms     the sunrise rises 40 units and fades in
 *   200ms   Dot (in its ring, drawn by dot.tsx) pops in with a little overshoot
 *   900ms   the three confetti dots pop in
 * and then, on repeat:
 *   Dot bobs gently (every 3.6s), a ring pulses out (every 3.2s),
 *   and the confetti gently floats up and down.
 * With Reduce motion on, everything appears in place and nothing loops.
 *
 * How it's built: every moving piece is a full-size layer (a View holding an Svg
 * with the same viewBox), stacked on top of each other, so the native driver can
 * move each one on its own. `around()` makes a layer scale or rotate around a
 * chosen point of the drawing (like CSS transform-origin), instead of its middle.
 */

const VB_W = 300;
const VB_H = 290;


/** One stacked, animatable layer of the picture. */
function Layer({ style, children }: { style?: object; children: ReactNode }) {
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>
      {children}
    </Animated.View>
  );
}

/** An Svg that fills its layer and uses the picture's 300 × 290 space. */
function Drawing({ children }: { children: ReactNode }) {
  return (
    <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} viewBox={`0 0 ${VB_W} ${VB_H}`}>
      {children}
    </Svg>
  );
}

export function WelcomeHero() {
  // How big the drawing really is on this phone, so design units can become pixels
  const [box, setBox] = useState({ w: VB_W, h: VB_H });
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setBox({ w: width, h: height });
  };
  const scale = Math.min(box.w / VB_W, box.h / VB_H); // the Svg keeps its proportions

  /** Apply transforms around point (x, y) of the drawing instead of the layer's centre. */
  const around = (x: number, y: number, transforms: object[]) => {
    const dx = (x - VB_W / 2) * scale;
    const dy = (y - VB_H / 2) * scale;
    return [{ translateX: dx }, { translateY: dy }, ...transforms, { translateX: -dx }, { translateY: -dy }];
  };

  // ---- one-time entrances ----
  const sunrise = useEntrance({ duration: 900 });
  const ring = useEntrance({ delay: 200, duration: 600, easing: EASE_POP });
  const conf1 = useEntrance({ delay: 900, duration: 500, easing: EASE_POP });
  const conf2 = useEntrance({ delay: 1000, duration: 500, easing: EASE_POP });
  const conf3 = useEntrance({ delay: 1100, duration: 500, easing: EASE_POP });

  // ---- loops ----
  const pulse = useLoop({ delay: 1200, duration: 3200, easing: Easing.out(Easing.ease) });
  const bob = useLoop({ delay: 1300, duration: 3600 });
  const float1 = useLoop({ delay: 1000, duration: 4000 });
  const float2 = useLoop({ delay: 1400, duration: 5000 });
  const float3 = useLoop({ delay: 1200, duration: 4500 });

  // ---- 0 → 1 values turned into styles ----
  const popAt = (v: Animated.Value, x: number, y: number) => ({
    opacity: v.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }),
    transform: around(x, y, [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }]),
  });
  const floatStyle = (v: Animated.Value) => ({
    transform: [{ translateY: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -6 * scale, 0] }) }],
  });

  const sunriseStyle = {
    opacity: sunrise,
    transform: [{ translateY: sunrise.interpolate({ inputRange: [0, 1], outputRange: [40 * scale, 0] }) }],
  };
  const pulseStyle = {
    opacity: pulse.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 0] }),
    transform: around(150, 150, [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1.06] }) }]),
  };
  // Dot rises a few units and settles, like a small hello
  const bobStyle = {
    transform: [{ translateY: bob.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -5 * scale, 0] }) }],
  };

  return (
    <View
      style={styles.wrap}
      onLayout={onLayout}
      // decorative: the headline below says the same thing
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {/* sunrise */}
      <Layer style={sunriseStyle}>
        <Drawing>
          <Circle cx={182} cy={112} r={100} fill={Colors.sun} />
        </Drawing>
      </Layer>

      {/* faint rings around Dot (still) */}
      <Layer>
        <Drawing>
          <Circle cx={150} cy={150} r={132} fill="none" stroke={c.indigo} strokeOpacity={0.14} strokeWidth={2} />
          <Circle cx={150} cy={150} r={104} fill="none" stroke={c.indigo} strokeOpacity={0.26} strokeWidth={2} />
        </Drawing>
      </Layer>

      {/* a ring that pulses outwards, over and over */}
      <Layer style={pulseStyle}>
        <Drawing>
          <Circle cx={150} cy={150} r={104} fill="none" stroke={c.indigo} strokeOpacity={0.4} strokeWidth={2} />
        </Drawing>
      </Layer>

      {/* Dot in the logo ring, drawn by dot.tsx, pops in and then gently bobs */}
      <Layer style={bobStyle}>
        <Layer style={popAt(ring, 150, 150)}>
          <Drawing>
            <G transform="translate(26 26) scale(1.24)">
              <DotShape pose="wave" />
            </G>
          </Drawing>
        </Layer>
      </Layer>

      {/* confetti dots: each pops in, then floats */}
      <Layer style={floatStyle(float1)}>
        <Layer style={popAt(conf1, 262, 206)}>
          <Drawing>
            <Circle cx={262} cy={206} r={10} fill={c.teal} />
          </Drawing>
        </Layer>
      </Layer>
      <Layer style={floatStyle(float2)}>
        <Layer style={popAt(conf2, 40, 92)}>
          <Drawing>
            <Circle cx={40} cy={92} r={7} fill={c.amber} />
          </Drawing>
        </Layer>
      </Layer>
      <Layer style={floatStyle(float3)}>
        <Layer style={popAt(conf3, 58, 236)}>
          <Drawing>
            <Circle cx={58} cy={236} r={5} fill={c.orange} />
          </Drawing>
        </Layer>
      </Layer>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    width: "100%",
    maxWidth: VB_W,
    maxHeight: VB_H,
  },
});
