import { currentT } from "@/shared/i18n/use-t";
import { showNotice } from "@/shared/notice/notice";
import { getJSON, removeItem, setJSON } from "@/shared/storage/storage";
import type { WatchRecord } from "@/shared/watch/watch-history";

import { findMockUser, fullName, MOCK_USERS, type MockUser, mockRecords } from "./mock-users";

// "Oila" bog'lanishlari (MOCK: server yo'q, hammasi shu telefonda). Bitta bog'lanish — bir yo'nalishli ruxsat:
//  - out: men o'z ma'lumotlarimni ulashdim, u meni ko'radi. myLabel — men uni nima deb saqladim ("Katta o'g'lim").
//  - in: u o'z ma'lumotini menga ulashdi, men uni ko'raman. myLabel — qabul qilishda yozaman ("Otam"),
//    theirLabel — u meni nima deb saqlagan.
// Ikkinchi tomon yo'qligi uchun uning harakati taqlid qilinadi: men yuborgan taklifni u bir necha soniyada qabul
// qiladi, "sinov" tugmasi esa menga kiruvchi taklif yuboradi. Ikkalasi ham ilova ichidagi bildirishnoma bilan.
// Backend ulanganda shu fayldagi funksiyalar API'ga o'tadi, ekranlar o'zgarmaydi.

export type LinkStatus = "pending" | "accepted" | "declined";

export type FamilyLink = {
  id: string;
  direction: "out" | "in";
  userId: string;
  myLabel: string;
  theirLabel?: string;
  status: LinkStatus;
  createdAt: number;
  updatedAt: number;
};

type State = {
  links: FamilyLink[];
  loaded: boolean;
  /** History'da tanlangan odam (userId); null — o'zim. */
  selected: string | null;
};

const STORAGE_KEY = "family.v1";
/** "Server" javobi (raqam bo'yicha qidirish). */
const LOOKUP_DELAY_MS = 600;
/** Men yuborgan taklifni ikkinchi tomon shuncha vaqtda qabul qiladi. */
const ACCEPT_DELAY_MS = 5_000;
/** Sinov: kiruvchi taklif shuncha vaqtdan keyin keladi (boshqa sahifaga o'tib, bildirishnomani ko'rish uchun). */
const INVITE_DELAY_MS = 3_000;

let state: State = { links: [], loaded: false, selected: null };
const listeners = new Set<() => void>();
let loading: Promise<void> | null = null;
const timers = new Map<string, ReturnType<typeof setTimeout>>();
/** Sinov taklifi yo'lda (taymer kutmoqda) bo'lgan odamlar: ikki marta bosilsa bitta odam ikki marta kelmasin. */
const incoming = new Set<string>();

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

