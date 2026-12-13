export type Role = "business_owner" | "bplo_admin" | "office_staff";

export type Profile = {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  officeName: string | null;
};

export const ROLE_HOME: Record<Role, string> = {
  business_owner: "/owner",
  bplo_admin: "/admin",
  office_staff: "/office",
};

export const ROLE_LABEL: Record<Role, string> = {
  business_owner: "Business owner",
  bplo_admin: "BPLO admin",
  office_staff: "Reviewing office staff",
};
