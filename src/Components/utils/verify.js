// A short code printed on every transcript. The public check page recomputes it, so a changed number on paper does not verify.
// (This is a checksum for the demo. With a server, sign it with a secret key there.)
export function verifyCode(studentId, scope, gpa, total) {
  const s = `${studentId}|${scope}|${Number(gpa).toFixed(2)}|${Number(total).toFixed(2)}|acps`;
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i += 1) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  const hex = h.toString(16).toUpperCase().padStart(8, "0");
  return `${hex.slice(0, 4)}-${hex.slice(4)}`;
}
