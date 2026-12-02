// Bangladesh mobile number: 01XXXXXXXXX (11 digits). Spaces and dashes are allowed (01711-123456); +88 / 88 in front is allowed.
export const isMobile = (v) => /^(\+?88)?01[3-9]\d{8}$/.test(String(v ?? "").replace(/[\s-]/g, ""));
export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v ?? "").trim());
