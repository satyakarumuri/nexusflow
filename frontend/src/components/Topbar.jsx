
import { Bell } from "lucide-react";

function Topbar({ activeAlertCount = 0, onAlertsClick }) {
  return (
    <header className="topbar">
      <div className="breadcrumb">
        Workspace <span>/</span> Dashboard
      </div>

      <div className="topbar-right">
        <span className="online-status">
          <span className="online-dot"></span>
          System Online
        </span>

        <button
          type="button"
          className={`notification-button ${
            activeAlertCount > 0 ? "has-notifications" : ""
          }`}
          onClick={onAlertsClick}
          aria-label={`Go to Alert Management. ${activeAlertCount} active alerts`}
          title={`${activeAlertCount} active alerts`}
        >
          <Bell size={20} />

          {activeAlertCount > 0 && (
            <span className="notification-badge">
              {activeAlertCount > 99 ? "99+" : activeAlertCount}
            </span>
          )}
        </button>

        <div className="top-avatar">R</div>
      </div>
    </header>
  );
}

export default Topbar;
