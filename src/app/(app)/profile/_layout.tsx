import { Stack } from "expo-router";

// anchor: ichki sahifaga (masalan, bildirishnomadan oila taklifiga) to'g'ridan-to'g'ri kelinganda ham orqaga qaytish
// profilga olib boradi.
export const unstable_settings = {
  anchor: "index",
};

export default function ProfileLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="index" options={{ title: "Profile" }} />
      <Stack.Screen name="settings" options={{ title: "Settings" }} />
      <Stack.Screen name="preview" options={{ title: "UI preview" }} />
      <Stack.Screen name="family" />
      <Stack.Screen name="family/add" />
      <Stack.Screen name="family/invite/[id]" />
      <Stack.Screen
        name="edit"
        options={{
          presentation: "formSheet",
          headerShown: false,
          sheetAllowedDetents: [1], // forma uzun, shuning uchun to'liq balandlik
          sheetGrabberVisible: false, // tayoqchani o'zimiz chizamiz
          sheetCornerRadius: 30,
        }}
      />
    </Stack>
  );
}
