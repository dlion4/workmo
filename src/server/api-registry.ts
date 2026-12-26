/* AUTO-GENERATED API registry — maps /api/* paths to route handler modules. */

import * as m0 from "@/server/api/account/export/route";
import * as m1 from "@/server/api/account/profile/route";
import * as m2 from "@/server/api/account/requests/route";
import * as m3 from "@/server/api/account/route";
import * as m4 from "@/server/api/comms/broadcasts/route";
import * as m5 from "@/server/api/comms/messages/route";
import * as m6 from "@/server/api/comms/route";
import * as m7 from "@/server/api/comms/threads/route";
import * as m8 from "@/server/api/employers/issues/route";
import * as m9 from "@/server/api/employers/route";
import * as m10 from "@/server/api/employers/saved-search/route";
import * as m11 from "@/server/api/finance/account/deposit-sim/route";
import * as m12 from "@/server/api/finance/account/reveal/route";
import * as m13 from "@/server/api/finance/account/route";
import * as m14 from "@/server/api/finance/account/salary-redirect/route";
import * as m15 from "@/server/api/finance/account/statement/route";
import * as m16 from "@/server/api/finance/account/transfer/route";
import * as m17 from "@/server/api/finance/advances/apply/route";
import * as m18 from "@/server/api/finance/advances/auto-deduct/route";
import * as m19 from "@/server/api/finance/advances/repay/route";
import * as m20 from "@/server/api/finance/advances/restructure/route";
import * as m21 from "@/server/api/finance/advances/route";
import * as m22 from "@/server/api/finance/advances/status/route";
import * as m23 from "@/server/api/finance/alerts/route";
import * as m24 from "@/server/api/finance/deposits/retry/route";
import * as m25 from "@/server/api/finance/deposits/route";
import * as m26 from "@/server/api/finance/deposits/scheduled/route";
import * as m27 from "@/server/api/finance/journal/route";
import * as m28 from "@/server/api/finance/move/route";
import * as m29 from "@/server/api/finance/reconciliation/route";
import * as m30 from "@/server/api/finance/records/route";
import * as m31 from "@/server/api/finance/repayment/auto-collect/route";
import * as m32 from "@/server/api/finance/repayment/early/route";
import * as m33 from "@/server/api/finance/repayment/plan/route";
import * as m34 from "@/server/api/finance/repayment/restructure/route";
import * as m35 from "@/server/api/finance/repayment/route";
import * as m36 from "@/server/api/finance/route";
import * as m37 from "@/server/api/finance/wallet/goals/route";
import * as m38 from "@/server/api/finance/wallet/limits/route";
import * as m39 from "@/server/api/finance/wallet/move/route";
import * as m40 from "@/server/api/finance/wallet/p2p/route";
import * as m41 from "@/server/api/finance/wallet/route";
import * as m42 from "@/server/api/finance/wallet/scheduled/route";
import * as m43 from "@/server/api/finance/wallet/security/route";
import * as m44 from "@/server/api/health/route";
import * as m45 from "@/server/api/local-jobs/apply/route";
import * as m46 from "@/server/api/local-jobs/route";
import * as m47 from "@/server/api/settings/channels/route";
import * as m48 from "@/server/api/settings/consent/route";
import * as m49 from "@/server/api/settings/danger/route";
import * as m50 from "@/server/api/settings/export/route";
import * as m51 from "@/server/api/settings/preferences/route";
import * as m52 from "@/server/api/settings/route";
import * as m53 from "@/server/api/sos/checkin/route";
import * as m54 from "@/server/api/sos/fund/route";
import * as m55 from "@/server/api/sos/route";
import * as m56 from "@/server/api/sos/trigger/route";
import * as m57 from "@/server/api/support/faqs/route";
import * as m58 from "@/server/api/support/tickets/route";
import * as m59 from "@/server/api/timeline/events/route";
import * as m60 from "@/server/api/timeline/export/route";
import * as m61 from "@/server/api/timeline/pending/route";
import * as m62 from "@/server/api/timeline/route";

export const apiHandlers: Record<string, Record<string, unknown>> = {
  "/api/account/export": m0,
  "/api/account/profile": m1,
  "/api/account/requests": m2,
  "/api/account": m3,
  "/api/comms/broadcasts": m4,
  "/api/comms/messages": m5,
  "/api/comms": m6,
  "/api/comms/threads": m7,
  "/api/employers/issues": m8,
  "/api/employers": m9,
  "/api/employers/saved-search": m10,
  "/api/finance/account/deposit-sim": m11,
  "/api/finance/account/reveal": m12,
  "/api/finance/account": m13,
  "/api/finance/account/salary-redirect": m14,
  "/api/finance/account/statement": m15,
  "/api/finance/account/transfer": m16,
  "/api/finance/advances/apply": m17,
  "/api/finance/advances/auto-deduct": m18,
  "/api/finance/advances/repay": m19,
  "/api/finance/advances/restructure": m20,
  "/api/finance/advances": m21,
  "/api/finance/advances/status": m22,
  "/api/finance/alerts": m23,
  "/api/finance/deposits/retry": m24,
  "/api/finance/deposits": m25,
  "/api/finance/deposits/scheduled": m26,
  "/api/finance/journal": m27,
  "/api/finance/move": m28,
  "/api/finance/reconciliation": m29,
  "/api/finance/records": m30,
  "/api/finance/repayment/auto-collect": m31,
  "/api/finance/repayment/early": m32,
  "/api/finance/repayment/plan": m33,
  "/api/finance/repayment/restructure": m34,
  "/api/finance/repayment": m35,
  "/api/finance": m36,
  "/api/finance/wallet/goals": m37,
  "/api/finance/wallet/limits": m38,
  "/api/finance/wallet/move": m39,
  "/api/finance/wallet/p2p": m40,
  "/api/finance/wallet": m41,
  "/api/finance/wallet/scheduled": m42,
  "/api/finance/wallet/security": m43,
  "/api/health": m44,
  "/api/local-jobs/apply": m45,
  "/api/local-jobs": m46,
  "/api/settings/channels": m47,
  "/api/settings/consent": m48,
  "/api/settings/danger": m49,
  "/api/settings/export": m50,
  "/api/settings/preferences": m51,
  "/api/settings": m52,
  "/api/sos/checkin": m53,
  "/api/sos/fund": m54,
  "/api/sos": m55,
  "/api/sos/trigger": m56,
  "/api/support/faqs": m57,
  "/api/support/tickets": m58,
  "/api/timeline/events": m59,
  "/api/timeline/export": m60,
  "/api/timeline/pending": m61,
  "/api/timeline": m62,
};
