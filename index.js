// Ilovaning kirish nuqtasi (package.json "main"). Expo Router hujjati bo'yicha: avval o'z yon ta'sirlarimiz, Expo Router esa
// doim oxirida (https://docs.expo.dev/router/installation/ — "Custom entry point").

// Fondagi vazifalar (Headless JS): ilova yopiq bo'lganda native chaqiradi.
import "./src/background-tasks";

// Expo Router: ilova shu yerdan yuklanadi (src/app/_layout.tsx).
import "expo-router/entry";
