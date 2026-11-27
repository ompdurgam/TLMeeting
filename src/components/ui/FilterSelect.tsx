import MenuSelect from "./MenuSelect";

/** A filter: one choice from a list of plain labels. */
export default function FilterSelect({ value, onChange, options, label }: { value: string; onChange: (v: string) => void; options: string[]; label: string }) {
  return (
    <MenuSelect value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}>
      {options.map((o) => (
        <option key={o}>{o}</option>
      ))}
    </MenuSelect>
  );
}
