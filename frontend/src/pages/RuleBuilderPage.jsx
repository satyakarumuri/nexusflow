import { useCallback, useEffect, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  addEdge,
  useEdgesState,
  useNodesState,
  useReactFlow
} from '@xyflow/react';
import {
  CheckCircle2,
  ChevronDown,
  Code2,
  Flame,
  Plus,
  Rocket,
  Save,
  Sliders,
  Square,
  Trash2,
  X
} from 'lucide-react';
import { api } from '../api/client';
import { nodeTypes } from '../components/nodes';
import { edgeTypes } from '../components/edges/GlowingEdge';
import { NodePalette } from '../components/NodePalette';
import { GraphInspector } from '../components/GraphInspector';
import { ConfirmDialog } from '../components/common/ConfirmDialog';

const METRICS = ['temperature', 'vibration', 'pressure', 'rpm', 'power'];
const MATH_OPS = ['cToF', 'fToC', 'rateOfChange', 'add', 'subtract', 'multiply', 'divide', 'abs'];
const THRESH_OPS = ['>', '>=', '<', '<=', '==', '!='];

export function RuleBuilderPage({
  rules = [],
  devices = [],
  activeRule,
  latestEdgePulse,
  simRunning,
  theme = 'light',
  onInjectSpike,
  onRefreshRules,
  onDirtyChange,
  notify
}) {
  const { screenToFlowPosition } = useReactFlow();

  const [currentRuleId, setCurrentRuleId] = useState(null);
  const [ruleName, setRuleName] = useState('Turbine Overheat Protection');
  const [ruleDescription, setRuleDescription] = useState('');
  const [ruleRunning, setRuleRunning] = useState(false);

  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [isDirty, setIsDirty] = useState(false);

  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [validationState, setValidationState] = useState(null);
  const [pendingAction, setPendingAction] = useState(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const markDirty = useCallback(() => {
    setIsDirty(true);
    onDirtyChange?.(true);
  }, [onDirtyChange]);

  const clearDirty = useCallback(() => {
    setIsDirty(false);
    onDirtyChange?.(false);
  }, [onDirtyChange]);

  const loadRuleIntoCanvas = useCallback(
    (rule) => {
      setCurrentRuleId(rule.ruleId);
      setRuleName(rule.name || 'Untitled Rule');
      setRuleDescription(rule.description || '');
      setRuleRunning(Boolean(rule.running));
      setNodes(rule.graph?.nodes || []);
      setEdges((rule.graph?.edges || []).map((e) => ({ ...e, type: e.type || 'glowing' })));
      setSelectedNodeId(null);
      setValidationState(null);
      clearDirty();
    },
    [clearDirty, setEdges, setNodes]
  );

  useEffect(() => {
    if (activeRule) {
      loadRuleIntoCanvas(activeRule);
    } else if (!currentRuleId && rules.length > 0 && nodes.length === 0) {
      loadRuleIntoCanvas(rules[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeRule]);

  useEffect(() => {
    if (!latestEdgePulse) return;
    const pulse = latestEdgePulse;

    setEdges((eds) =>
      eds.map((edge) =>
        edge.id === pulse.edgeId
          ? { ...edge, data: { ...edge.data, glowing: true, lastValue: pulse.value } }
          : edge
      )
    );
    const edgeTimer = setTimeout(() => {
      setEdges((eds) =>
        eds.map((edge) =>
          edge.id === pulse.edgeId ? { ...edge, data: { ...edge.data, glowing: false } } : edge
        )
      );
    }, 600);

    setNodes((nds) =>
      nds.map((node) =>
        node.id === pulse.sourceNodeId || node.id === pulse.targetNodeId
          ? { ...node, data: { ...node.data, pulsing: true, lastValue: pulse.value } }
          : node
      )
    );
    const nodeTimer = setTimeout(() => {
      setNodes((nds) =>
        nds.map((node) =>
          node.id === pulse.sourceNodeId || node.id === pulse.targetNodeId
            ? { ...node, data: { ...node.data, pulsing: false } }
            : node
        )
      );
    }, 520);

    return () => {
      clearTimeout(edgeTimer);
      clearTimeout(nodeTimer);
    };
  }, [latestEdgePulse, setEdges, setNodes]);

  const handleNodesChange = useCallback(
    (changes) => {
      if (changes.some((c) => c.type !== 'select')) {
        markDirty();
      }
      onNodesChange(changes);
    },
    [markDirty, onNodesChange]
  );

  const handleEdgesChange = useCallback(
    (changes) => {
      if (changes.some((c) => c.type !== 'select')) {
        markDirty();
      }
      onEdgesChange(changes);
    },
    [markDirty, onEdgesChange]
  );

  const onConnect = useCallback(
    (params) => {
      markDirty();
      setEdges((eds) =>
        addEdge(
          {
            ...params,
            id: `edge-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            type: 'glowing'
          },
          eds
        )
      );
    },
    [markDirty, setEdges]
  );

  const onDragOver = useCallback((event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event) => {
      event.preventDefault();
      const raw = event.dataTransfer.getData('application/nexusflow-node');
      if (!raw) return;
      const item = JSON.parse(raw);
      const position = screenToFlowPosition({ x: event.clientX, y: event.clientY });
      const newNode = {
        id: `node-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: item.type,
        position,
        data: { ...item.defaultData }
      };
      setNodes((nds) => [...nds, newNode]);
      setSelectedNodeId(newNode.id);
      markDirty();
    },
    [markDirty, screenToFlowPosition, setNodes]
  );

  const handleAddNodeClick = (item) => {
    const offset = (nodes.length % 6) * 30;
    const newNode = {
      id: `node-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: item.type,
      position: { x: 140 + offset, y: 120 + offset },
      data: { ...item.defaultData }
    };
    setNodes((nds) => [...nds, newNode]);
    setSelectedNodeId(newNode.id);
    markDirty();
  };

  const guardUnsaved = (actionFn) => {
    if (isDirty) {
      setPendingAction(() => actionFn);
    } else {
      actionFn();
    }
  };

  const serializeCleanGraph = () => ({
    nodes: nodes.map((n) => ({
      id: n.id,
      type: n.type,
      position: n.position,
      data: { ...n.data, pulsing: undefined, lastValue: undefined }
    })),
    edges: edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      type: e.type || 'glowing'
    }))
  });

  const handleValidateGraph = async () => {
    setMoreMenuOpen(false);
    try {
      const plan = await api.previewCompile(serializeCleanGraph());
      setValidationState({ ok: true, message: `Ready to run (${plan.topoOrder.length} connected steps)` });
      notify?.('success', 'Rule graph is valid and ready to turn on.');
    } catch (err) {
      setValidationState({ ok: false, message: err.message });
      notify?.('error', err.message);
    }
  };

  const handleSaveRule = async (deployActive) => {
    setMoreMenuOpen(false);
    try {
      const res = await api.saveRule({
        ruleId: currentRuleId,
        name: ruleName,
        description: ruleDescription,
        graph: serializeCleanGraph(),
        active: deployActive
      });
      setCurrentRuleId(res.rule.ruleId);
      setRuleRunning(Boolean(res.rule.running));
      clearDirty();
      setValidationState({
        ok: true,
        message: deployActive ? 'Rule saved and actively monitoring live data' : 'Saved as draft'
      });
      notify?.(
        'success',
        deployActive ? `"${res.rule.name}" is now active!` : `Saved draft "${res.rule.name}".`
      );
      await onRefreshRules?.();
    } catch (err) {
      setValidationState({ ok: false, message: err.message });
      notify?.('error', err.message);
    }
  };

  const handleStopRule = async () => {
    if (!currentRuleId) return;
    try {
      await api.stopRule(currentRuleId);
      setRuleRunning(false);
      notify?.('info', `Paused "${ruleName}".`);
      await onRefreshRules?.();
    } catch (err) {
      notify?.('error', err.message);
    }
  };

  const handleDeleteRule = async () => {
    if (!currentRuleId) return;
    try {
      await api.deleteRule(currentRuleId);
      setDeleteDialogOpen(false);
      clearDirty();
      notify?.('info', `Deleted rule "${ruleName}".`);
      const refreshed = await onRefreshRules?.();
      if (refreshed?.length > 0) {
        loadRuleIntoCanvas(refreshed[0]);
      } else {
        setCurrentRuleId(null);
        setRuleName('New Telemetry Rule');
        setRuleDescription('');
        setRuleRunning(false);
        setNodes([]);
        setEdges([]);
      }
    } catch (err) {
      notify?.('error', err.message);
    }
  };

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) || null;

  const updateSelectedNodeData = (patch) => {
    if (!selectedNodeId) return;
    markDirty();
    setNodes((nds) =>
      nds.map((n) => (n.id === selectedNodeId ? { ...n, data: { ...n.data, ...patch } } : n))
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      {/* Simplified Rule Builder Bar */}
      <div
        style={{
          padding: '10px 16px',
          background: 'var(--bg-panel)',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <select
            className="nf-select"
            style={{ width: 205 }}
            value={currentRuleId || ''}
            onChange={(e) => {
              const target = rules.find((r) => r.ruleId === e.target.value);
              if (target) guardUnsaved(() => loadRuleIntoCanvas(target));
            }}
          >
            {!currentRuleId && <option value="">(New Unsaved Rule)</option>}
            {rules.map((r) => (
              <option key={r.ruleId} value={r.ruleId}>
                {r.running ? '● ' : '○ '}
                {r.name}
              </option>
            ))}
          </select>

          <input
            type="text"
            className="nf-input"
            style={{ width: 210 }}
            placeholder="Name your rule..."
            value={ruleName}
            onChange={(e) => {
              setRuleName(e.target.value);
              markDirty();
            }}
          />

          <span className={`nf-badge ${ruleRunning ? 'nf-badge-success' : 'nf-badge-neutral'}`}>
            {ruleRunning ? 'Active' : 'Paused'}
          </span>
          {isDirty && <span className="nf-badge nf-badge-warning">Unsaved</span>}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="nf-btn nf-btn-amber"
            onClick={() => onInjectSpike?.('turbine-01', 'temperature')}
            title={simRunning ? 'Spike temperature to test this rule live' : 'Starts sensors & spikes temperature'}
          >
            <Flame size={13} /> Test Alert
          </button>

          {ruleRunning && (
            <button type="button" className="nf-btn nf-btn-danger" onClick={handleStopRule}>
              <Square size={12} /> Turn Off
            </button>
          )}

          <button type="button" className="nf-btn nf-btn-primary" onClick={() => handleSaveRule(true)}>
            <Rocket size={13} /> {ruleRunning ? 'Save & Update' : 'Save & Turn On'}
          </button>

          {/* Compact More Actions Dropdown */}
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className="nf-btn"
              onClick={() => setMoreMenuOpen((o) => !o)}
            >
              More <ChevronDown size={13} />
            </button>

            {moreMenuOpen && (
              <div
                className="nf-card"
                style={{
                  position: 'absolute',
                  right: 0,
                  top: 'calc(100% + 6px)',
                  width: 195,
                  zIndex: 60,
                  boxShadow: 'var(--shadow-lg)',
                  padding: 6,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 2
                }}
              >
                <button
                  type="button"
                  className="nf-btn"
                  style={{ width: '100%', justifyContent: 'flex-start', border: 'none' }}
                  onClick={() => {
                    setMoreMenuOpen(false);
                    guardUnsaved(() => {
                      setCurrentRuleId(null);
                      setRuleName('New Telemetry Rule');
                      setRuleDescription('');
                      setRuleRunning(false);
                      setNodes([]);
                      setEdges([]);
                      clearDirty();
                    });
                  }}
                >
                  <Plus size={13} /> New Blank Rule
                </button>
                <button
                  type="button"
                  className="nf-btn"
                  style={{ width: '100%', justifyContent: 'flex-start', border: 'none' }}
                  onClick={() => handleSaveRule(false)}
                >
                  <Save size={13} /> Save as Draft
                </button>
                <button
                  type="button"
                  className="nf-btn"
                  style={{ width: '100%', justifyContent: 'flex-start', border: 'none' }}
                  onClick={handleValidateGraph}
                >
                  <CheckCircle2 size={13} /> Check Connections
                </button>
                <button
                  type="button"
                  className="nf-btn"
                  style={{ width: '100%', justifyContent: 'flex-start', border: 'none' }}
                  onClick={() => {
                    setMoreMenuOpen(false);
                    setInspectorOpen(true);
                  }}
                >
                  <Code2 size={13} /> View JSON / Plan
                </button>
                {currentRuleId && (
                  <>
                    <div style={{ height: 1, background: 'var(--border-subtle)', margin: '4px 0' }} />
                    <button
                      type="button"
                      className="nf-btn nf-btn-danger"
                      style={{ width: '100%', justifyContent: 'flex-start', border: 'none' }}
                      onClick={() => {
                        setMoreMenuOpen(false);
                        setDeleteDialogOpen(true);
                      }}
                    >
                      <Trash2 size={13} /> Delete Rule
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {validationState && (
        <div
          style={{
            padding: '6px 16px',
            fontSize: 12,
            background: validationState.ok ? 'rgba(5, 150, 105, 0.08)' : 'rgba(225, 29, 72, 0.08)',
            borderBottom: '1px solid var(--border-subtle)',
            color: validationState.ok ? 'var(--accent-emerald)' : 'var(--accent-rose)',
            fontWeight: 600
          }}
        >
          {validationState.message}
        </div>
      )}

      {/* Main Builder Area */}
      <div style={{ flex: 1, display: 'flex', minHeight: 0, overflow: 'hidden' }}>
        <NodePalette
          onAddNode={handleAddNodeClick}
          onLoadPreset={(preset) =>
            guardUnsaved(() => {
              setCurrentRuleId(null);
              setRuleName(preset.name);
              setRuleDescription(preset.description);
              setRuleRunning(false);
              setNodes(preset.graph.nodes);
              setEdges(preset.graph.edges);
              markDirty();
              notify?.('info', `Loaded "${preset.name}". Click "Save & Turn On" to activate it.`);
            })
          }
        />

        <div style={{ flex: 1, position: 'relative', minWidth: 0 }}>
          {nodes.length === 0 && (
            <div
              style={{
                position: 'absolute',
                top: 20,
                left: '50%',
                transform: 'translateX(-50%)',
                zIndex: 10,
                background: 'var(--bg-panel)',
                border: '1px solid var(--border-strong)',
                borderRadius: 10,
                padding: '10px 16px',
                boxShadow: 'var(--shadow-md)',
                fontSize: 12,
                color: 'var(--text-secondary)',
                pointerEvents: 'none'
              }}
            >
              <strong>How to build:</strong> Click <strong>+</strong> (or drag) blocks from the left: <strong>Sensor → Condition → Action</strong>, connect the dots, then click <strong>Save &amp; Turn On</strong>.
            </div>
          )}

          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            onNodesChange={handleNodesChange}
            onEdgesChange={handleEdgesChange}
            onConnect={onConnect}
            onDrop={onDrop}
            onDragOver={onDragOver}
            onNodeClick={(_, node) => setSelectedNodeId(node.id)}
            onPaneClick={() => setSelectedNodeId(null)}
            fitView
            colorMode={theme === 'dark' ? 'dark' : 'light'}
          >
            <Background gap={18} size={1} color={theme === 'dark' ? '#1e293b' : '#cbd5e1'} />
            <Controls />
            <MiniMap
              nodeColor="#2563eb"
              maskColor={theme === 'dark' ? 'rgba(11, 17, 32, 0.72)' : 'rgba(241, 245, 249, 0.72)'}
            />
          </ReactFlow>
        </div>

        {/* Node Settings Inspector */}
        {selectedNode && (
          <aside
            style={{
              width: 280,
              flexShrink: 0,
              background: 'var(--bg-panel)',
              borderLeft: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              overflowY: 'auto'
            }}
          >
            <div
              style={{
                padding: '12px 14px',
                borderBottom: '1px solid var(--border-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700 }}>
                <Sliders size={14} color="var(--accent-blue)" />
                Edit Selected Block
              </div>
              <button
                type="button"
                className="nf-btn"
                style={{ padding: '3px 6px' }}
                onClick={() => setSelectedNodeId(null)}
              >
                <X size={13} />
              </button>
            </div>

            <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="nf-field">
                <label>Block Title</label>
                <input
                  type="text"
                  value={selectedNode.data?.label || ''}
                  onChange={(e) => updateSelectedNodeData({ label: e.target.value })}
                />
              </div>

              {selectedNode.type === 'sensorSource' && (
                <>
                  <div className="nf-field">
                    <label>Machine / Device</label>
                    <select
                      value={selectedNode.data?.deviceId || 'turbine-01'}
                      onChange={(e) => updateSelectedNodeData({ deviceId: e.target.value })}
                    >
                      <option value="*">All Devices</option>
                      {devices.map((d) => (
                        <option key={d.deviceId} value={d.deviceId}>
                          {d.name} ({d.deviceId})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="nf-field">
                    <label>Sensor Measurement</label>
                    <select
                      value={selectedNode.data?.metric || 'temperature'}
                      onChange={(e) => updateSelectedNodeData({ metric: e.target.value })}
                    >
                      {METRICS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              {selectedNode.type === 'movingAverage' && (
                <div className="nf-field">
                  <label>Average Over Last (Readings)</label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={selectedNode.data?.windowSize ?? 5}
                    onChange={(e) =>
                      updateSelectedNodeData({ windowSize: Math.max(1, Number(e.target.value) || 1) })
                    }
                  />
                </div>
              )}

              {selectedNode.type === 'mathTransform' && (
                <>
                  <div className="nf-field">
                    <label>Calculation</label>
                    <select
                      value={selectedNode.data?.operation || 'cToF'}
                      onChange={(e) => updateSelectedNodeData({ operation: e.target.value })}
                    >
                      {MATH_OPS.map((op) => (
                        <option key={op} value={op}>
                          {op}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="nf-field">
                    <label>Number</label>
                    <input
                      type="number"
                      step="any"
                      value={selectedNode.data?.operand ?? 1}
                      onChange={(e) => updateSelectedNodeData({ operand: Number(e.target.value) })}
                    />
                  </div>
                </>
              )}

              {selectedNode.type === 'threshold' && (
                <>
                  <div className="nf-field">
                    <label>Condition</label>
                    <select
                      value={selectedNode.data?.operator || '>'}
                      onChange={(e) => updateSelectedNodeData({ operator: e.target.value })}
                    >
                      {THRESH_OPS.map((op) => (
                        <option key={op} value={op}>
                          {op}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="nf-field">
                    <label>Limit Value</label>
                    <input
                      type="number"
                      step="any"
                      value={selectedNode.data?.thresholdValue ?? 80}
                      onChange={(e) => updateSelectedNodeData({ thresholdValue: Number(e.target.value) })}
                    />
                  </div>
                  <div className="nf-field">
                    <label>Wait Between Alerts (ms)</label>
                    <input
                      type="number"
                      min={0}
                      step={500}
                      value={selectedNode.data?.cooldownMs ?? 3000}
                      onChange={(e) => updateSelectedNodeData({ cooldownMs: Number(e.target.value) || 0 })}
                    />
                  </div>
                </>
              )}

              {selectedNode.type === 'logicGate' && (
                <>
                  <div className="nf-field">
                    <label>Match Mode</label>
                    <select
                      value={selectedNode.data?.gateType || 'AND'}
                      onChange={(e) => updateSelectedNodeData({ gateType: e.target.value })}
                    >
                      <option value="AND">AND (Both Must Be True)</option>
                      <option value="OR">OR (Either Can Be True)</option>
                    </select>
                  </div>
                  <div className="nf-field">
                    <label>Time Window (ms)</label>
                    <input
                      type="number"
                      min={500}
                      step={500}
                      value={selectedNode.data?.windowMs ?? 5000}
                      onChange={(e) => updateSelectedNodeData({ windowMs: Number(e.target.value) || 5000 })}
                    />
                  </div>
                </>
              )}

              {(selectedNode.type === 'smsAlert' || selectedNode.type === 'webhookAction') && (
                <>
                  {selectedNode.type === 'smsAlert' ? (
                    <div className="nf-field">
                      <label>Phone Number (Mock SMS)</label>
                      <input
                        type="text"
                        value={selectedNode.data?.phoneNumber || '+1-555-0199'}
                        onChange={(e) => updateSelectedNodeData({ phoneNumber: e.target.value })}
                      />
                    </div>
                  ) : (
                    <div className="nf-field">
                      <label>Webhook URL</label>
                      <input
                        type="text"
                        value={selectedNode.data?.url || '/api/webhooks/test-receiver'}
                        onChange={(e) => updateSelectedNodeData({ url: e.target.value })}
                      />
                    </div>
                  )}
                  <div className="nf-field">
                    <label>Alert Priority</label>
                    <select
                      value={selectedNode.data?.severity || 'critical'}
                      onChange={(e) => updateSelectedNodeData({ severity: e.target.value })}
                    >
                      <option value="critical">Critical</option>
                      <option value="warning">Warning</option>
                      <option value="info">Info</option>
                    </select>
                  </div>
                  <div className="nf-field">
                    <label>Alert Message</label>
                    <textarea
                      rows={3}
                      value={selectedNode.data?.messageTemplate || ''}
                      onChange={(e) => updateSelectedNodeData({ messageTemplate: e.target.value })}
                    />
                  </div>
                </>
              )}
            </div>
          </aside>
        )}
      </div>

      <GraphInspector
        open={inspectorOpen}
        onClose={() => setInspectorOpen(false)}
        ruleName={ruleName}
        nodes={nodes}
        edges={edges}
      />

      <ConfirmDialog
        open={Boolean(pendingAction)}
        title="Unsaved Rule Changes"
        message="You have unsaved changes in the rule builder. Discard them and continue?"
        confirmLabel="Discard Changes"
        variant="warning"
        onConfirm={() => {
          const fn = pendingAction;
          setPendingAction(null);
          fn?.();
        }}
        onCancel={() => setPendingAction(null)}
      />

      <ConfirmDialog
        open={deleteDialogOpen}
        title="Delete Rule"
        message={`Are you sure you want to delete "${ruleName}"?`}
        confirmLabel="Delete Rule"
        onConfirm={handleDeleteRule}
        onCancel={() => setDeleteDialogOpen(false)}
      />
    </div>
  );
}
