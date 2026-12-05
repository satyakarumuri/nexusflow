
const WORKFLOWS_KEY = "nexusflow-workflows";
const LEGACY_WORKFLOW_KEY = "nexusflow-workflow";

function createWorkflowId() {
  return `workflow-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

function readWorkflows() {
  try {
    const stored = localStorage.getItem(WORKFLOWS_KEY);

    if (!stored) {
      return [];
    }

    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Unable to load workflows:", error);
    return [];
  }
}

function writeWorkflows(workflows) {
  try {
    localStorage.setItem(WORKFLOWS_KEY, JSON.stringify(workflows));
    return true;
  } catch (error) {
    console.error("Unable to save workflows:", error);
    return false;
  }
}

export function getWorkflows() {
  return readWorkflows();
}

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

  const updatedWorkflows = [newWorkflow, ...workflows];
  const saved = writeWorkflows(updatedWorkflows);

  return saved ? newWorkflow : null;
}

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

export function deleteWorkflow(id) {
  const workflows = readWorkflows();

  return writeWorkflows(
    workflows.filter((workflow) => workflow.id !== id)
  );
}

export function migrateLegacyWorkflow() {
  const workflows = readWorkflows();

  if (workflows.length > 0) {
    return workflows;
  }

  try {
    const legacyData = localStorage.getItem(LEGACY_WORKFLOW_KEY);

    if (!legacyData) {
      return [];
    }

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
    console.error("Unable to migrate the previous workflow:", error);
    return [];
  }
}
