import { AppRegistry, Platform } from "react-native";

import { runDueRoutines } from "@/features/myplan/lib/routine-runner";

// Fondagi vazifalar (Headless JS): ilova yopiq bo'lsa ham native ularni chaqira oladi, shuning uchun ilovaning kirish
// nuqtasida (index.js), Expo Router'dan oldin ro'yxatdan o'tadi.
//  - "WatchRoutines": rutina budilnigi chalinganda (modules/veepoo-watch/.../RoutineScheduler.kt, WatchRoutineTaskService.kt)
//    vaqti kelgan rutinalarni o'lchaydi va Tarix'ga yozadi.
if (Platform.OS === "android") {
  AppRegistry.registerHeadlessTask("WatchRoutines", () => () => runDueRoutines().catch(() => {}));
}
