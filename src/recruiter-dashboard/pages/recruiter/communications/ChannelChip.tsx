// src/pages/recruiter/communications/ChannelChip.tsx — channel badge shared by R-7 components
import type { CommChannel } from "../../../types/workmo";

const META: Record<CommChannel, { label: string; icon: string }> = {
  whatsapp: { label: "WhatsApp", icon: "bi-whatsapp" },
  sms: { label: "SMS", icon: "bi-chat-dots" },
  inapp: { label: "In-app", icon: "bi-bell" },
  email: { label: "Email", icon: "bi-envelope" },
  call: { label: "Call", icon: "bi-telephone" },
};

export function ChannelChip({ channel }: { channel: CommChannel }) {
  const m = META[channel];
  return (
    <span className={`wm-chan-chip wm-chan-chip--${channel}`}>
      <i className={`bi ${m.icon}`} />
      {m.label}
    </span>
  );
}

export const CHANNEL_LABEL = (c: CommChannel) => META[c].label;
