import React from 'react';
import { Stack } from 'expo-router';
import { CartProvider } from '../contexts/CartContext';

export default function RootLayout() {
  return (
    <CartProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="login" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="new-budget" />
        <Stack.Screen name="budget-summary" />
        <Stack.Screen name="project-details" />
      </Stack>
    </CartProvider>
  );
}
