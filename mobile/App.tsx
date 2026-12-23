import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts, Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold, Manrope_800ExtraBold } from '@expo-google-fonts/manrope';
import { Unbounded_700Bold } from '@expo-google-fonts/unbounded';
import { JetBrainsMono_700Bold } from '@expo-google-fonts/jetbrains-mono';
import { ShopProvider, useShop } from './src/store';
import { F, RED, SHADOW, useTheme } from './src/theme';
import { Icon, Toast } from './src/components/ui';
import { Splash } from './src/components/Splash';
import { Home, List, Search, ProductScreen, Favs } from './src/screens/Catalog';
import { Cart, CheckoutScreen, AddrScreen, ShipScreen, PromoScreen, PayScreen } from './src/screens/Checkout';
import { Orders, Profile } from './src/screens/Account';
import { Admin } from './src/screens/Admin';
import { Reels } from './src/screens/Reels';
import { History } from './src/screens/Reviews';

SplashScreen.preventAutoHideAsync().catch(() => {});

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const OwnerOrders = (p: any) => <Admin {...p} route={{ params: { tab: 'ord' } }} />;

function Tabs({ navigation }: any) {
  const s = useShop();
  const t = useTheme();
  const role = s.session ? s.session.role : 'guest';
  const prev = useRef(role);
  // как в веб-версии: после входа владельца — панель, после входа покупателя или выхода — главная
  useEffect(() => {
    if (prev.current === role) return;
    prev.current = role;
    navigation.navigate('Tabs', { screen: role === 'owner' ? 'Adm' : 'Home' });
  }, [role]);
  const icon = (n: string) => ({ color, focused }: { color: string; focused: boolean }) => (
    <View style={{ width: 38, height: 28, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: focused ? RED : 'transparent' }}>
      <Icon n={n} size={20} color={focused ? '#fff' : color} sw={focused ? 2.2 : 1.8} />
    </View>
  );
  const badge = { backgroundColor: RED, color: '#fff', fontFamily: F.b, fontSize: 10 };
  return (
    <Tab.Navigator key={s.owner ? 'owner' : 'buyer'} screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: t.btn, tabBarInactiveTintColor: t.mute,
      tabBarStyle: { backgroundColor: '#fff', borderTopWidth: 0, borderTopLeftRadius: 26, borderTopRightRadius: 26, minHeight: 64, ...SHADOW, shadowOpacity: 0.08, shadowOffset: { width: 0, height: -6 } },
      tabBarLabelStyle: { fontFamily: F.sb, fontSize: 10, marginHorizontal: -4 },
      tabBarBadgeStyle: badge,
    }}>
      {s.owner ? <>
        <Tab.Screen name="Adm" component={Admin} options={{ title: 'Панель', tabBarIcon: icon('chart'), tabBarBadge: s.nNew || undefined }} />
        <Tab.Screen name="Home" component={Home} options={{ title: 'Витрина', tabBarIcon: icon('home') }} />
        <Tab.Screen name="Reels" component={Reels} options={{ title: 'Рилсы', tabBarIcon: icon('film') }} />
        <Tab.Screen name="Orders" component={OwnerOrders} options={{ title: 'Заказы', tabBarIcon: icon('orders') }} />
        <Tab.Screen name="Me" component={Profile} options={{ title: 'Профиль', tabBarIcon: icon('user') }} />
      </> : <>
        <Tab.Screen name="Home" component={Home} options={{ title: 'Главная', tabBarIcon: icon('home') }} />
        <Tab.Screen name="Reels" component={Reels} options={{ title: 'Рилсы', tabBarIcon: icon('film') }} />
        <Tab.Screen name="Favs" component={Favs} options={{ title: 'Избранное', tabBarIcon: icon('heart') }} />
        <Tab.Screen name="Cart" component={Cart} options={{ title: 'Корзина', tabBarIcon: icon('cart'), tabBarBadge: s.cartCount || undefined }} />
        <Tab.Screen name="Orders" component={Orders} options={{ title: 'Заказы', tabBarIcon: icon('orders') }} />
        <Tab.Screen name="Me" component={Profile} options={{ title: 'Профиль', tabBarIcon: icon('user') }} />
      </>}
    </Tab.Navigator>
  );
}

function Root() {
  const t = useTheme();
  const base = t.dark ? DarkTheme : DefaultTheme;
  return (
    <NavigationContainer theme={{ ...base, colors: { ...base.colors, background: t.bg, card: t.bg, primary: t.btn, text: t.ink, border: t.line } }}>
      <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.bg } }}>
        <Stack.Screen name="Tabs" component={Tabs} />
        <Stack.Screen name="Product" component={ProductScreen} />
        <Stack.Screen name="List" component={List} />
        <Stack.Screen name="Search" component={Search} options={{ animation: 'fade' }} />
        <Stack.Screen name="Checkout" component={CheckoutScreen} />
        <Stack.Screen name="Addr" component={AddrScreen} />
        <Stack.Screen name="History" component={History} />
        <Stack.Screen name="Ship" component={ShipScreen} />
        <Stack.Screen name="Promo" component={PromoScreen} />
        <Stack.Screen name="Pay" component={PayScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  const [fonts] = useFonts({ Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold, Manrope_800ExtraBold, Unbounded_700Bold, JetBrainsMono_700Bold });
  const [intro, setIntro] = useState(true);
  // Витрину монтируем чуть позже, когда заставка уже пошла: в Expo Go первая отрисовка тяжёлая,
  // и анимация заставки не успевала стартовать — было видно только конец.
  const [main, setMain] = useState(false);
  const t = useTheme();
  const [fontWait, setFontWait] = useState(true);
  useEffect(() => { const x = setTimeout(() => setFontWait(false), 2500); return () => clearTimeout(x); }, []);
  const ready = fonts || !fontWait;
  if (!ready) return null;
  return (
    <SafeAreaProvider>
      <ShopProvider>
        <View style={{ flex: 1, backgroundColor: t.bg }}>
          <StatusBar style={intro ? 'light' : 'dark'} />
          {main && <Root />}
          <Toast />
          {intro && <Splash onStart={() => setTimeout(() => setMain(true), 700)} onDone={() => { setMain(true); setIntro(false); }} />}
        </View>
      </ShopProvider>
    </SafeAreaProvider>
  );
}
