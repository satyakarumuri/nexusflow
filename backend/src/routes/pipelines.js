const express = require('express');
const Pipeline = require('../models/Pipeline');
const { wrap, validId } = require('./util');

const router = express.Router();

function validatePayload(body = {}) {
  const errors = [];
  const name = String(body.name || '').trim();
  const description = String(body.description || '').trim();
  const nodesProvided = body.nodes === undefined || Array.isArray(body.nodes);
  const edgesProvided = body.edges === undefined || Array.isArray(body.edges);
  const nodes = Array.isArray(body.nodes) ? body.nodes : [];
  const edges = Array.isArray(body.edges) ? body.edges : [];

  if (!nodesProvided) errors.push('Nodes must be an array.');
  if (!edgesProvided) errors.push('Connections must be an array.');
  if (!name) errors.push('Pipeline name is required.');
  if (name.length > 100) errors.push('Pipeline name must be 100 characters or fewer.');
  if (description.length > 500) errors.push('Description must be 500 characters or fewer.');
  if (nodes.length > 100) errors.push('A pipeline can contain at most 100 nodes.');
  if (edges.length > 200) errors.push('A pipeline can contain at most 200 connections.');
  if (nodes.some((node) => !node || typeof node.id !== 'string' || typeof node.type !== 'string')) {
    errors.push('Every node must have a string id and type.');
  }
  if (edges.some((edge) => !edge || typeof edge.id !== 'string' || typeof edge.source !== 'string' || typeof edge.target !== 'string')) {
    errors.push('Every connection must have an id, source, and target.');
  }
  const nodeIds = new Set(nodes.map((node) => node?.id).filter(Boolean));
  if (nodeIds.size !== nodes.length) errors.push('Node IDs must be unique.');
  if (edges.some((edge) => !nodeIds.has(edge?.source) || !nodeIds.has(edge?.target))) {
    errors.push('Every connection must point to nodes in this workflow.');
  }
  return { errors, value: { name, description, nodes, edges } };
}

router.get('/', wrap(async (_req, res) => {
  const items = await Pipeline.find().sort({ updatedAt: -1 }).lean();
  res.json(items);
}));

router.post('/', wrap(async (req, res) => {
  const { errors, value } = validatePayload(req.body);
  if (errors.length) return res.status(400).json({ errors });
  const item = await Pipeline.create(value);
  return res.status(201).json(item);
}));

router.put('/:id', validId, wrap(async (req, res) => {
  const { errors, value } = validatePayload(req.body);
  if (errors.length) return res.status(400).json({ errors });
  const item = await Pipeline.findByIdAndUpdate(req.params.id, value, { new: true, runValidators: true });
  if (!item) return res.status(404).json({ error: 'Pipeline not found.' });
  return res.json(item);
}));

router.delete('/:id', validId, wrap(async (req, res) => {
  const item = await Pipeline.findByIdAndDelete(req.params.id);
  if (!item) return res.status(404).json({ error: 'Pipeline not found.' });
  return res.status(204).end();
}));

module.exports = router;
