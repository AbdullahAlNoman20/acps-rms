import { useCollection } from "./useCollection";
import defaultLogo from "../../assets/logo.png";

// School profile (Settings > School Profile): name, address, logo, seal and signature images used on every print.
export function useSchool() {
  const { items } = useCollection("settings");
  const s = items[0] || {};
  return {
    ...s,
    name: s.schoolName || "Adamjee Cantonment Public School", nameBn: s.schoolNameBn || "", address: s.address || "", phone: s.phone || "", website: s.website || "", email: s.email || "",
    logoSrc: s.logo || defaultLogo, principal: s.principalName || "Principal",
  };
}
