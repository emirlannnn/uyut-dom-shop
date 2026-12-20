// Логотип в шапке главной, как на сайте: при прокрутке вниз лампа качается, при прокрутке вверх — мигает.
// Картинки те же, что у сайта: icons/hl-text.png (буквы), hl-shade.png (абажур), hl-glow.png (свет).
import React, { forwardRef, useImperativeHandle, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, View } from 'react-native';

export type HomeLogoRef = { kick: (dir: 'down' | 'up') => void };

const H = 52, W = H * 240 / 161;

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
          Animated.timing(swing, { toValue: 1, duration: 1500, easing: Easing.linear, useNativeDriver: true }).start(() => { busy.current = false; });
        } else {
          // свет гаснет и загорается три раза, абажур при этом темнеет — заметно даже на маленьком логотипе
          const st = (v: number) => Animated.timing(glow, { toValue: v, duration: 40, useNativeDriver: true });
          const off = () => Animated.sequence([st(0), Animated.delay(110), st(1), Animated.delay(130)]);
          Animated.sequence([off(), off(), off(), Animated.delay(250)])
            .start(() => { busy.current = false; });
        }
      });
    },
  }));
  // сильнее, чем на сайте (там 11°): на телефоне логотип маленький, и слабое качание было почти не видно
  const rot = swing.interpolate({ inputRange: [0, 0.14, 0.32, 0.5, 0.66, 0.82, 1], outputRange: ['0deg', '24deg', '-18deg', '12deg', '-7deg', '3deg', '0deg'] });
  const dark = glow.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] });
  const abs = { position: 'absolute' as const, left: 0, top: 0, width: W, height: H };
  return (
    <View style={{ width: W, height: H }} accessibilityRole="image" accessibilityLabel="UiGo">
      <Image source={require('../../assets/icons/hl-text.png')} style={abs} />
      <Animated.View style={[abs, { transformOrigin: '35% 0%', transform: [{ rotate: rot }] }]}>
        <Image source={require('../../assets/icons/hl-shade.png')} style={abs} />
        <Animated.Image source={require('../../assets/icons/hl-shade.png')} style={[abs, { tintColor: '#3a1a10', opacity: dark }]} />
        <Animated.Image source={require('../../assets/icons/hl-glow.png')} style={[abs, { opacity: glow }]} />
      </Animated.View>
    </View>
  );
});
