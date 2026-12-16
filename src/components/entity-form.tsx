import { ENTITIES } from "@/lib/entities";
import { saveEntity } from "@/lib/admin-crud";
import { parseList } from "@/lib/data";
import { FileField } from "./file-field";

const input = "mt-1 w-full rounded-lg border border-line bg-white px-4 py-2.5 text-ink";

// One form for any admin list (service, course, project, post...), built from the description in entities.ts.
export function EntityForm({ entity, row }: { entity: string; row: Record<string, unknown> | null }) {
  const ent = ENTITIES[entity];
  const val = (name: string, type: string) => {
    const v = row?.[name];
    if (v == null) return type === "toggle" ? (row ? false : true) : "";
    if (type === "lines") return parseList(v).join("\n");
    if (type === "date") return v instanceof Date ? v.toISOString().slice(0, 10) : String(v).slice(0, 10);
    return v;
  };
  return (
    <form action={saveEntity} className="mt-6 grid gap-5">
      <input type="hidden" name="entity" value={entity} />
      <input type="hidden" name="id" value={row ? String(row.id) : ""} />
      {ent.fields.map((f) => {
        const v = val(f.name, f.type);
        if (f.type === "image") return <FileField key={f.name} name={`file__${f.name}`} clearName={`clear__${f.name}`} current={String(v ?? "")} label={f.label} />;
        if (f.type === "toggle") return <label key={f.name} className="flex items-center gap-3 text-sm font-semibold text-ink"><input type="checkbox" name={f.name} defaultChecked={Boolean(v)} /> {f.label}</label>;
        return (
          <label key={f.name} className="text-sm font-semibold text-ink">{f.label}{f.required && " *"}
            {f.type === "textarea" || f.type === "lines" ? <textarea name={f.name} rows={f.name === "body" ? 14 : 4} defaultValue={String(v)} className={input} />
              : f.type === "select" ? <select name={f.name} defaultValue={String(v)} className={input}><option value="">-</option>{f.options?.map((o) => <option key={o}>{o}</option>)}</select>
              : <input name={f.name} type={f.type === "number" ? "number" : f.type === "date" ? "date" : "text"} min={f.type === "number" ? 0 : undefined} defaultValue={String(v)} className={input} required={f.required} />}
          </label>
        );
      })}
      <div><button className="btn btn-primary">Save</button></div>
    </form>
  );
}
