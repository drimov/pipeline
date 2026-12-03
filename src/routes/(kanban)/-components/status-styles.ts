import type { RecordStatus } from "@/services/record.service";

export const statusRule: Record<RecordStatus, string> = {
  prospect: "border-status-prospect",
  contact: "border-status-contact",
  negotiation: "border-status-negotiation",
  won: "border-status-won",
};

export const statusDot: Record<RecordStatus, string> = {
  prospect: "bg-status-prospect",
  contact: "bg-status-contact",
  negotiation: "bg-status-negotiation",
  won: "bg-status-won",
};
