import React, { useCallback, useMemo, useState } from 'react';
import '@xyflow/react/dist/style.css';
import {
  ReactFlow, Background, Controls, MiniMap, Handle, Position,
  addEdge, useNodesState, useEdgesState,
} from '@xyflow/react';
import { api } from '../api.js';

const nodeMeta = {
  sensor: { title: 'IoT Sensor', subtitle: 'Source · temperature / pressure / speed' },
  filter: { title: 'Moving Average', subtitle: 'Processing · smooth noisy readings' },
  condition: { title: 'Threshold Check', subtitle: 'Condition · compare against a limit' },
  alert: { title: 'Create Alert', subtitle: 'Action · notify when condition is true' },
};

function WorkflowNode({ data, selected }) {
  return (
    <div className={`workflow-node ${data.kind || 'sensor'} ${selected ? 'selected' : ''}`}>
      <Handle type="target" position={Position.Left} />
      <div className="workflow-node-kicker">{data.kind || 'step'}</div>
      <strong>{data.label || nodeMeta[data.kind]?.title || 'Workflow step'}</strong>
      <small>{data.description || nodeMeta[data.kind]?.subtitle || 'Configure this step'}</small>
      <Handle type="source" position={Position.Right} />
    </div>
  );
}

const nodeTypes = {
  sensor: WorkflowNode,
  filter: WorkflowNode,
  condition: WorkflowNode,
  alert: WorkflowNode,
};

function starterGraph() {
  const nodes = [
    { id: 'sensor-1', type: 'sensor', position: { x: 40, y: 120 }, data: { kind: 'sensor', label: 'Turbine Sensor', description: 'Temperature and vibration readings' } },
    { id: 'filter-1', type: 'filter', position: { x: 330, y: 120 }, data: { kind: 'filter', label: 'Moving Average', description: 'Smooth the last 30 seconds' } },
    { id: 'condition-1', type: 'condition', position: { x: 620, y: 120 }, data: { kind: 'condition', label: 'Temperature > 80°C', description: 'Check the configured threshold' } },
    { id: 'alert-1', type: 'alert', position: { x: 910, y: 120 }, data: { kind: 'alert', label: 'High Temperature Alert', description: 'Create an alert for the operator' } },
  ];
  const edges = [
    { id: 'e1-2', source: 'sensor-1', target: 'filter-1', animated: true },
    { id: 'e2-3', source: 'filter-1', target: 'condition-1', animated: true },
    { id: 'e3-4', source: 'condition-1', target: 'alert-1', animated: true },
  ];
  return { nodes, edges };
}

export default function PipelineBuilder({ pipeline, onCancel, onSaved }) {
  const starter = useMemo(() => starterGraph(), []);
  const [name, setName] = useState(pipeline?.name || 'Turbine Monitoring Workflow');
  const [description, setDescription] = useState(pipeline?.description || 'Monitor turbine readings and alert when temperature crosses the configured limit.');
  const [nodes, setNodes, onNodesChange] = useNodesState(pipeline ? (Array.isArray(pipeline.nodes) ? pipeline.nodes : starter.nodes) : starter.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(pipeline ? (Array.isArray(pipeline.edges) ? pipeline.edges : starter.edges) : starter.edges);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const onConnect = useCallback((connection) => setEdges((eds) => addEdge({ ...connection, animated: true }, eds)), [setEdges]);

  const addNode = (kind) => {
    const id = `${kind}-${crypto.randomUUID()}`;
    const meta = nodeMeta[kind];
    const x = 100 + (nodes.length % 4) * 230;
    const y = 320 + Math.floor(nodes.length / 4) * 130;
    setNodes((current) => [...current, {
      id, type: kind, position: { x, y },
      data: { kind, label: meta.title, description: meta.subtitle },
    }]);
  };

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      const payload = { name, description, nodes, edges };
      if (pipeline?._id) await api.updatePipeline(pipeline._id, payload);
      else await api.createPipeline(payload);
      onSaved();
    } catch (e) {
      setError(e.details?.join(' ') || e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page pipeline-page">
      <header className="page-head row">
        <div>
          <h1>{pipeline?._id ? 'Edit workflow' : 'Create workflow'}</h1>
          <p>Connect the steps to describe how incoming IoT data should be processed.</p>
        </div>
        <div className="controls">
          <button className="btn" onClick={onCancel}>Cancel</button>
          <button className="btn primary" onClick={save} disabled={saving || !name.trim()}>{saving ? 'Saving…' : 'Save workflow'}</button>
        </div>
      </header>
      {error && <div className="error" role="alert">{error}</div>}
      <section className="panel pipeline-details">
        <label className="field">
          <span>Workflow name</span>
          <input value={name} maxLength={100} onChange={(e) => setName(e.target.value)} placeholder="e.g. Turbine Monitoring" />
        </label>
        <label className="field">
          <span>Description</span>
          <input value={description} maxLength={500} onChange={(e) => setDescription(e.target.value)} placeholder="What does this workflow monitor?" />
        </label>
      </section>
      <section className="panel workflow-panel">
        <div className="workflow-toolbar">
          <div>
            <strong>Node palette</strong>
            <span className="hint">Select a step to add it to the canvas, then connect the handles.</span>
          </div>
          <div className="controls">
            {Object.entries(nodeMeta).map(([kind, meta]) => (
              <button className="btn small" key={kind} onClick={() => addNode(kind)}>+ {meta.title}</button>
            ))}
          </div>
        </div>
        <div className="workflow-canvas">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            fitView
            deleteKeyCode={['Backspace', 'Delete']}
          >
            <MiniMap pannable zoomable />
            <Controls />
            <Background gap={18} size={1} />
          </ReactFlow>
        </div>
        <p className="hint workflow-help">Tip: drag nodes to arrange them. Connect the right handle of one node to the left handle of another. Select a node or connection and press Delete to remove it.</p>
      </section>
    </div>
  );
}
