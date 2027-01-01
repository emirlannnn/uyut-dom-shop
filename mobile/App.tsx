import React, { useEffect, useRef, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { GolosText_400Regular, GolosText_500Medium, GolosText_600SemiBold, GolosText_700Bold, GolosText_800ExtraBold } from '@expo-google-fonts/golos-text';
import { JetBrainsMono_700Bold } from '@expo-google-fonts/jetbrains-mono';
import { ShopProvider, useShop } from './src/store';
import { ACC, F, INK, RED, useTheme } from './src/theme';
import { Btn, Icon, Sheet, T, Toast } from './src/components/ui';
import { Splash } from './src/components/Splash';
import { Home, Cats, List, Search, ProductScreen, Favs } from './src/screens/Catalog';
import { Cart, CheckoutScreen, AddrScreen, PromoScreen } from './src/screens/Checkout';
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
  const { width } = useWindowDimensions();
  const role = s.session ? s.session.role : 'guest';
  const prev = useRef(role), wasReady = useRef(false);
  // как в веб-версии: после входа владельца — панель, после входа покупателя — корзина, если он оформлял заказ, иначе главная
  useEffect(() => {
    // вход восстановился сам при запуске, а человек уже что-то открыл: не уводим его с экрана
    const restored = !wasReady.current; wasReady.current = s.authReady;
    if (prev.current === role) return;
    prev.current = role;
    const toCart = s.toCart.current; s.toCart.current = false;
    const st = navigation.getState(), tabs = st.routes[0].state, tab = tabs ? tabs.routes[tabs.index ?? 0].name : 'Home';
    if (restored && !toCart && (st.index > 0 || !['Home', 'Me'].includes(tab))) return;
    navigation.popTo('Tabs', { screen: role === 'owner' ? 'Adm' : role === 'user' && toCart ? 'Cart' : 'Home' });
  }, [role, s.authReady]);
  const icon = (n: string) => ({ color, focused }: { color: string; focused: boolean }) => (
    <Icon n={n} size={24} color={focused ? INK : color} hl={focused ? ACC : undefined} sw={1.6} />
  );
  const badge = { backgroundColor: RED, color: '#fff', fontFamily: F.b, fontSize: 12 };
  return (
    <Tab.Navigator key={s.owner ? 'owner' : 'buyer'} screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: t.ink, tabBarInactiveTintColor: t.mute,
      tabBarStyle: { backgroundColor: '#fff', borderTopWidth: 0, borderTopLeftRadius: 24, borderTopRightRadius: 24, boxShadow: '0 -4px 18px rgba(34,21,13,.1)', elevation: 0, minHeight: 64 },
      tabBarLabelStyle: { fontFamily: F.m, fontSize: width < 350 ? 10 : 12, marginHorizontal: -6 },
      tabBarItemStyle: { paddingHorizontal: 0 },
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
        <Tab.Screen name="Cats" component={Cats} options={{ title: 'Каталог', tabBarIcon: icon('grid') }} />
        <Tab.Screen name="Reels" component={Reels} options={{ title: 'Рилсы', tabBarIcon: icon('film') }} />
        <Tab.Screen name="Cart" component={Cart} options={{ title: 'Корзина', tabBarIcon: icon('cart'), tabBarBadge: s.cartCount || undefined }} />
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
        <Stack.Screen name="Favs" component={Favs} />
        <Stack.Screen name="Checkout" component={CheckoutScreen} />
        <Stack.Screen name="Addr" component={AddrScreen} />
        <Stack.Screen name="MyOrders" component={Orders} />
        <Stack.Screen name="History" component={History} />
        <Stack.Screen name="Promo" component={PromoScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

// Профиль не загрузился: ничего не меняем и предлагаем повторить
function ProfileError() {
  const s = useShop();
  return (
    <Sheet visible={s.profErr} lock onClose={() => {}} title="Не удалось загрузить профиль">
      <T>Проверьте интернет. Данные не изменены.</T>
      <Btn title="Повторить" onPress={s.retryProfile} />
      <Btn kind="ghost" title="Выйти" onPress={s.logout} />
    </Sheet>
  );
}

export default function App() {
  const [fonts] = useFonts({ GolosText_400Regular, GolosText_500Medium, GolosText_600SemiBold, GolosText_700Bold, GolosText_800ExtraBold, JetBrainsMono_700Bold });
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
          {!intro && <ProfileError />}
          <Toast />
          {intro && <Splash onStart={() => setTimeout(() => setMain(true), 700)} onDone={() => { setMain(true); setIntro(false); }} />}
        </View>
      </ShopProvider>
    </SafeAreaProvider>
  );
}
