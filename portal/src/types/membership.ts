export type MembershipType = "ordinary" | "professional";

export type Gender = "female" | "male" | "non_binary" | "prefer_not_to_say";

export interface MembershipApplicationPayload {
  preferredLanguage: "zh" | "en";
  nameChinese: string;
  nameEnglish: string;
  gender: Gender;
  dateOfBirth: string;
  contactNumber: string;
  email: string;
  residentialAddress: string;
  mailingAddress: string;
  membershipType: MembershipType;
  professionalBackground: string;
  declarationAccepted: true;
  declarationVersion: "2026-09-13";
  signedAt: string;
  website: string;
}

export interface MembershipSubmissionResult {
  applicationId: string;
  referenceNumber: string;
  submittedAt: string;
}

export const applicationStatuses = ["submitted", "under_review", "approved", "rejected", "withdrawn"] as const;

export interface MembershipApplicationSummary {
  id: string;
  reference_number: string;
  name_chinese: string | null;
  name_english: string;
  membership_type: MembershipType;
  status: (typeof applicationStatuses)[number];
  payment_status: "pending" | "proof_submitted" | "confirmed" | "waived";
  submitted_at: string;
}

export interface MembershipApplicationDetails {
  preferred_language: "zh" | "en";
  gender: Gender;
  date_of_birth: string;
  contact_number: string;
  email: string;
  residential_address: string;
  mailing_address: string;
  professional_background: string | null;
  declaration_accepted: boolean;
  declaration_version: string;
  signed_at: string;
  signature_storage_path: string;
  payment_reference: string | null;
  payment_receipt_storage_path: string | null;
  reviewed_at: string | null;
  approved_at: string | null;
}
