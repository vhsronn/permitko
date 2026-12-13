// Server-side checks for the sign-in and registration forms.

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PH_MOBILE = /^(09|\+639)\d{9}$/;

export type FieldErrors = Partial<Record<"fullName" | "email" | "contactNumber" | "password" | "confirmPassword", string>>;

export function validateRegistration(input: {
  fullName: string; email: string; contactNumber: string; password: string; confirmPassword: string;
}): FieldErrors {
  const errors: FieldErrors = {};
  if (input.fullName.trim().length < 2) errors.fullName = "Enter your full name.";
  if (!EMAIL.test(input.email)) errors.email = "Enter a valid email address, like name@example.com.";
  if (input.contactNumber && !PH_MOBILE.test(input.contactNumber.replace(/[\s-]/g, "")))
    errors.contactNumber = "Enter a mobile number like 09171234567.";
  if (input.password.length < 8) errors.password = "Use at least 8 characters.";
  else if (!/[A-Za-z]/.test(input.password) || !/\d/.test(input.password))
    errors.password = "Use at least one letter and one number.";
  if (input.confirmPassword !== input.password) errors.confirmPassword = "The passwords do not match.";
  return errors;
}

export function validateSignIn(input: { email: string; password: string }): FieldErrors {
  const errors: FieldErrors = {};
  if (!EMAIL.test(input.email)) errors.email = "Enter the email address you registered with.";
  if (!input.password) errors.password = "Enter your password.";
  return errors;
}

// Only allow redirects to pages inside PermitKo.
export function safeNext(next: unknown): string | null {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : null;
}
