
import {
  useState,
  useCallback,
  useRef,
  useMemo,
  useEffect,
} from "react";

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
  FolderOpen,
  Trash2,
  Calendar,
  Download,
  Upload,
  Copy,
  History,
  RotateCcw,
  X,
} from "lucide-react";

import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import StatCard from "../components/StatCard";

import WorkflowCanvas, {
  initialNodes,
  initialEdges,
} from "../components/WorkflowCanvas";

import WorkflowExecution from "../components/WorkflowExecution";
import LiveSensorMonitoring from "../components/LiveSensorMonitoring";
import AlertManagement from "../components/AlertManagement";

import {
  getWorkflows,
  createWorkflow,
  duplicateWorkflow,
  updateWorkflow,
  deleteWorkflow,
  migrateLegacyWorkflow,
  exportWorkflowData,
  importWorkflowData,
  getWorkflowVersions,
  createWorkflowVersion,
  restoreWorkflowVersion,
} from "../utils/workflowStorage";

import {
  getWorkflowTemplates,
  createTemplateData,
} from "../utils/workflowTemplates";

function initializeWorkflows() {
  let savedWorkflows = migrateLegacyWorkflow();

  if (savedWorkflows.length === 0) {
    const starterWorkflow = createWorkflow(
      "Temperature Monitoring",
      initialNodes,
      initialEdges
    );

    if (starterWorkflow) {
      savedWorkflows = [starterWorkflow];
    }
  }

  return savedWorkflows;
}

