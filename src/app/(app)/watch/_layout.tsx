import { Stack } from "expo-router";

// Soat bo'limi (header'dagi soat tugmasi): "Soat ma'lumotlari" va uning ichidagi "Soat ekrani" hamda
// "Bildirishnomalar" (faqat iPhone).
export default function WatchLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" options={{ title: "Watch" }} />
      <Stack.Screen name="dials" options={{ title: "Watch faces" }} />
      <Stack.Screen name="notifications" options={{ title: "Notifications" }} />
    </Stack>
  );
}
