// Made-up sample data for the preview screens. None of it is in the database.

export const FEES = [
  { name: "Mayor's permit fee", basis: "Fixed", amount: 1500 },
  { name: "Business tax", basis: "1% of ₱850,000.00 gross sales", amount: 8500 },
  { name: "Garbage fee", basis: "Fixed", amount: 300 },
  { name: "Sanitary inspection fee", basis: "Fixed", amount: 200 },
  { name: "Barangay clearance fee", basis: "Fixed", amount: 500 },
  { name: "Fire safety inspection fee", basis: "15% of the fees above", amount: 1650 },
];
export const FEE_TOTAL = FEES.reduce((s, f) => s + f.amount, 0);

export const APPS = [
  { no: "BPLO-2026-00012", business: "Nena's Sari-Sari Store", type: "Retail", barangay: "Banay-Banay", owner: "Elena Mercado", kind: "Renewal", status: "for_payment", amount: FEE_TOTAL },
  { no: "BPLO-2026-00014", business: "Kusina ni Mang Ben", type: "Food", barangay: "Pulo", owner: "Benjamin Ramos", kind: "New", status: "for_payment", amount: 6480 },
  { no: "BPLO-2026-00016", business: "Gulod Auto Parts", type: "Wholesale", barangay: "Gulod", owner: "Teresa Aquino", kind: "Renewal", status: "for_payment", amount: 18235 },
  { no: "BPLO-2026-00018", business: "Cabuyao Print Hub", type: "Services", barangay: "Mamatid", owner: "Andrea Villanueva", kind: "New", status: "submitted", amount: 0 },
];

export const PERMITS = [
  { no: "BP-2026-00031", business: "Mercado Laundry Hub", type: "Services", barangay: "Banay-Banay", owner: "Elena Mercado", released: "Dec 10, 2026", valid: "Dec 31, 2026", active: true },
  { no: "BP-2026-00030", business: "Sala Hardware Supply", type: "Retail", barangay: "Sala", owner: "Ricardo Dela Paz", released: "Dec 9, 2026", valid: "Dec 31, 2026", active: true },
  { no: "BP-2026-00027", business: "Marinig Water Refilling Station", type: "Services", barangay: "Marinig", owner: "Josefina Bautista", released: "Dec 7, 2026", valid: "Dec 31, 2026", active: true },
  { no: "BP-2026-00024", business: "Niugan Bakeshop", type: "Food", barangay: "Niugan", owner: "Carlo Mendoza", released: "Dec 4, 2026", valid: "Dec 31, 2026", active: true },
  { no: "BP-2025-00412", business: "Nena's Sari-Sari Store", type: "Retail", barangay: "Banay-Banay", owner: "Elena Mercado", released: "Jan 14, 2025", valid: "Dec 31, 2025", active: false },
];

export const OFFICES = ["Zoning", "Fire (BFP)", "Sanitary / Health", "Barangay"];
