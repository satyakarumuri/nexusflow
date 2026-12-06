
import {
  Activity,
  Bell,
  Database,
  LayoutDashboard,
  Radio,
  Settings,
  Workflow,
  CircleHelp,
  Plus,
} from "lucide-react";

const navigationItems = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
  },
  {
    id: "workflows",
    label: "Workflows",
    icon: Workflow,
  },
  {
    id: "sensors",
    label: "Sensors",
    icon: Radio,
  },
  {
    id: "storage",
    label: "Data Storage",
    icon: Database,
  },
  {
    id: "alerts",
    label: "Alerts",
    icon: Bell,
  },
];

function Sidebar({
  onAddNode,
  activeSection = "dashboard",
  onNavigate,
}) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon">
          <Workflow size={23} />
        </div>

        <div>
          <h2>NexusFlow</h2>
          <span>IoT Automation Platform</span>
        </div>
      </div>

      <div className="workspace-label">WORKSPACE</div>

      <nav>
        {navigationItems.map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${
                activeSection === item.id ? "active" : ""
              }`}
              onClick={() => onNavigate(item.id)}
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="workspace-label builder-label">
        NODE LIBRARY
      </div>

      <div className="node-library">
        <button onClick={() => onAddNode("sensor")}>
          <Radio size={17} />
          Sensor Input
          <Plus size={15} />
        </button>

        <button onClick={() => onAddNode("processing")}>
          <Activity size={17} />
          Data Processing
          <Plus size={15} />
        </button>

        <button onClick={() => onAddNode("alert")}>
          <Bell size={17} />
          Alert Generation
          <Plus size={15} />
        </button>
      </div>

      <div className="sidebar-bottom">
        <div className="nav-item">
          <Settings size={18} />
          Settings
        </div>

        <div className="nav-item">
          <CircleHelp size={18} />
          Help Center
        </div>

        <div className="profile">
          <div className="avatar">R</div>

          <div>
            <strong>Raktima</strong>
            <span>Frontend Developer</span>
          </div>
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;