function commit(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

const canView = (links: FamilyLink[], userId: string) =>
  links.some((l) => l.direction === "in" && l.status === "accepted" && l.userId === userId);

function setLinks(links: FamilyLink[], selected = state.selected) {
  // Tanlangan odamni ko'rish huquqi yo'qolsa, History o'zimga qaytadi.
  commit({ links, selected: selected && canView(links, selected) ? selected : null });
  setJSON(STORAGE_KEY, links).catch(() => {});
}

function patchLink(id: string, patch: Partial<FamilyLink>) {
  setLinks(state.links.map((l) => (l.id === id ? { ...l, ...patch, updatedAt: Date.now() } : l)));
}

export function loadFamily(): Promise<void> {
  loading ??= getJSON<FamilyLink[]>(STORAGE_KEY).then((stored) => {
    commit({ links: Array.isArray(stored) ? stored : [], loaded: true });
    // Ilova yopilib qolgan bo'lsa ham, javob kutayotgan takliflar qabul qilinadi.
    for (const l of state.links) {
      if (l.direction === "out" && l.status === "pending") {
        scheduleAccept(l.id, Math.max(500, l.createdAt + ACCEPT_DELAY_MS - Date.now()));
      }
    }
  });
  return loading;
}

function scheduleAccept(linkId: string, delay: number) {
  clearTimeout(timers.get(linkId));
  timers.set(
    linkId,
    setTimeout(() => {
      timers.delete(linkId);
      const link = state.links.find((l) => l.id === linkId);
      const user = link && findMockUser(link.userId);
      if (!link || !user || link.status !== "pending") return;
      patchLink(linkId, { status: "accepted" });
      showNotice({
        icon: "check-circle",
        title: currentT("family.notice.accepted.title"),
        body: currentT("family.notice.accepted.body", { label: link.myLabel, name: fullName(user) }),
        href: "/profile/family",
      });
    }, delay),
  );
}

// --- O'qish ---------------------------------------------------------------------------------------------------

export function getFamilyState(): State {
  return state;
}

export function subscribeFamily(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Raqam bo'yicha ro'yxatdan o'tgan foydalanuvchi ("server"da qidirish). */
export async function findUserByPhone(phone: string): Promise<MockUser | null> {
  await sleep(LOOKUP_DELAY_MS);
  return MOCK_USERS.find((u) => u.phone === phone) ?? null;
}

/** Bu odamga ma'lumotlarim allaqachon ulashilganmi (yoki javob kutilmoqdami). */
export function isSharedWith(userId: string): boolean {
  return state.links.some((l) => l.direction === "out" && l.userId === userId && l.status !== "declined");
}

/**
 * Qarindoshning soat o'lchovlari. Server kabi ruxsat tekshiriladi: faqat u ulashgan va men qabul qilgan bo'lsam.
 * MOCK: namunaviy ma'lumot.
 */
export async function getFamilyRecords(userId: string, days: number): Promise<WatchRecord[]> {
  await loadFamily();
  const user = findMockUser(userId);
  if (!user || !canView(state.links, userId)) return [];
  return mockRecords(user, days);
}

// --- Amallar --------------------------------------------------------------------------------------------------

/** Ma'lumotlarimni ko'rishga ruxsat berish (taklif). Ikkinchi tomon qabul qilgach "Ko'ra oladi" bo'ladi. */
export async function sendInvite(userId: string, label: string): Promise<void> {
  await loadFamily();
  if (isSharedWith(userId)) return;
  const now = Date.now();
  const link: FamilyLink = {
    id: newId(),
    direction: "out",
    userId,
    myLabel: label.trim(),
    status: "pending",
    createdAt: now,
    updatedAt: now,
  };
  // Oldin rad etilgan taklif o'rniga yangisi.
  setLinks([link, ...state.links.filter((l) => !(l.direction === "out" && l.userId === userId))]);
  scheduleAccept(link.id, ACCEPT_DELAY_MS);
}

/** Kiruvchi taklifni qabul qilish: endi uning o'lchovlari History'da (darhol tanlangan holda) ko'rinadi. */
export async function acceptInvite(linkId: string, label: string): Promise<void> {
  await loadFamily();
  const link = state.links.find((l) => l.id === linkId);
  if (!link) return;
  const links = state.links.map((l) =>
    l.id === linkId ? { ...l, myLabel: label.trim(), status: "accepted" as const, updatedAt: Date.now() } : l,
  );
  setLinks(links, link.userId);
}

/** Kiruvchi taklifni rad etish: ro'yxatdan o'chadi (u yana taklif yuborishi mumkin). */
export async function declineInvite(linkId: string): Promise<void> {
  await removeLink(linkId);
}

/** Ruxsatni bekor qilish (out) yoki kuzatishni to'xtatish (in). */
export async function removeLink(linkId: string): Promise<void> {
  await loadFamily();
  clearTimeout(timers.get(linkId));
  timers.delete(linkId);
  setLinks(state.links.filter((l) => l.id !== linkId));
}

/** History'da kimning ma'lumoti ko'rinadi: userId yoki null (o'zim). */
export function selectPerson(userId: string | null) {
  commit({ selected: userId && canView(state.links, userId) ? userId : null });
}

/** Sinov uchun keyingi kiruvchi taklif kimdan keladi (hali bog'lanmagan birinchi odam). */
export function nextIncomingUser(): MockUser | null {
  return (
    MOCK_USERS.find((u) => !incoming.has(u.id) && !state.links.some((l) => l.direction === "in" && l.userId === u.id)) ??
    null
  );
}

/**
 * Sinov: ikkinchi tomon menga o'z ma'lumotini ulashadi (u meni jinsimga qarab "Katta o'g'lim"/"Katta qizim" deb
 * saqlaydi). Taklif INVITE_DELAY_MS dan keyin keladi va bildirishnoma chiqadi. Odam qolmagan bo'lsa false.
 */
export async function simulateIncomingInvite(gender: "male" | "female"): Promise<boolean> {
  await loadFamily();
  const user = nextIncomingUser();
  if (!user) return false;
  incoming.add(user.id);
  commit({});
  // Taymer `timers` da: profildan chiqilsa (clearFamily) taklif kelmaydi.
  const timerKey = `incoming-${user.id}`;
  timers.set(timerKey, setTimeout(() => {
    timers.delete(timerKey);
    incoming.delete(user.id);
    if (state.links.some((l) => l.direction === "in" && l.userId === user.id)) return;
    const now = Date.now();
    const link: FamilyLink = {
      id: newId(),
      direction: "in",
      userId: user.id,
      myLabel: "",
      theirLabel: currentT(user.callsMe[gender]),
      status: "pending",
      createdAt: now,
      updatedAt: now,
    };
    setLinks([link, ...state.links]);
    showNotice({
      icon: "people",
      title: currentT("family.notice.invite.title"),
      body: currentT("family.notice.invite.body", { name: fullName(user) }),
      href: `/profile/family/invite/${link.id}`,
    });
  }, INVITE_DELAY_MS));
  return true;
}

/** Profildan chiqishda: hamma bog'lanishlar va kutilayotgan (taqlid) javoblar o'chadi. */
export async function clearFamily(): Promise<void> {
  timers.forEach((t) => clearTimeout(t));
  timers.clear();
  incoming.clear();
  commit({ links: [], selected: null });
  await removeItem(STORAGE_KEY);
}
