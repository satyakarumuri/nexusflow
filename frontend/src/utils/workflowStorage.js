
const WORKFLOWS_KEY = "nexusflow-workflows";
const LEGACY_WORKFLOW_KEY = "nexusflow-workflow";
const WORKFLOW_VERSIONS_KEY = "nexusflow-workflow-versions";
const MAX_WORKFLOW_VERSIONS = 20;

function createWorkflowId() {
  return `workflow-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

function createItemId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 10)}`;
}

function readWorkflows() {
  try {
    const stored = localStorage.getItem(WORKFLOWS_KEY);

    if (!stored) return [];

    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Unable to load workflows:", error);
    return [];
  }
}

function writeWorkflows(workflows) {
  try {
    localStorage.setItem(
      WORKFLOWS_KEY,
      JSON.stringify(workflows)
    );
    return true;
  } catch (error) {
    console.error("Unable to save workflows:", error);
    return false;
  }
}

function readAllVersions() {
  try {
    const stored = localStorage.getItem(
      WORKFLOW_VERSIONS_KEY
    );

    if (!stored) return {};

    const parsed = JSON.parse(stored);

    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed
      : {};
  } catch (error) {
    console.error("Unable to load workflow versions:", error);
    return {};
  }
}

function writeAllVersions(versions) {
  try {
    localStorage.setItem(
      WORKFLOW_VERSIONS_KEY,
      JSON.stringify(versions)
    );
    return true;
  } catch (error) {
    console.error("Unable to save workflow versions:", error);
    return false;
  }
}

function cloneWorkflowData(data) {
  return JSON.parse(JSON.stringify(data));
}

export function getWorkflows() {
  return readWorkflows();
}

// Create a new workflow
export function createWorkflow(name, nodes = [], edges = []) {
  const workflows = readWorkflows();
  const now = new Date().toISOString();

  const newWorkflow = {
    id: createWorkflowId(),
    name: name.trim() || "Untitled Workflow",
    status: "Draft",
    nodes,
    edges,
    createdAt: now,
    updatedAt: now,
  };

  const saved = writeWorkflows([
    newWorkflow,
    ...workflows,
  ]);

  return saved ? newWorkflow : null;
}

// Duplicate an existing workflow
export function duplicateWorkflow(workflowId) {
  const workflows = readWorkflows();

  const original = workflows.find(
    (workflow) => workflow.id === workflowId
  );

  if (!original) return null;

  try {
    const nodesCopy = cloneWorkflowData(
      original.nodes || []
    );

    const edgesCopy = cloneWorkflowData(
      original.edges || []
    );

    const nodeIdMap = new Map();

    const duplicatedNodes = nodesCopy.map((node) => {
      const newId = createItemId("node");

      nodeIdMap.set(node.id, newId);

      return {
        ...node,
        id: newId,
      };
    });

    const duplicatedEdges = edgesCopy.map((edge) => ({
      ...edge,
      id: createItemId("edge"),
      source: nodeIdMap.get(edge.source),
      target: nodeIdMap.get(edge.target),
    }));

    return createWorkflow(
      `${original.name} (Copy)`,
      duplicatedNodes,
      duplicatedEdges
    );
  } catch (error) {
    console.error("Unable to duplicate workflow:", error);
    return null;
  }
}

// Update an existing workflow
export function updateWorkflow(id, updates) {
  const workflows = readWorkflows();

  const updatedWorkflows = workflows.map((workflow) =>
    workflow.id === id
      ? {
          ...workflow,
          ...updates,
          id: workflow.id,
          updatedAt: new Date().toISOString(),
        }
      : workflow
  );

  return writeWorkflows(updatedWorkflows);
}

/* =========================================
   WORKFLOW VERSION HISTORY
========================================= */

// Get saved versions of a workflow
export function getWorkflowVersions(workflowId) {
  const allVersions = readAllVersions();

  const versions = allVersions[workflowId];

  return Array.isArray(versions) ? versions : [];
}

// Create a version snapshot of the current saved workflow
export function createWorkflowVersion(workflowId) {
  const workflows = readWorkflows();

  const workflow = workflows.find(
    (item) => item.id === workflowId
  );

  if (!workflow) {
    return {
      success: false,
      message: "Workflow not found.",
    };
  }

  try {
    const allVersions = readAllVersions();

    const existingVersions = Array.isArray(
      allVersions[workflowId]
    )
      ? allVersions[workflowId]
      : [];

    const version = {
      id: createItemId("version"),
      workflowId,
      name: workflow.name,
      status: workflow.status || "Draft",
      nodes: cloneWorkflowData(workflow.nodes || []),
      edges: cloneWorkflowData(workflow.edges || []),
      createdAt: new Date().toISOString(),
    };

    allVersions[workflowId] = [
      version,
      ...existingVersions,
    ].slice(0, MAX_WORKFLOW_VERSIONS);

    const saved = writeAllVersions(allVersions);

    return saved
      ? {
          success: true,
          version,
        }
      : {
          success: false,
          message: "Unable to save workflow version.",
        };
  } catch (error) {
    console.error("Unable to create workflow version:", error);

    return {
      success: false,
      message: "Unable to create workflow version.",
    };
  }
}

