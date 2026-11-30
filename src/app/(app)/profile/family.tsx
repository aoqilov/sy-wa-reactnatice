import { FeatureFamily } from "@/features/family";
import { useProfile } from "@/features/profile";

// /profile/family — Oila: kimlar ma'lumotimni ko'radi, men kimni kuzataman, kiruvchi takliflar.
export default function FamilyScreen() {
  const { profile } = useProfile();

  return <FeatureFamily gender={profile?.gender ?? "male"} />;
}
