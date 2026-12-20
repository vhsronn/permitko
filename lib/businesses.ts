import { BARANGAYS, BUSINESS_TYPES, VALID_ID_TYPES } from "@/lib/reference";

export type Business = {
  id: string;
  business_name: string;
  trade_name: string | null;
  business_type: string;
  line_of_business: string | null;
  address: string;
  barangay: string;
  tin: string | null;
  dti_sec_number: string | null;
  capital_investment: number | null;
  gross_sales: number | null;
  floor_area: number | null;
  number_of_employees: number | null;
};

export const BUSINESS_COLUMNS =
  "id, business_name, trade_name, business_type, line_of_business, address, barangay, tin, dti_sec_number, capital_investment, gross_sales, floor_area, number_of_employees";

// Statuses during which the BPLO and the offices are reviewing an application.
// The business cannot be edited then, so the details under review stay fixed.
export const IN_REVIEW = ["submitted", "under_document_review", "for_office_review", "approved", "for_payment", "paid"];

type Errors = Record<string, string>;

const TIN = /^\d{3}-\d{3}-\d{3}(-\d{3,5})?$/;

function num(v: string) {
  const n = Number(v.replace(/,/g, ""));
  return v.trim() === "" ? null : Number.isFinite(n) ? n : NaN;
}

// Reads and checks the business form. Returns clean values or field errors.
export function parseBusiness(form: FormData) {
  const s = (k: string) => (typeof form.get(k) === "string" ? (form.get(k) as string).trim() : "");
  const values = {
    business_name: s("business_name"), trade_name: s("trade_name"), business_type: s("business_type"),
    line_of_business: s("line_of_business"), address: s("address"), barangay: s("barangay"),
    tin: s("tin"), dti_sec_number: s("dti_sec_number"), capital_investment: s("capital_investment"),
    gross_sales: s("gross_sales"), floor_area: s("floor_area"), number_of_employees: s("number_of_employees"),
  };
  const errors: Errors = {};
  if (values.business_name.length < 2) errors.business_name = "Enter the business name.";
  if (!(BUSINESS_TYPES as readonly string[]).includes(values.business_type)) errors.business_type = "Choose the business type.";
  if (values.address.length < 5) errors.address = "Enter the street address.";
  if (!(BARANGAYS as readonly string[]).includes(values.barangay)) errors.barangay = "Choose the barangay.";
  if (values.tin && !TIN.test(values.tin)) errors.tin = "Enter the TIN like 123-456-789-000.";
  const capital = num(values.capital_investment);
  const gross = num(values.gross_sales);
  const area = num(values.floor_area);
  const staff = num(values.number_of_employees);
  if (capital === null) errors.capital_investment = "Enter the capital investment. It is used to compute the business tax.";
  else if (Number.isNaN(capital) || capital < 0) errors.capital_investment = "Enter an amount in pesos, like 350000.";
  if (gross !== null && (Number.isNaN(gross) || gross < 0)) errors.gross_sales = "Enter an amount in pesos, like 1200000.";
  if (area !== null && (Number.isNaN(area) || area < 0)) errors.floor_area = "Enter the floor area in square meters.";
  if (staff !== null && (Number.isNaN(staff) || staff < 0 || !Number.isInteger(staff))) errors.number_of_employees = "Enter a whole number.";

  const row = {
    business_name: values.business_name,
    trade_name: values.trade_name || null,
    business_type: values.business_type,
    line_of_business: values.line_of_business || null,
    address: values.address,
    barangay: values.barangay,
    tin: values.tin || null,
    dti_sec_number: values.dti_sec_number || null,
    capital_investment: capital,
    gross_sales: gross,
    floor_area: area,
    number_of_employees: staff,
  };
  return { values, errors, row };
}

export function parseOwnerDetails(form: FormData) {
  const s = (k: string) => (typeof form.get(k) === "string" ? (form.get(k) as string).trim() : "");
  const values = {
    full_name: s("full_name"), contact_number: s("contact_number").replace(/[\s-]/g, ""),
    address: s("address"), valid_id_type: s("valid_id_type"), valid_id_number: s("valid_id_number"),
  };
  const errors: Errors = {};
  if (values.full_name.length < 2) errors.full_name = "Enter your full name.";
  if (values.contact_number && !/^(09|\+639)\d{9}$/.test(values.contact_number)) errors.contact_number = "Enter a mobile number like 09171234567.";
  if (values.valid_id_type && !(VALID_ID_TYPES as readonly string[]).includes(values.valid_id_type)) errors.valid_id_type = "Choose the ID type.";
  if (values.valid_id_type && !values.valid_id_number) errors.valid_id_number = "Enter the ID number.";
  return {
    values, errors,
    row: {
      full_name: values.full_name, contact_number: values.contact_number || null, address: values.address || null,
      valid_id_type: values.valid_id_type || null, valid_id_number: values.valid_id_number || null,
    },
  };
}
