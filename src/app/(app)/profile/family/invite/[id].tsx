import { useLocalSearchParams } from "expo-router";

import { FamilyInvitePage } from "@/features/family";

// /profile/family/invite/<id> — kiruvchi taklif: qabul qilish (qarindoshni nomlab) yoki rad etish.
export default function FamilyInviteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return <FamilyInvitePage id={id} />;
}
