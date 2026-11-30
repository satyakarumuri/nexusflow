import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import PipelineBuilder from './PipelineBuilder.jsx';

export default function PipelinesPage() {
  const [pipelines, setPipelines] = useState([]);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(() => api.pipelines().then(setPipelines).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);

  const remove = async (pipeline) => {
    if (!window.confirm(`Delete workflow "${pipeline.name}"? This cannot be undone.`)) return;
    try { await api.deletePipeline(pipeline._id); load(); }
    catch (e) { setError(e.message); }
  };

  if (editing) {
    return <PipelineBuilder pipeline={editing === true ? null : editing} onCancel={() => setEditing(false)} onSaved={() => { setEditing(false); load(); }} />;
  }

  return (
    <div className="page">
      <header className="page-head row">
        <div>
          <h1>Workflow Studio</h1>
          <p>Build visual data flows by connecting sensors, processing steps, conditions, and actions.</p>
        </div>
        <button className="btn primary" onClick={() => setEditing(true)}>+ New workflow</button>
      </header>
      {error && <div className="error" role="alert">{error}</div>}
      {pipelines.length === 0 ? (
        <section className="panel empty-workflows">
          <div className="empty-workflows-icon">◇</div>
          <h2>No workflows created yet</h2>
          <p>Create your first workflow. A sample turbine-monitoring flow will be added to the canvas to help you get started.</p>
          <button className="btn primary" onClick={() => setEditing(true)}>Create your first workflow</button>
        </section>
      ) : (
        <div className="pipeline-list">
          {pipelines.map((p) => (
            <article className="panel pipeline-card" key={p._id}>
              <div className="pipeline-card-icon">◇</div>
              <div className="pipeline-card-content">
                <h2>{p.name}</h2>
                <p>{p.description || 'No description added.'}</p>
                <div className="pipeline-meta">{p.nodes?.length || 0} nodes · {p.edges?.length || 0} connections · Updated {new Date(p.updatedAt).toLocaleString()}</div>
              </div>
              <div className="controls">
                <button className="btn small" onClick={() => setEditing(p)}>Open</button>
                <button className="btn small danger" onClick={() => remove(p)}>Delete</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
