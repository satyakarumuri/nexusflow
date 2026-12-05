
import { useState, useCallback, useRef, useMemo } from "react";

import {
  Radio,
  Workflow,
  Bell,
  Gauge,
  Plus,
  Blocks,
  Zap,
  Save,
  CheckCircle,
  ShieldCheck,
  AlertCircle,
  Activity,
  Clock,
  Search,
  Play,
  Pause,
} from "lucide-react";

import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import StatCard from "../components/StatCard";
import WorkflowCanvas from "../components/WorkflowCanvas";
import WorkflowExecution from "../components/WorkflowExecution";
import LiveSensorMonitoring from "../components/LiveSensorMonitoring";
import AlertManagement from "../components/AlertManagement";

function Dashboard() {
  const addNodeFunction = useRef(null);
  const saveWorkflowFunction = useRef(null);
  const resetWorkflowFunction = useRef(null);
  const validateWorkflowFunction = useRef(null);

  const previousMonitoringStatus = useRef(false);
  const previousActiveAlerts = useRef(0);

  const [nodeCount, setNodeCount] = useState(3);
  const [edgeCount, setEdgeCount] = useState(2);

  const [workflowName, setWorkflowName] = useState(
    "Temperature Monitoring"
  );

  const [saveMessage, setSaveMessage] = useState("");
  const [workflowStatus, setWorkflowStatus] = useState("Draft");
  const [validationResult, setValidationResult] = useState(null);

  const [workflowData, setWorkflowData] = useState({
    nodes: [],
    edges: [],
  });

  const [latestSensorReading, setLatestSensorReading] = useState(null);
  const [monitoringActive, setMonitoringActive] = useState(false);

  const [alertStats, setAlertStats] = useState({
    total: 0,
    active: 0,
  });

  const [activityLog, setActivityLog] = useState([]);
  const [activitySearch, setActivitySearch] = useState("");
  const [activityFilter, setActivityFilter] = useState("all");

  // Add an entry to Recent Activity
  const logActivity = useCallback((message, category = "workflow") => {
    const newActivity = {
      id: `${Date.now()}-${Math.random()}`,
      message,
      category,
      time: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      date: new Date().toLocaleDateString(),
    };

    setActivityLog((previous) => [newActivity, ...previous].slice(0, 30));
  }, []);

  // Register functions from WorkflowCanvas
  const registerAddNode = useCallback((fn) => {
    addNodeFunction.current = fn;
  }, []);

  const registerSaveFunction = useCallback((fn) => {
    saveWorkflowFunction.current = fn;
  }, []);

  const registerResetFunction = useCallback((fn) => {
    resetWorkflowFunction.current = fn;
  }, []);

  const registerValidateFunction = useCallback((fn) => {
    validateWorkflowFunction.current = fn;
  }, []);

  const handleAddNode = (type) => {
    if (addNodeFunction.current) {
      addNodeFunction.current(type);
      setValidationResult(null);
      setWorkflowStatus("Draft");
      logActivity(`${type} node added to the workflow`, "workflow");
    } else {
      alert("Workflow canvas is still loading. Please try again.");
    }
  };

  const updateCounts = useCallback((nodes, edges) => {
    setNodeCount(nodes);
    setEdgeCount(edges);
  }, []);

  const updateWorkflowData = useCallback((nodes, edges) => {
    setWorkflowData({ nodes, edges });
  }, []);

  // Save workflow
  const handleSaveWorkflow = () => {
    if (saveWorkflowFunction.current) {
      saveWorkflowFunction.current();
      setWorkflowStatus("Saved");
      setSaveMessage("Workflow saved successfully!");
      logActivity(`"${workflowName}" workflow saved`, "workflow");

      setTimeout(() => {
        setSaveMessage("");
      }, 3000);
    } else {
      alert("Workflow canvas is not ready yet.");
    }
  };

  // Validate workflow
  const handleValidateWorkflow = () => {
    if (validateWorkflowFunction.current) {
      const result = validateWorkflowFunction.current();

      setValidationResult(result);

      if (result.valid) {
        setWorkflowStatus("Validated");
        logActivity("Workflow validation completed successfully", "workflow");
      } else {
        setWorkflowStatus("Needs Fixes");
        logActivity("Workflow validation found issues", "workflow");
      }
    } else {
      alert("Workflow validation is not ready yet.");
    }
  };

  // Create a new workflow
  const handleNewWorkflow = () => {
    const confirmNew = window.confirm(
      "Create a new workflow? Your current workflow may be replaced."
    );

    if (confirmNew && resetWorkflowFunction.current) {
      const newName = window.prompt(
        "Enter your new workflow name:",
        "Untitled Workflow"
      );

      if (newName && newName.trim()) {
        resetWorkflowFunction.current();
        setWorkflowName(newName.trim());
        setWorkflowStatus("Draft");
        setSaveMessage("");
        setValidationResult(null);
        logActivity(`New workflow "${newName.trim()}" created`, "workflow");
      }
    } else if (confirmNew) {
      alert("Workflow canvas is not ready yet.");
    }
  };

  // Receive sensor readings
  const handleTemperatureUpdate = useCallback((reading) => {
    setLatestSensorReading(reading);
  }, []);

  // Track monitoring status changes
  const handleMonitoringStatusChange = useCallback(
    (status) => {
      setMonitoringActive(status);

      if (previousMonitoringStatus.current !== status) {
        previousMonitoringStatus.current = status;

        logActivity(
          status
            ? "Live sensor monitoring started"
            : "Live sensor monitoring paused",
          "monitoring"
        );
      }
    },
    [logActivity]
  );

  // Track alert statistics
  const handleAlertStatsChange = useCallback(
    (stats) => {
      setAlertStats(stats);

      if (stats.active > previousActiveAlerts.current) {
        logActivity(
          `${stats.active - previousActiveAlerts.current} new active alert(s) detected`,
          "alerts"
        );
      }

      previousActiveAlerts.current = stats.active;
    },
    [logActivity]
  );

  // Format sensor reading safely
  const formattedReading = useMemo(() => {
    if (latestSensorReading === null || latestSensorReading === undefined) {
      return "No reading";
    }

    let value = latestSensorReading;

    if (typeof value === "object") {
      value =
        value.temperature ??
        value.value ??
        value.reading ??
        value.temperatureValue;
    }

    if (value === null || value === undefined) {
      return "No reading";
    }

    return `${value}${String(value).includes("°C") ? "" : "°C"}`;
  }, [latestSensorReading]);

  // Search and filter Recent Activity
  const filteredActivities = useMemo(() => {
    return activityLog.filter((activity) => {
      const matchesSearch = activity.message
        .toLowerCase()
        .includes(activitySearch.toLowerCase());

      const matchesFilter =
        activityFilter === "all" ||
        activity.category === activityFilter;

      return matchesSearch && matchesFilter;
    });
  }, [activityLog, activitySearch, activityFilter]);

  return (
    <div className="app-container">
      <Sidebar onAddNode={handleAddNode} />

      <main className="main-content">
        <Topbar />

        <section className="dashboard-content">
          {/* Page Heading */}
          <div className="page-heading">
            <div>
              <span className="eyebrow">OVERVIEW</span>
              <h1>Welcome to NexusFlow</h1>
              <p>
                Monitor your IoT workflows and sensor operations.
              </p>
            </div>

            <button
              className="primary-button"
              onClick={handleNewWorkflow}
            >
              <Plus size={17} />
              New Workflow
            </button>
          </div>

          {/* Dashboard Statistics */}
          <div className="stats-grid">
            <StatCard
              icon={<Radio />}
              title="Connected Sensors"
              value={monitoringActive ? "01" : "00"}
              description={
                monitoringActive
                  ? "Sensor monitoring active"
                  : "No active sensor connection"
              }
              color="blue"
            />

            <StatCard
              icon={<Workflow />}
              title="Workflow Status"
              value={workflowStatus}
              description={`${nodeCount} nodes • ${edgeCount} connections`}
              color="purple"
            />

            <StatCard
              icon={<Bell />}
              title="Total Alerts"
              value={String(alertStats.total).padStart(2, "0")}
              description={`${alertStats.active} active alerts`}
              color="orange"
            />

            <StatCard
              icon={<Gauge />}
              title="System Status"
              value={monitoringActive ? "Online" : "Offline"}
              description={
                monitoringActive
                  ? "Monitoring is running"
                  : "Monitoring is paused"
              }
              color={monitoringActive ? "green" : "orange"}
            />
          </div>

          {/* Dashboard Insights */}
          <section className="dashboard-insights">
            <div className="insights-heading">
              <div>
                <span className="eyebrow">PERFORMANCE</span>
                <h2>Dashboard Insights</h2>
                <p>A quick overview of your IoT workspace.</p>
              </div>
            </div>

            <div className="insights-grid">
              <div className="insight-card">
                <div className="insight-card-heading">
                  <div className="insight-icon purple">
                    <Workflow size={19} />
                  </div>
                  <span>Workflow Overview</span>
                </div>

                <h3>{workflowName}</h3>

                <div className="insight-details">
                  <span>{nodeCount} workflow nodes</span>
                  <span>{edgeCount} connections</span>
                </div>

                <div className="insight-status">
                  <span className="insight-status-dot" />
                  {workflowStatus}
                </div>
              </div>

              <div className="insight-card">
                <div className="insight-card-heading">
                  <div className="insight-icon blue">
                    <Activity size={19} />
                  </div>
                  <span>Monitoring Overview</span>
                </div>

                <h3>{formattedReading}</h3>
                <p className="insight-description">
                  Latest sensor reading
                </p>

                <div className="insight-status">
                  {monitoringActive ? (
                    <>
                      <Play size={14} />
                      Monitoring active
                    </>
                  ) : (
                    <>
                      <Pause size={14} />
                      Monitoring paused
                    </>
                  )}
                </div>
              </div>

              <div className="insight-card">
                <div className="insight-card-heading">
                  <div className="insight-icon orange">
                    <Bell size={19} />
                  </div>
                  <span>Alert Overview</span>
                </div>

                <h3>{alertStats.active} Active Alerts</h3>

                <div className="insight-details">
                  <span>{alertStats.total} total alerts</span>
                  <span>
                    {Math.max(alertStats.total - alertStats.active, 0)} resolved
                  </span>
                </div>

                <div className="insight-status">
                  <span className="insight-status-dot" />
                  Alert management
                </div>
              </div>
            </div>
          </section>

          {/* Workflow Builder */}
          <section className="workflow-section">
            <div className="workflow-header">
              <div>
                <h2>
                  <Blocks size={19} />
                  Visual Workflow Builder
                </h2>

                <p>
                  Create and connect your IoT automation nodes.
                </p>
              </div>

              <div className="workflow-actions">
                <span className="draft-label">
                  ● {workflowStatus}
                </span>

                <button
                  className="validate-button"
                  onClick={handleValidateWorkflow}
                >
                  <ShieldCheck size={16} />
                  Validate Workflow
                </button>

                <button
                  className="save-button"
                  onClick={handleSaveWorkflow}
                >
                  <Save size={15} />
                  Save Workflow
                </button>
              </div>
            </div>

            <div className="canvas-toolbar">
              <div>
                <strong>{workflowName}</strong>
                <span> / Main workflow</span>
              </div>

              <span className="canvas-hint">
                Drag nodes and connect their handles
              </span>
            </div>

            <WorkflowCanvas
              registerAddNode={registerAddNode}
              registerSaveFunction={registerSaveFunction}
              registerResetFunction={registerResetFunction}
              registerValidateFunction={registerValidateFunction}
              onCountsChange={updateCounts}
              onWorkflowDataChange={updateWorkflowData}
            />

            <div className="canvas-footer">
              <span>{nodeCount} Nodes</span>
              <span>{edgeCount} Connections</span>

              <span>
                <Zap size={14} />
                Visual editor ready
              </span>
            </div>

            {saveMessage && (
              <div className="save-message">
                <CheckCircle size={16} />
                {saveMessage}
              </div>
            )}

            {validationResult && (
              <div
                className={`validation-result ${
                  validationResult.valid
                    ? "validation-success"
                    : "validation-error"
                }`}
              >
                {validationResult.valid ? (
                  <>
                    <div className="validation-title">
                      <CheckCircle size={18} />
                      Workflow validation successful!
                    </div>

                    <p>
                      All required workflow stages and connections
                      are correctly configured.
                    </p>
                  </>
                ) : (
                  <>
                    <div className="validation-title">
                      <AlertCircle size={18} />
                      Workflow validation failed
                    </div>

                    <p>Please fix the following issues:</p>

                    <ul>
                      {validationResult.errors.map((error, index) => (
                        <li key={index}>{error}</li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            )}
          </section>

          {/* Workflow Execution */}
          <WorkflowExecution
            nodes={workflowData.nodes}
            edges={workflowData.edges}
          />

          {/* Live Sensor Monitoring */}
          <LiveSensorMonitoring
            onTemperatureUpdate={handleTemperatureUpdate}
            onMonitoringStatusChange={handleMonitoringStatusChange}
          />

          {/* Alert Management */}
          <AlertManagement
            sensorReading={latestSensorReading}
            onAlertStatsChange={handleAlertStatsChange}
          />

          {/* Recent Activity */}
          <section className="recent-activity-section">
            <div className="recent-activity-header">
              <div>
                <span className="eyebrow">WORKSPACE HISTORY</span>
                <h2>
                  <Clock size={19} />
                  Recent Activity
                </h2>
                <p>Keep track of important workspace events.</p>
              </div>

              <span className="activity-count">
                {activityLog.length} activities
              </span>
            </div>

            <div className="activity-controls">
              <div className="activity-search">
                <Search size={17} />
                <input
                  type="text"
                  placeholder="Search activities..."
                  value={activitySearch}
                  onChange={(event) =>
                    setActivitySearch(event.target.value)
                  }
                />
              </div>

              <select
                value={activityFilter}
                onChange={(event) => setActivityFilter(event.target.value)}
                aria-label="Filter activities"
              >
                <option value="all">All activities</option>
                <option value="workflow">Workflow</option>
                <option value="monitoring">Monitoring</option>
                <option value="alerts">Alerts</option>
              </select>
            </div>

            <div className="activity-list">
              {filteredActivities.length > 0 ? (
                filteredActivities.map((activity) => (
                  <div className="activity-item" key={activity.id}>
                    <div className={`activity-icon ${activity.category}`}>
                      {activity.category === "monitoring" ? (
                        <Activity size={17} />
                      ) : activity.category === "alerts" ? (
                        <Bell size={17} />
                      ) : (
                        <Workflow size={17} />
                      )}
                    </div>

                    <div className="activity-info">
                      <strong>{activity.message}</strong>
                      <span>
                        {activity.category.charAt(0).toUpperCase() +
                          activity.category.slice(1)}
                      </span>
                    </div>

                    <time>{activity.time}</time>
                  </div>
                ))
              ) : (
                <div className="activity-empty">
                  <Clock size={25} />
                  <strong>No activities found</strong>
                  <p>
                    Workflow, monitoring and alert events will appear here.
                  </p>
                </div>
              )}
            </div>
          </section>
        </section>
      </main>
    </div>
  );
}

export default Dashboard;