function Dashboard() {
  const addNodeFunction = useRef(null);
  const saveWorkflowFunction = useRef(null);
  const resetWorkflowFunction = useRef(null);
  const validateWorkflowFunction = useRef(null);

  const previousMonitoringStatus = useRef(false);

  // Tracks the previous active alert count.
  const previousActiveAlerts = useRef(0);

  // Prevents existing alerts on initial load from triggering a notification.
  const alertStatsInitialized = useRef(false);

  const [workflows, setWorkflows] = useState(
    initializeWorkflows
  );

  const [activeWorkflowId, setActiveWorkflowId] = useState(
    () => getWorkflows()[0]?.id || null
  );

  // Forces canvas reload after version restoration.
  const [workflowReloadKey, setWorkflowReloadKey] = useState(0);

  // Workspace sidebar navigation.
  const [activeSection, setActiveSection] = useState("dashboard");

  // Alert section highlight animation.
  const [highlightAlerts, setHighlightAlerts] = useState(false);
  const highlightTimeoutRef = useRef(null);

  // Unread notification state for the topbar bell.
  const [hasUnreadNotification, setHasUnreadNotification] =
    useState(false);

  // Navigate to a workspace section.
  const handleNavigate = useCallback((sectionId) => {
    setActiveSection(sectionId);

    const section = document.getElementById(
      `section-${sectionId}`
    );

    if (section) {
      section.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  }, []);

  // Handle notification bell click.
  const handleAlertBellClick = useCallback(() => {
    // Clear the unread indicator immediately.
    setHasUnreadNotification(false);

    // Navigate to Alert Management.
    handleNavigate("alerts");

    // Restart the alert section highlight animation.
    setHighlightAlerts(false);

    if (highlightTimeoutRef.current) {
      window.clearTimeout(highlightTimeoutRef.current);
    }

    window.requestAnimationFrame(() => {
      setHighlightAlerts(true);

      highlightTimeoutRef.current = window.setTimeout(() => {
        setHighlightAlerts(false);
        highlightTimeoutRef.current = null;
      }, 2200);
    });
  }, [handleNavigate]);

  // Called when AlertManagement creates a new alert.
  const handleNewAlert = useCallback(() => {
    setHasUnreadNotification(true);
  }, []);

  // Clean up highlight timer.
  useEffect(() => {
    return () => {
      if (highlightTimeoutRef.current) {
        window.clearTimeout(highlightTimeoutRef.current);
      }
    };
  }, []);

  // Version History state.
  const [historyWorkflowId, setHistoryWorkflowId] = useState(null);
  const [workflowVersions, setWorkflowVersions] = useState([]);

  const [nodeCount, setNodeCount] = useState(3);
  const [edgeCount, setEdgeCount] = useState(2);

  const [workflowName, setWorkflowName] = useState(
    "Temperature Monitoring"
  );

  const [saveMessage, setSaveMessage] = useState("");
  const [workflowStatus, setWorkflowStatus] = useState("Draft");
  const [validationResult, setValidationResult] = useState(null);

  const [workflowData, setWorkflowData] = useState({
    nodes: initialNodes,
    edges: initialEdges,
  });

  const [workflowSearch, setWorkflowSearch] = useState("");
  const [workflowFilter, setWorkflowFilter] = useState("all");

  const [showTemplates, setShowTemplates] = useState(false);
  const [templateSearch, setTemplateSearch] = useState("");

  const [latestSensorReading, setLatestSensorReading] = useState(null);
  const [monitoringActive, setMonitoringActive] = useState(false);

  const [alertStats, setAlertStats] = useState({
    total: 0,
    active: 0,
  });

  const [activityLog, setActivityLog] = useState([]);
  const [activitySearch, setActivitySearch] = useState("");
  const [activityFilter, setActivityFilter] = useState("all");

  const importFileInput = useRef(null);

  // Find currently selected workflow.
  const activeWorkflow = useMemo(
    () =>
      workflows.find(
        (workflow) => workflow.id === activeWorkflowId
      ) || null,
    [workflows, activeWorkflowId]
  );

  // Add an entry to Recent Activity.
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

    setActivityLog((previous) =>
      [newActivity, ...previous].slice(0, 30)
    );
  }, []);

  // Register functions from WorkflowCanvas.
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

  // Refresh workflows from local storage.
  const refreshWorkflows = useCallback(() => {
    setWorkflows(getWorkflows());
  }, []);

  // Save current canvas data into active workflow.
  const persistCurrentWorkflow = useCallback(
    (status = workflowStatus) => {
      if (!activeWorkflowId || !saveWorkflowFunction.current) {
        return false;
      }

      const currentData = saveWorkflowFunction.current();

      if (
        !currentData ||
        !Array.isArray(currentData.nodes) ||
        !Array.isArray(currentData.edges)
      ) {
        return false;
      }

      const saved = updateWorkflow(activeWorkflowId, {
        nodes: currentData.nodes,
        edges: currentData.edges,
        status,
      });

      if (saved) {
        setWorkflows(getWorkflows());
      }

      return saved;
    },
    [activeWorkflowId, workflowStatus]
  );

  // Load selected workflow details into Dashboard.
  useEffect(() => {
    if (!activeWorkflow) return;

    setWorkflowName(activeWorkflow.name);
    setWorkflowStatus(activeWorkflow.status || "Draft");

    setWorkflowData({
      nodes: activeWorkflow.nodes || [],
      edges: activeWorkflow.edges || [],
    });

    setNodeCount(activeWorkflow.nodes?.length || 0);
    setEdgeCount(activeWorkflow.edges?.length || 0);

    setValidationResult(null);
    setSaveMessage("");
  }, [activeWorkflow, workflowReloadKey]);

  // Search and filter saved workflows.
  const filteredWorkflows = useMemo(() => {
    return workflows.filter((workflow) => {
      const matchesSearch = workflow.name
        .toLowerCase()
        .includes(workflowSearch.toLowerCase());

      const matchesFilter =
        workflowFilter === "all" ||
        workflow.status === workflowFilter;

      return matchesSearch && matchesFilter;
    });
  }, [workflows, workflowSearch, workflowFilter]);

  // Search available workflow templates.
  const filteredTemplates = useMemo(() => {
    const search = templateSearch.trim().toLowerCase();

    return getWorkflowTemplates().filter((template) => {
      return (
        template.name.toLowerCase().includes(search) ||
        template.description.toLowerCase().includes(search) ||
        template.category.toLowerCase().includes(search)
      );
    });
  }, [templateSearch]);

  // Add node.
  const handleAddNode = (type) => {
    if (addNodeFunction.current) {
      addNodeFunction.current(type);
      setValidationResult(null);
      setWorkflowStatus("Draft");

      logActivity(
        `${type} node added to "${workflowName}"`,
        "workflow"
      );
    } else {
      alert("Workflow canvas is still loading. Please try again.");
    }
  };

  // Update counts.
  const updateCounts = useCallback((nodes, edges) => {
    setNodeCount(nodes);
    setEdgeCount(edges);
  }, []);

  // Receive workflow data.
  const updateWorkflowData = useCallback((nodes, edges) => {
    setWorkflowData({ nodes, edges });
  }, []);

  // Save workflow and create version snapshot.
  const handleSaveWorkflow = () => {
    const saved = persistCurrentWorkflow("Saved");

    if (!saved) {
      alert("Unable to save workflow. Please try again.");
      return;
    }

    setWorkflowStatus("Saved");

    const versionResult = createWorkflowVersion(activeWorkflowId);

    if (versionResult?.success) {
      setSaveMessage(
        "Workflow saved and version history updated!"
      );

      if (historyWorkflowId === activeWorkflowId) {
        setWorkflowVersions(
          getWorkflowVersions(activeWorkflowId)
        );
      }
    } else {
      setSaveMessage(
        "Workflow saved, but version history could not be updated."
      );
    }

    logActivity(
      `"${workflowName}" workflow saved`,
      "workflow"
    );

    setTimeout(() => {
      setSaveMessage("");
    }, 4000);
  };

  // Open Version History.
  const handleViewHistory = (workflow) => {
    if (workflow.id === activeWorkflowId) {
      const saved = persistCurrentWorkflow();

      if (!saved) {
        alert(
          "Unable to update the current workflow before opening history."
        );
        return;
      }
    }

    const versions = getWorkflowVersions(workflow.id);

    setWorkflowVersions(versions);
    setHistoryWorkflowId(workflow.id);

    logActivity(
      `Version history opened for "${workflow.name}"`,
      "workflow"
    );
  };

  // Close Version History.
  const handleCloseHistory = () => {
    setHistoryWorkflowId(null);
    setWorkflowVersions([]);
  };

  // Restore a previous workflow version.
  const handleRestoreWorkflowVersion = (version) => {
    const historyWorkflow = getWorkflows().find(
      (workflow) => workflow.id === historyWorkflowId
    );

    if (!historyWorkflow) {
      alert("Workflow could not be found.");
      return;
    }

    const confirmed = window.confirm(
      `Restore this saved version of "${historyWorkflow.name}"?\n\nYour current workflow will first be preserved in version history.`
    );

    if (!confirmed) return;

    const result = restoreWorkflowVersion(
      historyWorkflowId,
      version.id
    );

    if (!result?.success) {
      alert(
        result?.message || "Unable to restore this workflow version."
      );
      return;
    }

    const updatedWorkflows = getWorkflows();

    setWorkflows(updatedWorkflows);
    setActiveWorkflowId(historyWorkflowId);
    setWorkflowReloadKey((current) => current + 1);

    setWorkflowVersions(
      getWorkflowVersions(historyWorkflowId)
    );

    setValidationResult(null);
    setSaveMessage("Workflow version restored successfully!");

    logActivity(
      `Version restored for "${historyWorkflow.name}"`,
      "workflow"
    );
  };

  // Validate workflow.
  const handleValidateWorkflow = () => {
    if (!validateWorkflowFunction.current) {
      alert("Workflow validation is not ready yet.");
      return;
    }

    const result = validateWorkflowFunction.current();

    setValidationResult(result);

    const nextStatus = result.valid ? "Validated" : "Needs Fixes";

    setWorkflowStatus(nextStatus);

    if (activeWorkflowId && saveWorkflowFunction.current) {
      const currentData = saveWorkflowFunction.current();

      updateWorkflow(activeWorkflowId, {
        ...currentData,
        status: nextStatus,
      });

      refreshWorkflows();
    }

    if (result.valid) {
      logActivity(
        `"${workflowName}" validation completed successfully`,
        "workflow"
      );
    } else {
      logActivity(
        `"${workflowName}" validation found issues`,
        "workflow"
      );
    }
  };

  // Create a new workflow.
  const handleNewWorkflow = () => {
    const newName = window.prompt(
      "Enter your new workflow name:",
      "Untitled Workflow"
    );

    if (!newName || !newName.trim()) return;

    persistCurrentWorkflow();

    const newWorkflow = createWorkflow(
      newName.trim(),
      [],
      []
    );

    if (!newWorkflow) {
      alert("Unable to create workflow. Please try again.");
      return;
    }

    refreshWorkflows();
    setActiveWorkflowId(newWorkflow.id);
    setWorkflowStatus("Draft");
    setValidationResult(null);
    setSaveMessage("");

    logActivity(
      `New workflow "${newName.trim()}" created`,
      "workflow"
    );
  };

  // Duplicate an existing workflow.
  const handleDuplicateWorkflow = (workflow) => {
    persistCurrentWorkflow();

    const duplicatedWorkflow = duplicateWorkflow(
      workflow.id
    );

    if (!duplicatedWorkflow) {
      window.alert(
        "Unable to duplicate workflow. Please try again."
      );
      return;
    }

    setWorkflows(getWorkflows());
    setActiveWorkflowId(duplicatedWorkflow.id);

    setWorkflowStatus("Draft");
    setValidationResult(null);
    setSaveMessage("");

    logActivity(
      `"${workflow.name}" duplicated successfully`,
      "workflow"
    );
  };

  // Create workflow from template.
  const handleCreateFromTemplate = (template) => {
    const templateData = createTemplateData(template.id);

    if (!templateData) {
      alert("Unable to load this template. Please try again.");
      return;
    }

    persistCurrentWorkflow();

    const newWorkflow = createWorkflow(
      template.name,
      templateData.nodes,
      templateData.edges
    );

    if (!newWorkflow) {
      alert("Unable to create workflow from this template.");
      return;
    }

    refreshWorkflows();
    setActiveWorkflowId(newWorkflow.id);
    setWorkflowStatus("Draft");
    setValidationResult(null);
    setSaveMessage("");
    setShowTemplates(false);
    setTemplateSearch("");

    logActivity(
      `Workflow "${template.name}" created from template`,
      "workflow"
    );
  };

  // Export workflow as JSON.
  const handleExportWorkflow = (workflow) => {
    try {
      if (workflow.id === activeWorkflowId) {
        persistCurrentWorkflow();

        const latestWorkflow = getWorkflows().find(
          (item) => item.id === workflow.id
        );

        if (latestWorkflow) {
          workflow = latestWorkflow;
        }
      }

      const exportData = exportWorkflowData(workflow);

      const blob = new Blob(
        [JSON.stringify(exportData, null, 2)],
        { type: "application/json" }
      );

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      const safeName = workflow.name
        .trim()
        .replace(/[^a-z0-9-_]/gi, "-")
        .toLowerCase();

      link.href = url;
      link.download = `${safeName || "workflow"}.json`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 1000);

      logActivity(
        `"${workflow.name}" exported as JSON`,
        "workflow"
      );

      setSaveMessage(`"${workflow.name}" exported successfully.`);
    } catch (error) {
      console.error("Workflow export failed:", error);
      setSaveMessage("Unable to export workflow.");
    }
  };

  // Import workflow from JSON.
  const handleImportWorkflow = async (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    try {
      if (!file.name.toLowerCase().endsWith(".json")) {
        throw new Error("Please select a JSON file.");
      }

      const fileText = await file.text();
      const importedData = JSON.parse(fileText);

      persistCurrentWorkflow();

      const result = importWorkflowData(importedData);

      if (!result.success) {
        throw new Error(result.message || "Invalid workflow file.");
      }

      setWorkflows(getWorkflows());
      setActiveWorkflowId(result.workflow.id);
      setWorkflowStatus("Draft");
      setValidationResult(null);
      setSaveMessage(result.message);

      setWorkflowSearch("");
      setWorkflowFilter("all");

      logActivity(
        `"${result.workflow.name}" imported successfully`,
        "workflow"
      );
    } catch (error) {
      console.error("Workflow import failed:", error);

      setSaveMessage(
        error.message || "Unable to import workflow."
      );

      window.alert(
        error.message || "Unable to import workflow."
      );
    } finally {
      event.target.value = "";
    }
  };

  // Open an existing workflow.
  const handleOpenWorkflow = (workflow) => {
    if (workflow.id === activeWorkflowId) {
      logActivity(
        `"${workflow.name}" is already open`,
        "workflow"
      );
      return;
    }

    persistCurrentWorkflow();

    setActiveWorkflowId(workflow.id);
    setValidationResult(null);
    setSaveMessage("");

    logActivity(
      `"${workflow.name}" workflow opened`,
      "workflow"
    );
  };

  // Delete a workflow.
  const handleDeleteWorkflow = (workflow) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${workflow.name}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    const deleted = deleteWorkflow(workflow.id);

    if (!deleted) {
      alert("Unable to delete workflow.");
      return;
    }

    const remainingWorkflows = getWorkflows();

    if (remainingWorkflows.length === 0) {
      const replacement = createWorkflow(
        "Untitled Workflow",
        [],
        []
      );

      if (replacement) {
        remainingWorkflows.push(replacement);
      }
    }

    setWorkflows(remainingWorkflows);

    if (workflow.id === historyWorkflowId) {
      handleCloseHistory();
    }

    if (workflow.id === activeWorkflowId) {
      const nextWorkflow = remainingWorkflows[0];
      setActiveWorkflowId(nextWorkflow?.id || null);
    }

    logActivity(
      `"${workflow.name}" workflow deleted`,
      "workflow"
    );
  };

  // Receive sensor readings.
  const handleTemperatureUpdate = useCallback((reading) => {
    setLatestSensorReading(reading);
  }, []);

  // Track monitoring status.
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

  // Track alert statistics and detect newly generated alerts.
  const handleAlertStatsChange = useCallback(
    (stats) => {
      setAlertStats(stats);

      // First callback only initializes the previous alert count.
      // This prevents old alerts from appearing as new notifications.
      if (!alertStatsInitialized.current) {
        alertStatsInitialized.current = true;
        previousActiveAlerts.current = stats.active;
        return;
      }

      // A higher active alert count means a new alert was detected.
      if (stats.active > previousActiveAlerts.current) {
        const newAlertCount =
          stats.active - previousActiveAlerts.current;

        // Show the unread notification dot.
        setHasUnreadNotification(true);

        logActivity(
          `${newAlertCount} new active alert(s) detected`,
          "alerts"
        );
      }

      // Update the previous active alert count.
      previousActiveAlerts.current = stats.active;
    },
    [logActivity]
  );

  // Format sensor reading safely.
  const formattedReading = useMemo(() => {
    if (
      latestSensorReading === null ||
      latestSensorReading === undefined
    ) {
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

  // Search and filter Recent Activity.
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
      <Sidebar
        onAddNode={handleAddNode}
        activeSection={activeSection}
        onNavigate={handleNavigate}
      />

      <main className="main-content">
        <Topbar
          activeAlertCount={alertStats.active}
          hasUnreadNotification={hasUnreadNotification}
          onAlertsClick={handleAlertBellClick}
        />

        <section
          className="dashboard-content"
          id="section-dashboard"
        >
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

          {/* Workflow Library / Data Storage */}
          <section
            className="workflow-library-section"
            id="section-storage"
          >
            <div className="library-heading">
              <div>
                <span className="eyebrow">YOUR WORKSPACE</span>
                <h2>
                  <FolderOpen size={20} />
                  Workflow Library
                </h2>
                <p>
                  Create, organize and manage your saved workflows.
                </p>
              </div>

              <span className="library-count">
                {workflows.length}{" "}
                {workflows.length === 1 ? "workflow" : "workflows"}
              </span>
            </div>

            <div className="library-controls">
              <div className="library-search">
                <Search size={17} />
                <input
                  type="text"
                  placeholder="Search workflows..."
                  value={workflowSearch}
                  onChange={(event) =>
                    setWorkflowSearch(event.target.value)
                  }
                />
              </div>

              <select
                value={workflowFilter}
                onChange={(event) =>
                  setWorkflowFilter(event.target.value)
                }
                aria-label="Filter workflows by status"
              >
                <option value="all">All statuses</option>
                <option value="Draft">Draft</option>
                <option value="Saved">Saved</option>
                <option value="Validated">Validated</option>
                <option value="Needs Fixes">Needs Fixes</option>
              </select>

              <button
                className="library-create-button"
                onClick={handleNewWorkflow}
              >
                <Plus size={16} />
                Create Workflow
              </button>

              <label className="library-import-button">
                <Upload size={16} />
                Import Workflow

                <input
                  ref={importFileInput}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleImportWorkflow}
                  hidden
                />
              </label>
            </div>

            {/* Template Gallery Toolbar */}
            <div className="template-gallery-toolbar">
              <div>
                <strong>Start faster with a template</strong>
                <p>
                  Choose a preconfigured IoT workflow and customize it in the visual builder.
                </p>
              </div>

              <button
                type="button"
                className="template-toggle-button"
                onClick={() =>
                  setShowTemplates((current) => !current)
                }
                aria-expanded={showTemplates}
              >
                <Blocks size={16} />
                {showTemplates ? "Hide Templates" : "Browse Templates"}
              </button>
            </div>

            {/* Template Gallery */}
            {showTemplates && (
              <div className="template-gallery">
                <div className="template-gallery-heading">
                  <div>
                    <span className="eyebrow">TEMPLATE LIBRARY</span>
                    <h3>Choose a workflow template</h3>
                    <p>
                      Each selection creates a new workflow. Your existing workflows stay unchanged.
                    </p>
                  </div>

                  <div className="template-search">
                    <Search size={16} />
                    <input
                      type="search"
                      placeholder="Search templates..."
                      value={templateSearch}
                      onChange={(event) =>
                        setTemplateSearch(event.target.value)
                      }
                      aria-label="Search workflow templates"
                    />
                  </div>
                </div>

                <div className="template-card-grid">
                  {filteredTemplates.length > 0 ? (
                    filteredTemplates.map((template) => (
                      <article
                        className="template-card"
                        key={template.id}
                      >
                        <div className="template-card-top">
                          <div className="template-card-icon">
                            <Workflow size={20} />
                          </div>

                          <span className="template-category">
                            {template.category}
                          </span>
                        </div>

                        <h4>{template.name}</h4>
                        <p>{template.description}</p>

                        <div className="template-node-summary">
                          <span>3 nodes</span>
                          <span>2 connections</span>
                        </div>

                        <button
                          type="button"
                          className="template-use-button"
                          onClick={() =>
                            handleCreateFromTemplate(template)
                          }
                        >
                          <Plus size={15} />
                          Use Template
                        </button>
                      </article>
                    ))
                  ) : (
                    <div className="template-empty">
                      <Search size={22} />
                      <strong>No templates found</strong>
                      <p>
                        Try a different template name or category.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Saved Workflow Cards */}
            <div className="workflow-library-grid">
              {filteredWorkflows.length > 0 ? (
                filteredWorkflows.map((workflow) => (
                  <article
                    className={`workflow-library-card ${
                      workflow.id === activeWorkflowId
                        ? "selected-workflow-card"
                        : ""
                    }`}
                    key={workflow.id}
                  >
                    <div className="workflow-card-top">
                      <div className="workflow-card-icon">
                        <Workflow size={20} />
                      </div>

                      <span
                        className={`workflow-status-badge ${workflow.status
                          ?.toLowerCase()
                          .replace(/\s+/g, "-")}`}
                      >
                        {workflow.status || "Draft"}
                      </span>
                    </div>

                    <h3>{workflow.name}</h3>

                    <div className="workflow-card-details">
                      <span>
                        <Blocks size={14} />
                        {workflow.nodes?.length || 0} nodes
                      </span>

                      <span>
                        <Zap size={14} />
                        {workflow.edges?.length || 0} connections
                      </span>
                    </div>

                    <div className="workflow-card-date">
                      <Calendar size={14} />
                      Updated{" "}
                      {workflow.updatedAt
                        ? new Date(
                            workflow.updatedAt
                          ).toLocaleDateString()
                        : "Recently"}
                    </div>

                    <div className="workflow-card-actions">
                      <button
                        className="workflow-open-button"
                        onClick={() =>
                          handleOpenWorkflow(workflow)
                        }
                      >
                        <FolderOpen size={15} />
                        {workflow.id === activeWorkflowId
                          ? "Currently Open"
                          : "Open Workflow"}
                      </button>

                      <button
                        type="button"
                        className="workflow-duplicate-button"
                        onClick={() =>
                          handleDuplicateWorkflow(workflow)
                        }
                        title={`Duplicate ${workflow.name}`}
                        aria-label={`Duplicate ${workflow.name}`}
                      >
                        <Copy size={16} />
                      </button>

                      <button
                        type="button"
                        className="workflow-export-button"
                        onClick={() =>
                          handleViewHistory(workflow)
                        }
                        title={`View version history of ${workflow.name}`}
                        aria-label={`View version history of ${workflow.name}`}
                      >
                        <History size={16} />
                      </button>

                      <button
                        type="button"
                        className="workflow-export-button"
                        onClick={() =>
                          handleExportWorkflow(workflow)
                        }
                        title={`Export ${workflow.name}`}
                        aria-label={`Export ${workflow.name}`}
                      >
                        <Download size={16} />
                      </button>

                      <button
                        className="workflow-delete-button"
                        onClick={() =>
                          handleDeleteWorkflow(workflow)
                        }
                        title={`Delete ${workflow.name}`}
                        aria-label={`Delete ${workflow.name}`}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </article>
                ))
              ) : (
                <div className="workflow-library-empty">
                  <FolderOpen size={30} />
                  <strong>No workflows found</strong>
                  <p>
                    Try another search or create a new workflow.
                  </p>
                </div>
              )}
            </div>

            {/* Workflow Version History Panel */}
            {historyWorkflowId && (
              <section
                className="workflow-history-panel"
                style={{
                  marginTop: "24px",
                  padding: "24px",
                  borderRadius: "14px",
                  border: "1px solid #29364b",
                  background: "#111c2f",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "16px",
                    marginBottom: "20px",
                  }}
                >
                  <div>
                    <span className="eyebrow">WORKFLOW MANAGEMENT</span>

                    <h3
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "9px",
                        margin: "8px 0",
                      }}
                    >
                      <History size={20} />
                      Version History
                    </h3>

                    <p style={{ margin: 0, color: "#94a3b8" }}>
                      {workflows.find(
                        (workflow) =>
                          workflow.id === historyWorkflowId
                      )?.name || "Selected Workflow"}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleCloseHistory}
                    title="Close version history"
                    aria-label="Close version history"
                    style={{
                      background: "#1e293b",
                      border: "1px solid #334155",
                      color: "#cbd5e1",
                      borderRadius: "8px",
                      padding: "9px",
                      cursor: "pointer",
                      display: "flex",
                    }}
                  >
                    <X size={18} />
                  </button>
                </div>

                {workflowVersions.length > 0 ? (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "12px",
                    }}
                  >
                    {workflowVersions.map((version, index) => (
                      <article
                        key={version.id}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          flexWrap: "wrap",
                          gap: "16px",
                          padding: "16px",
                          borderRadius: "10px",
                          background: "#18263b",
                          border: "1px solid #29364b",
                        }}
                      >
                        <div>
                          <strong
                            style={{
                              display: "block",
                              color: "#e2e8f0",
                              marginBottom: "7px",
                            }}
                          >
                            {index === 0
                              ? "Latest Version"
                              : `Version ${workflowVersions.length - index}`}
                          </strong>

                          <span
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "7px",
                              color: "#94a3b8",
                              fontSize: "13px",
                            }}
                          >
                            <Clock size={14} />

                            {version.createdAt
                              ? new Date(
                                  version.createdAt
                                ).toLocaleString()
                              : "Date unavailable"}
                          </span>

                          <span
                            style={{
                              display: "block",
                              marginTop: "7px",
                              color: "#94a3b8",
                              fontSize: "13px",
                            }}
                          >
                            {version.nodes?.length || 0} nodes
                            {" • "}
                            {version.edges?.length || 0} connections
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            handleRestoreWorkflowVersion(version)
                          }
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "8px",
                            padding: "10px 15px",
                            border: "1px solid #475569",
                            borderRadius: "8px",
                            background: "#263a56",
                            color: "#e2e8f0",
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          <RotateCcw size={15} />
                          Restore
                        </button>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div
                    style={{
                      padding: "28px 16px",
                      textAlign: "center",
                      color: "#94a3b8",
                      background: "#18263b",
                      borderRadius: "10px",
                    }}
                  >
                    <History
                      size={28}
                      style={{ marginBottom: "10px" }}
                    />

                    <strong
                      style={{
                        display: "block",
                        color: "#e2e8f0",
                        marginBottom: "7px",
                      }}
                    >
                      No saved versions yet
                    </strong>

                    <p style={{ margin: 0, fontSize: "13px" }}>
                      Open this workflow and click Save Workflow to
                      create your first version.
                    </p>
                  </div>
                )}
              </section>
            )}
          </section>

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
                    {Math.max(
                      alertStats.total - alertStats.active,
                      0
                    )}{" "}
                    resolved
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
          <section
            className="workflow-section"
            id="section-workflows"
          >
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
              key={`${activeWorkflowId}-${workflowReloadKey}`}
              activeWorkflow={activeWorkflow}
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
            key={`${activeWorkflowId}-${workflowReloadKey}`}
            nodes={workflowData.nodes}
            edges={workflowData.edges}
          />

          {/* Live Sensor Monitoring */}
          <div
            id="section-sensors"
            className="navigation-section"
          >
            <LiveSensorMonitoring
              onTemperatureUpdate={handleTemperatureUpdate}
              onMonitoringStatusChange={handleMonitoringStatusChange}
            />
          </div>

          {/* Alert Management */}
          <div
            id="section-alerts"
            className={`navigation-section ${
              highlightAlerts ? "alerts-highlighted" : ""
            }`}
          >
            <AlertManagement
              sensorReading={latestSensorReading}
              onAlertStatsChange={handleAlertStatsChange}
              onNewAlert={handleNewAlert}
            />
          </div>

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
                onChange={(event) =>
                  setActivityFilter(event.target.value)
                }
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
