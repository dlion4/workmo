import { useAdminState } from "../../services/stateStore";
import { WmModal } from "../shared/OverlayPrimitives";
import { RegionBadge, SectorBadge, ContractBadge, SimulatedBadge } from "../shared/Badges";
import { kes, fmtShortDate } from "../../utils/format";

interface FeedReviewModalProps {
  itemId: string;
  onClose: () => void;
}

export function FeedReviewModal({ itemId, onClose }: FeedReviewModalProps) {
  const { feedItems, publishFeedItem, rejectFeedItem } = useAdminState();
  const item = feedItems.find((i) => i.id === itemId) || feedItems[0];
  if (!item) return null;

  return (
    <WmModal
      title="Review Ingested Feed Listing"
      subtitle={`${item.sourceName} · External Ref ${item.externalRef}`}
      badge={<SimulatedBadge />}
      onClose={onClose}
      footerBetween
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--outline-danger" onClick={() => { rejectFeedItem(item.id, "Failed feed review"); onClose(); }}>
            Reject
          </button>
          <div className="d-flex gap-2">
            <button type="button" className="wm-btn wm-btn--outline" onClick={() => { publishFeedItem(item.id, true); onClose(); }}>
              Import as Draft
            </button>
            <button type="button" className="wm-btn wm-btn--success" onClick={() => { publishFeedItem(item.id, false); onClose(); }}>
              <i className="bi bi-broadcast" /> Publish Live
            </button>
          </div>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <h4 className="wm-font-display fw-bold fs-6 mb-1">{item.title}</h4>
          <div className="wm-fs-xs wm-text-secondary">{item.employerName} · {item.city}, {item.country}</div>
          <div className="d-flex flex-wrap gap-1 mt-2">
            <RegionBadge region={item.region} />
            <SectorBadge sector={item.sector} />
          </div>
        </div>
        <div className="wm-card--nested wm-kv-grid">
          <div><span className="wm-kv-label">Salary (KES)</span><span className="wm-kv-value wm-mono">{kes(item.salaryKes)}</span></div>
          <div><span className="wm-kv-label">Native Salary</span><span className="wm-kv-value wm-mono">{item.salaryNative}</span></div>
          <div><span className="wm-kv-label">Open Seats</span><span className="wm-kv-value wm-num">{item.positionsOpen}</span></div>
          <div><span className="wm-kv-label">Closing</span><span className="wm-kv-value">{fmtShortDate(item.closingDate)}</span></div>
        </div>
        <div>
          <span className="wm-kv-label mb-1">Auto-Mapped Eligible Contracts</span>
          <div className="d-flex flex-wrap gap-1">
            {item.suggestedContracts.map((c) => <ContractBadge key={c} contract={c} />)}
          </div>
        </div>
        <div className="wm-callout wm-callout--info">
          <i className="bi bi-info-circle-fill wm-text-brand" />
          {item.notes}
        </div>
      </div>
    </WmModal>
  );
}
