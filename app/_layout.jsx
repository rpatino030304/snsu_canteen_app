import { Stack } from 'expo-router';
import { CartProvider } from '../contexts/CartContext';

export default function RootLayout() {
  return (
    <CartProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="homepage" />
        <Stack.Screen name="meal" />
        <Stack.Screen name="snacks" />
        <Stack.Screen name="drinks" />
        <Stack.Screen name="biscuit" />
        <Stack.Screen name="admin/admindashboard" />
        <Stack.Screen name="admin/adminorders" />
        <Stack.Screen name="admin/orderdetails" />
        <Stack.Screen name="admin/students" />
        <Stack.Screen name="admin/canteenadmin" />
        <Stack.Screen name="admin/users" />
      </Stack>
    </CartProvider>
  );
}
