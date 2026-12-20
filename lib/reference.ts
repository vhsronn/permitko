// Fixed lists used by the forms.

// The 18 barangays of the City of Cabuyao, Laguna.
export const BARANGAYS = [
  "Baclaran", "Banay-Banay", "Banlic", "Barangay Dos (Poblacion)", "Barangay Tres (Poblacion)",
  "Barangay Uno (Poblacion)", "Bigaa", "Butong", "Casile", "Diezmo", "Gulod", "Mamatid",
  "Marinig", "Niugan", "Pittland", "Pulo", "Sala", "San Isidro",
] as const;

export const BUSINESS_TYPES = ["Retail", "Services", "Food", "Wholesale", "Manufacturing"] as const;

export const VALID_ID_TYPES = [
  "PhilSys National ID", "Driver's license", "Passport", "UMID", "Postal ID", "Voter's ID", "PRC ID",
] as const;
