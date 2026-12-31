// Заставка UiGo: видео владельца (assets/logo/opening.mp4) во весь экран, без кнопок и без элементов плеера, как в веб-версии.
// Кадр вытянут до 1080×2640: шнур лампы доходит до верха экрана, фон ролика и экрана один (SPLASH_BG).
import React, { useEffect, useRef, useState } from 'react';
import * as SplashScreen from 'expo-splash-screen';
import { Animated, Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { SPLASH_BG } from '../theme';

const VIDEO = require('../../assets/logo/opening.mp4');
const LAST = require('../../assets/logo/opening.jpg');
const RATIO = 1080 / 2640;

export function Splash({ onDone, onStart }: { onDone: () => void; onStart?: () => void }) {
  const { width, height } = useWindowDimensions();
  const W = Math.min(width, Math.max(height * RATIO, 480)), H = W / RATIO;
  const out = useRef(new Animated.Value(0)).current;
  const done = useRef(false);
  const [laid, setLaid] = useState(false);
  const [still, setStill] = useState(false);   // видео не запустилось: показываем последний кадр
  // со звуком (просьба владельца), музыку в телефоне не прерывает
  const player = useVideoPlayer(VIDEO, p => { p.loop = false; p.muted = false; p.audioMixingMode = 'mixWithOthers'; });

  const finish = () => {
    if (done.current) return;
    done.current = true;
    Animated.timing(out, { toValue: 1, duration: 600, useNativeDriver: true }).start(() => onDone());
  };

  // Старт — только когда заставка уже нарисована: прячем системную заставку (тот же тёмный фон) и запускаем видео.
  useEffect(() => {
    if (!laid) return;
    let on = false, tm: any;
    const picture = () => { if (on || done.current) return; on = true; setStill(true); tm = setTimeout(finish, 2200); };
    const subs = [
      player.addListener('playingChange', e => { if (e.isPlaying) on = true; }),
      player.addListener('playToEnd', finish),
      player.addListener('statusChange', e => { if (e.status === 'error') { on = false; picture(); } }),
    ];
    SplashScreen.hideAsync().catch(() => {});
    if (player.status === 'error') picture(); else player.play();
    onStart && onStart();
    const wait = setTimeout(picture, 3000);
    const safety = setTimeout(finish, 8000);
    return () => { subs.forEach(x => x.remove()); clearTimeout(tm); clearTimeout(wait); clearTimeout(safety); };
  }, [laid]);

  const box = { width: W, height: H };
  return (
    <Animated.View onLayout={() => setLaid(true)} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, { zIndex: 100, overflow: 'hidden', backgroundColor: SPLASH_BG, alignItems: 'center', justifyContent: 'center', opacity: out.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }), transform: [{ scale: out.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) }] }]}>
      <View pointerEvents="none" style={box}>
        {still
          ? <Image source={LAST} style={box} />
          : <VideoView player={player} style={box} contentFit="cover" nativeControls={false} surfaceType="textureView" useExoShutter={false} allowsPictureInPicture={false} fullscreenOptions={{ enable: false }} />}
      </View>
    </Animated.View>
  );
}
