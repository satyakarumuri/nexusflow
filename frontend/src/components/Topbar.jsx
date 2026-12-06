
import { Bell } from "lucide-react";

function Topbar({
  activeAlertCount = 0,
  onAlertsClick,
  hasUnreadNotification = false,
}) {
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
            hasUnreadNotification ? "has-notifications" : ""
          }`}
          onClick={onAlertsClick}
          aria-label={
            hasUnreadNotification
              ? `View alerts. ${activeAlertCount} active alerts. New notification.`
              : "View alerts"
          }
          title={
            hasUnreadNotification
              ? "You have a new alert"
              : "View alerts"
          }
        >
          <Bell size={19} />

          {hasUnreadNotification && (
            <span className="notification-dot"></span>
          )}
        </button>

        <div className="top-avatar">R</div>
      </div>
    </header>
  );
}

export default Topbar;