// Restore a previously saved workflow version
export function restoreWorkflowVersion(workflowId, versionId) {
  const workflows = readWorkflows();
  const workflow = workflows.find(
    (item) => item.id === workflowId
  );

  if (!workflow) {
    return {
      success: false,
      message: "Workflow not found.",
    };
  }

  const versions = getWorkflowVersions(workflowId);

  const selectedVersion = versions.find(
    (version) => version.id === versionId
  );

  if (!selectedVersion) {
    return {
      success: false,
      message: "Selected version could not be found.",
    };
  }

  try {
    // Preserve the current workflow before restoring
    const backup = createWorkflowVersion(workflowId);

    if (!backup.success) {
      return {
        success: false,
        message: "Unable to preserve the current workflow.",
      };
    }

    const restored = updateWorkflow(workflowId, {
      name: selectedVersion.name,
      status: selectedVersion.status,
      nodes: cloneWorkflowData(selectedVersion.nodes || []),
      edges: cloneWorkflowData(selectedVersion.edges || []),
    });

    if (!restored) {
      return {
        success: false,
        message: "Unable to restore the selected version.",
      };
    }

    // Record the restored state as a new version
    const newVersion = createWorkflowVersion(workflowId);

    if (!newVersion.success) {
      console.warn(
        "Workflow restored, but a new history snapshot could not be saved."
      );
    }

    const updatedWorkflow = readWorkflows().find(
      (item) => item.id === workflowId
    );

    return {
      success: true,
      workflow: updatedWorkflow,
      message: "Workflow version restored successfully.",
    };
  } catch (error) {
    console.error("Unable to restore workflow version:", error);

    return {
      success: false,
      message: "Unable to restore workflow version.",
    };
  }
}

/* =========================================
   DELETE WORKFLOW
========================================= */

export function deleteWorkflow(id) {
  const workflows = readWorkflows();

  const saved = writeWorkflows(
    workflows.filter((workflow) => workflow.id !== id)
  );

  if (!saved) return false;

  // Remove the deleted workflow's version history
  const allVersions = readAllVersions();

  if (allVersions[id]) {
    delete allVersions[id];
    writeAllVersions(allVersions);
  }

  return true;
}

/* =========================================
   WORKFLOW IMPORT & EXPORT
========================================= */

// Validate imported workflow data
export function validateWorkflowImport(data) {
  const workflow = data?.workflow || data;

  if (!workflow || typeof workflow !== "object") {
    return {
      valid: false,
      message: "Invalid workflow file.",
    };
  }

  if (
    typeof workflow.name !== "string" ||
    !workflow.name.trim()
  ) {
    return {
      valid: false,
      message: "Workflow name is missing.",
    };
  }

  if (
    !Array.isArray(workflow.nodes) ||
    !Array.isArray(workflow.edges)
  ) {
    return {
      valid: false,
      message: "Workflow must contain nodes and edges arrays.",
    };
  }

  const nodeIds = new Set();

  for (const node of workflow.nodes) {
    if (
      !node ||
      typeof node.id !== "string" ||
      !node.id.trim() ||
      !node.position ||
      !Number.isFinite(node.position.x) ||
      !Number.isFinite(node.position.y)
    ) {
      return {
        valid: false,
        message: "The file contains an invalid workflow node.",
      };
    }

    if (nodeIds.has(node.id)) {
      return {
        valid: false,
        message: "Duplicate node IDs were found.",
      };
    }

    nodeIds.add(node.id);
  }

  const edgeIds = new Set();

  for (const edge of workflow.edges) {
    if (
      !edge ||
      typeof edge.id !== "string" ||
      !edge.id.trim() ||
      typeof edge.source !== "string" ||
      typeof edge.target !== "string"
    ) {
      return {
        valid: false,
        message: "The file contains an invalid connection.",
      };
    }

    if (
      !nodeIds.has(edge.source) ||
      !nodeIds.has(edge.target)
    ) {
      return {
        valid: false,
        message: "A connection refers to a missing node.",
      };
    }

    if (edgeIds.has(edge.id)) {
      return {
        valid: false,
        message: "Duplicate connection IDs were found.",
      };
    }

    edgeIds.add(edge.id);
  }

  return {
    valid: true,
    workflow,
  };
}

// Prepare workflow data for JSON export
export function exportWorkflowData(workflow) {
  return {
    app: "NexusFlow",
    version: 1,
    exportedAt: new Date().toISOString(),
    workflow: {
      name: workflow.name,
      status: workflow.status,
      nodes: workflow.nodes,
      edges: workflow.edges,
    },
  };
}

// Import a workflow from JSON data
export function importWorkflowData(data) {
  const validation = validateWorkflowImport(data);

  if (!validation.valid) {
    return {
      success: false,
      message: validation.message,
    };
  }

  const imported = validation.workflow;

  const newWorkflow = createWorkflow(
    `${imported.name} (Imported)`,
    imported.nodes,
    imported.edges
  );

  if (!newWorkflow) {
    return {
      success: false,
      message: "Unable to save the imported workflow.",
    };
  }

  return {
    success: true,
    workflow: newWorkflow,
    message: "Workflow imported successfully.",
  };
}

/* =========================================
   LEGACY WORKFLOW MIGRATION
========================================= */

export function migrateLegacyWorkflow() {
  const workflows = readWorkflows();

  if (workflows.length > 0) {
    return workflows;
  }

  try {
    const legacyData = localStorage.getItem(
      LEGACY_WORKFLOW_KEY
    );

    if (!legacyData) return [];

    const parsed = JSON.parse(legacyData);

    if (
      !Array.isArray(parsed.nodes) ||
      !Array.isArray(parsed.edges)
    ) {
      return [];
    }

    const now = parsed.savedAt || new Date().toISOString();

    const migratedWorkflow = {
      id: createWorkflowId(),
      name: "Temperature Monitoring",
      status: "Saved",
      nodes: parsed.nodes,
      edges: parsed.edges,
      createdAt: now,
      updatedAt: now,
    };

    const saved = writeWorkflows([migratedWorkflow]);

    return saved ? [migratedWorkflow] : [];
  } catch (error) {
    console.error(
      "Unable to migrate the previous workflow:",
      error
    );
    return [];
  }
}
