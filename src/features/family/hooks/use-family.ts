import { useEffect, useMemo, useSyncExternalStore } from "react";

import { getFamilyState, loadFamily, subscribeFamily, type FamilyLink } from "../api/family-store";
import { findMockUser, fullName, type MockUser } from "../api/mock-users";

export type FamilyEntry = { link: FamilyLink; user: MockUser; name: string };

/** Oila holati (bog'lanishlar va History'da tanlangan odam). Birinchi chaqiruvda xotiradan o'qiladi. */
export function useFamilyState() {
  const state = useSyncExternalStore(subscribeFamily, getFamilyState, getFamilyState);
  useEffect(() => {
    void loadFamily();
  }, []);
  return state;
}

/** Bog'lanishlar guruhlab: kiruvchi takliflar, men kuzatayotganlar, mening ma'lumotimni ko'radiganlar. */
export function useFamily() {
  const state = useFamilyState();
  return useMemo(() => {
    const entries: FamilyEntry[] = state.links.flatMap((link) => {
      const user = findMockUser(link.userId);
      return user ? [{ link, user, name: fullName(user) }] : [];
    });
    return {
      loaded: state.loaded,
      invites: entries.filter((e) => e.link.direction === "in" && e.link.status === "pending"),
      watching: entries.filter((e) => e.link.direction === "in" && e.link.status === "accepted"),
      sharing: entries.filter((e) => e.link.direction === "out"),
      selected: state.selected,
    };
  }, [state]);
}

/** History'da tanlangan qarindosh (null — o'zim). */
export function useHistoryPerson(): FamilyEntry | null {
  const { watching, selected } = useFamily();
  return watching.find((e) => e.user.id === selected) ?? null;
}

/** Bitta qarindosh (men ko'ra oladigan): ichki sahifalar sarlavhasi uchun. */
export function useWatchedPerson(userId: string | undefined): FamilyEntry | null {
  const { watching } = useFamily();
  return userId ? (watching.find((e) => e.user.id === userId) ?? null) : null;
}
