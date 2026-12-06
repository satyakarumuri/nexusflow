
const workflowTemplates = [
  {
    id: "temperature",
    name: "Temperature Monitoring",
    description: "Monitor temperature readings and trigger alerts when limits are crossed.",
    category: "Environment",
    nodes: [
      {
        id: "1",
        type: "sensor",
        position: { x: 80, y: 120 },
        data: {
          label: "Temperature Sensor",
          sensorType: "Temperature",
          threshold: 30,
          description: "Collect real-time temperature readings",
        },
      },
      {
        id: "2",
        type: "processing",
        position: { x: 390, y: 120 },
        data: {
          label: "Moving Average",
          description: "Calculate average temperature readings",
        },
      },
      {
        id: "3",
        type: "alert",
        position: { x: 700, y: 120 },
        data: {
          label: "High Temperature Alert",
          threshold: 30,
          description: "Alert when temperature exceeds 30°C",
        },
      },
    ],
  },
  {
    id: "humidity",
    name: "Humidity Monitoring",
    description: "Track humidity levels and detect unusual environmental changes.",
    category: "Environment",
    nodes: [
      {
        id: "1",
        type: "sensor",
        position: { x: 80, y: 120 },
        data: {
          label: "Humidity Sensor",
          sensorType: "Humidity",
          threshold: 70,
          description: "Collect real-time humidity readings",
        },
      },
      {
        id: "2",
        type: "processing",
        position: { x: 390, y: 120 },
        data: {
          label: "Humidity Analyzer",
          description: "Analyze humidity levels",
        },
      },
      {
        id: "3",
        type: "alert",
        position: { x: 700, y: 120 },
        data: {
          label: "Humidity Warning",
          threshold: 70,
          description: "Alert when humidity exceeds the set limit",
        },
      },
    ],
  },
  {
    id: "motion",
    name: "Motion Detection",
    description: "Detect movement and generate security notifications.",
    category: "Security",
    nodes: [
      {
        id: "1",
        type: "sensor",
        position: { x: 80, y: 120 },
        data: {
          label: "Motion Sensor",
          sensorType: "Motion",
          description: "Detect movement in the monitored area",
        },
      },
      {
        id: "2",
        type: "processing",
        position: { x: 390, y: 120 },
        data: {
          label: "Motion Analyzer",
          description: "Analyze detected movement",
        },
      },
      {
        id: "3",
        type: "alert",
        position: { x: 700, y: 120 },
        data: {
          label: "Motion Alert",
          description: "Generate an alert when motion is detected",
        },
      },
    ],
  },
  {
    id: "irrigation",
    name: "Smart Irrigation",
    description: "Monitor soil moisture and trigger irrigation alerts when needed.",
    category: "Agriculture",
    nodes: [
      {
        id: "1",
        type: "sensor",
        position: { x: 80, y: 120 },
        data: {
          label: "Soil Moisture Sensor",
          sensorType: "Soil Moisture",
          threshold: 30,
          description: "Measure soil moisture levels",
        },
      },
      {
        id: "2",
        type: "processing",
        position: { x: 390, y: 120 },
        data: {
          label: "Moisture Analyzer",
          description: "Evaluate soil moisture readings",
        },
      },
      {
        id: "3",
        type: "alert",
        position: { x: 700, y: 120 },
        data: {
          label: "Irrigation Alert",
          threshold: 30,
          description: "Alert when soil moisture is too low",
        },
      },
    ],
  },
  {
    id: "equipment",
    name: "Equipment Failure Alert",
    description: "Monitor equipment conditions and identify possible failures.",
    category: "Industrial",
    nodes: [
      {
        id: "1",
        type: "sensor",
        position: { x: 80, y: 120 },
        data: {
          label: "Equipment Sensor",
          sensorType: "Equipment",
          description: "Collect equipment condition readings",
        },
      },
      {
        id: "2",
        type: "processing",
        position: { x: 390, y: 120 },
        data: {
          label: "Failure Analyzer",
          description: "Analyze equipment condition data",
        },
      },
      {
        id: "3",
        type: "alert",
        position: { x: 700, y: 120 },
        data: {
          label: "Failure Warning",
          description: "Generate an alert for possible equipment failure",
        },
      },
    ],
  },
];

export function getWorkflowTemplates() {
  return workflowTemplates;
}

export function createTemplateData(templateId) {
  const template = workflowTemplates.find(
    (item) => item.id === templateId
  );

  if (!template) return null;

  const nodes = template.nodes.map((node, index) => ({
    ...node,
    id: `${Date.now()}-${index}`,
    position: { ...node.position },
    data: { ...node.data },
  }));

  const edges = [
    {
      id: `e${nodes[0].id}-${nodes[1].id}`,
      source: nodes[0].id,
      target: nodes[1].id,
      animated: true,
    },
    {
      id: `e${nodes[1].id}-${nodes[2].id}`,
      source: nodes[1].id,
      target: nodes[2].id,
      animated: true,
    },
  ];

  return { nodes, edges };
}
