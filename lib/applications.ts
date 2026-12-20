import type { SupabaseClient } from "@supabase/supabase-js";

export type ChecklistItem = {
  requirementId: string;
  name: string;
  description: string | null;
  required: boolean;
  document: { id: string; fileName: string; filePath: string; status: "pending" | "accepted" | "rejected"; remarks: string | null } | null;
};

export const EDITABLE = ["draft", "returned"];
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const FILE_TYPES = ["application/pdf", "image/jpeg", "image/png"];

// The requirements for an application's type and business type (PK-11),
// with the document uploaded for each, if any.
export async function getChecklist(
  supabase: SupabaseClient,
  app: { id: string; application_type: string; business_type: string },
): Promise<ChecklistItem[]> {
  const [{ data: reqs }, { data: docs }] = await Promise.all([
    supabase.from("requirements").select("id, name, description, applies_to, business_types, is_required").eq("is_active", true).order("name"),
    supabase.from("application_documents").select("id, requirement_id, file_name, file_path, verification_status, verifier_remarks").eq("application_id", app.id),
  ]);
  const byReq = new Map((docs ?? []).map((d) => [d.requirement_id, d]));
  return (reqs ?? [])
    .filter((r) => (r.applies_to as string[]).includes(app.application_type))
    .filter((r) => (r.business_types as string[]).length === 0 || (r.business_types as string[]).includes(app.business_type))
    .map((r) => {
      const d = byReq.get(r.id);
      return {
        requirementId: r.id,
        name: r.name,
        description: r.description,
        required: r.is_required,
        document: d ? { id: d.id, fileName: d.file_name, filePath: d.file_path, status: d.verification_status, remarks: d.verifier_remarks } : null,
      };
    })
    .sort((a, b) => Number(b.required) - Number(a.required));
}

// A safe storage file name: letters, numbers, dots and dashes only.
export function storageName(name: string) {
  const dot = name.lastIndexOf(".");
  const base = (dot > 0 ? name.slice(0, dot) : name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "file";
  const ext = dot > 0 ? name.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, "") : "";
  return ext ? `${base}.${ext}` : base;
}
