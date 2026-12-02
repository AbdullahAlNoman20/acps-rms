import { useCollections } from "../hooks/useCollection";
import FilterBar from "./FilterBar";

// Class / version / section / group / session pickers used by most RMS and SICS pages.
// value: { program, version, section, group, session }   fields: which pickers to show.
export const CLASS_DEFAULT = { program: "", version: "", section: "", group: "", session: "" };
export default function ClassBar({ value, onChange, fields = ["program", "version", "section"], requireProgram = false, children }) {
  const { data } = useCollections(["programs", "versions", "sections", "groups", "sessions"]);
  const opt = (c) => (data[c] || []).map((x) => ({ value: x.name, label: x.name }));
  const all = {
    program: { key: "program", label: "Class", options: opt("programs"), allLabel: requireProgram ? "Select class" : "All" },
    version: { key: "version", label: "Version", options: opt("versions") }, section: { key: "section", label: "Section", options: opt("sections") },
    group: { key: "group", label: "Group", options: opt("groups") }, session: { key: "session", label: "Session", options: opt("sessions") },
  };
  return <FilterBar filters={fields.map((f) => all[f])} values={value} onChange={onChange}>{children}</FilterBar>;
}
