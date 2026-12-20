// Логотип в шапке главной, как на сайте: при прокрутке вниз лампа качается, при прокрутке вверх — мигает.
// Картинки те же, что у сайта: icons/hl-text.png (буквы), hl-shade.png (абажур), hl-glow.png (свет).
import React, { forwardRef, useImperativeHandle, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, View } from 'react-native';

export type HomeLogoRef = { kick: (dir: 'down' | 'up') => void };

const H = 46, W = H * 240 / 161;

export const HomeLogo = forwardRef<HomeLogoRef>(function HomeLogo(_, ref) {
  const swing = useRef(new Animated.Value(0)).current;
  const glow = useRef(new Animated.Value(1)).current;
  const busy = useRef(false);
  useImperativeHandle(ref, () => ({
    kick(dir) {
      if (busy.current) return;
      busy.current = true;
      AccessibilityInfo.isReduceMotionEnabled().then(reduce => {
        if (reduce) { busy.current = false; return; }
        if (dir === 'down') {
          swing.setValue(0);
          Animated.timing(swing, { toValue: 1, duration: 1100, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(() => { busy.current = false; });
        } else {
          const st = (v: number) => Animated.timing(glow, { toValue: v, duration: 0, useNativeDriver: true });
          // @keyframes hlBlink: 0 1 · 15% .1 · 30% 1 · 45% .1 · 60% 1 (0,7 с)
          Animated.sequence([st(0.1), Animated.delay(105), st(1), Animated.delay(105), st(0.1), Animated.delay(105), st(1), Animated.delay(280)])
            .start(() => { busy.current = false; });
        }
      });
    },
  }));
  // @keyframes hlSwing: 0 · 18% 11° · 40% −8° · 60% 5° · 80% −2° · 100% 0
  const rot = swing.interpolate({ inputRange: [0, 0.18, 0.4, 0.6, 0.8, 1], outputRange: ['0deg', '11deg', '-8deg', '5deg', '-2deg', '0deg'] });
  const abs = { position: 'absolute' as const, left: 0, top: 0, width: W, height: H };
  return (
    <View style={{ width: W, height: H }} accessibilityRole="image" accessibilityLabel="UiGo">
      <Image source={require('../../assets/icons/hl-text.png')} style={abs} />
      <Animated.View style={[abs, { transformOrigin: '35% 0%', transform: [{ rotate: rot }] }]}>
        <Image source={require('../../assets/icons/hl-shade.png')} style={abs} />
        <Animated.Image source={require('../../assets/icons/hl-glow.png')} style={[abs, { opacity: glow }]} />
      </Animated.View>
    </View>
  );
});
