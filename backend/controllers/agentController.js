/**
 * AGENTIC LOGIC ENGINE
 * Auto-classifies issue type from description using NLP keywords
 * Assigns department, priority, resolution time
 */

const DEPARTMENT_MAP = {
  garbage:     { dept: 'Sanitation Department',   emoji: '🗑️', color: '#16a34a' },
  waste:       { dept: 'Sanitation Department',   emoji: '🗑️', color: '#16a34a' },
  trash:       { dept: 'Sanitation Department',   emoji: '🗑️', color: '#16a34a' },
  litter:      { dept: 'Sanitation Department',   emoji: '🗑️', color: '#16a34a' },
  dump:        { dept: 'Sanitation Department',   emoji: '🗑️', color: '#16a34a' },
  smell:       { dept: 'Sanitation Department',   emoji: '🗑️', color: '#16a34a' },
  sweeping:    { dept: 'Sanitation Department',   emoji: '🗑️', color: '#16a34a' },
  streetlight: { dept: 'Electricity Department',  emoji: '💡', color: '#ca8a04' },
  electricity: { dept: 'Electricity Department',  emoji: '💡', color: '#ca8a04' },
  light:       { dept: 'Electricity Department',  emoji: '💡', color: '#ca8a04' },
  power:       { dept: 'Electricity Department',  emoji: '💡', color: '#ca8a04' },
  wire:        { dept: 'Electricity Department',  emoji: '💡', color: '#ca8a04' },
  blackout:    { dept: 'Electricity Department',  emoji: '💡', color: '#ca8a04' },
  transformer: { dept: 'Electricity Department',  emoji: '💡', color: '#ca8a04' },
  water:       { dept: 'Water Department',        emoji: '💧', color: '#0284c7' },
  pipe:        { dept: 'Water Department',        emoji: '💧', color: '#0284c7' },
  leak:        { dept: 'Water Department',        emoji: '💧', color: '#0284c7' },
  drainage:    { dept: 'Water Department',        emoji: '💧', color: '#0284c7' },
  flood:       { dept: 'Water Department',        emoji: '💧', color: '#0284c7' },
  sewage:      { dept: 'Water Department',        emoji: '💧', color: '#0284c7' },
  tap:         { dept: 'Water Department',        emoji: '💧', color: '#0284c7' },
  drain:       { dept: 'Water Department',        emoji: '💧', color: '#0284c7' },
  pothole:     { dept: 'Public Works Department', emoji: '🚧', color: '#dc2626' },
  road:        { dept: 'Public Works Department', emoji: '🚧', color: '#dc2626' },
  pavement:    { dept: 'Public Works Department', emoji: '🚧', color: '#dc2626' },
  sidewalk:    { dept: 'Public Works Department', emoji: '🚧', color: '#dc2626' },
  bridge:      { dept: 'Public Works Department', emoji: '🚧', color: '#dc2626' },
  crack:       { dept: 'Public Works Department', emoji: '🚧', color: '#dc2626' },
  construction:{ dept: 'Public Works Department', emoji: '🚧', color: '#dc2626' },
  tree:        { dept: 'Parks & Recreation',      emoji: '🌳', color: '#15803d' },
  park:        { dept: 'Parks & Recreation',      emoji: '🌳', color: '#15803d' },
  garden:      { dept: 'Parks & Recreation',      emoji: '🌳', color: '#15803d' },
  grass:       { dept: 'Parks & Recreation',      emoji: '🌳', color: '#15803d' },
  noise:       { dept: 'Public Safety',           emoji: '🔊', color: '#9333ea' },
  safety:      { dept: 'Public Safety',           emoji: '🔊', color: '#9333ea' },
  crime:       { dept: 'Public Safety',           emoji: '🔊', color: '#9333ea' },
  graffiti:    { dept: 'Municipal Services',      emoji: '🎨', color: '#ea580c' },
  vandalism:   { dept: 'Municipal Services',      emoji: '🎨', color: '#ea580c' },
};

const ISSUE_TYPE_MAP = {
  garbage: 'Garbage Collection', waste: 'Garbage Collection', trash: 'Garbage Collection',
  litter: 'Littering', dump: 'Illegal Dumping', smell: 'Garbage / Odor', sweeping: 'Street Sweeping',
  streetlight: 'Streetlight Outage', light: 'Streetlight Outage',
  electricity: 'Power Outage', power: 'Power Outage', wire: 'Exposed Wire',
  blackout: 'Power Outage', transformer: 'Transformer Fault',
  water: 'Water Supply Issue', pipe: 'Pipe Burst', leak: 'Water Leak',
  drainage: 'Drainage Problem', flood: 'Flooding', sewage: 'Sewage Overflow',
  tap: 'Water Supply Issue', drain: 'Blocked Drain',
  pothole: 'Pothole', road: 'Road Damage', pavement: 'Broken Pavement',
  sidewalk: 'Broken Sidewalk', bridge: 'Bridge Damage', crack: 'Road Crack',
  construction: 'Illegal Construction',
  tree: 'Fallen / Hazardous Tree', park: 'Park Maintenance',
  garden: 'Garden Issue', grass: 'Overgrown Grass',
  noise: 'Noise Complaint', safety: 'Safety Hazard', crime: 'Crime / Vandalism',
  graffiti: 'Graffiti', vandalism: 'Vandalism',
};

const HIGH_PRIORITY_KEYWORDS = [
  'urgent', 'emergency', 'dangerous', 'hazard', 'immediate', 'critical',
  'severe', 'accident', 'injury', 'blocked', 'flooding', 'fire', 'broken',
  'collapse', 'exposed wire', 'gas leak', 'overflow', 'blood', 'dead', 'burst'
];

const MEDIUM_PRIORITY_KEYWORDS = [
  'bad', 'damaged', 'issue', 'problem', 'not working', 'multiple',
  'repeat', 'ongoing', 'weeks', 'months', 'broken', 'leaking', 'dirty'
];

function tokenize(text) {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
}

function classifyIssueType(description) {
  const tokens = tokenize(description);
  const text   = description.toLowerCase();
  for (const token of tokens) {
    if (ISSUE_TYPE_MAP[token]) return ISSUE_TYPE_MAP[token];
  }
  for (const [keyword, label] of Object.entries(ISSUE_TYPE_MAP)) {
    if (text.includes(keyword)) return label;
  }
  return 'General Municipal Issue';
}

function assignDepartment(description) {
  const tokens = tokenize(description);
  const text   = description.toLowerCase();
  for (const token of tokens) {
    if (DEPARTMENT_MAP[token]) return DEPARTMENT_MAP[token];
  }
  for (const [keyword, info] of Object.entries(DEPARTMENT_MAP)) {
    if (text.includes(keyword)) return info;
  }
  return { dept: 'General Municipal Services', emoji: '🏛️', color: '#6b7280' };
}

function calculatePriority(description) {
  const text  = description.toLowerCase();
  let   score = 0;
  for (const kw of HIGH_PRIORITY_KEYWORDS)  { if (text.includes(kw)) score += 3; }
  for (const kw of MEDIUM_PRIORITY_KEYWORDS) { if (text.includes(kw)) score += 1; }
  if (description.length > 200) score += 1;
  if (score >= 6) return { level: 'Critical', color: '#dc2626', icon: '🚨' };
  if (score >= 3) return { level: 'High',     color: '#ea580c', icon: '⚠️' };
  if (score >= 1) return { level: 'Medium',   color: '#ca8a04', icon: '📋' };
  return                 { level: 'Low',      color: '#16a34a', icon: '📝' };
}

function estimateResolutionDays(priorityLevel, department) {
  const baseDays = { Critical: 1, High: 3, Medium: 7, Low: 14 };
  const mult = {
    'Water Department': 0.8, 'Electricity Department': 0.9,
    'Sanitation Department': 1.0, 'Public Works Department': 1.5,
    'Parks & Recreation': 2.0, 'Public Safety': 0.5,
    'Municipal Services': 1.2, 'General Municipal Services': 1.5
  };
  return Math.ceil((baseDays[priorityLevel] || 7) * (mult[department] || 1.0));
}

function generateTicketId() {
  const datePart   = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = Math.random().toString(36).substr(2, 4).toUpperCase();
  return `AMR-${datePart}-${randomPart}`;
}

function processComplaint(rawComplaint) {
  const { name, description, location, latitude, longitude, photoPath } = rawComplaint;

  const issueType               = classifyIssueType(description);
  const department              = assignDepartment(description);
  const priority                = calculatePriority(description);
  const estimatedResolutionDays = estimateResolutionDays(priority.level, department.dept);
  const ticketId                = generateTicketId();

  const processed = {
    ticketId, name, issueType, description, location,
    latitude:  latitude  || null,
    longitude: longitude || null,
    photoPath: photoPath || null,
    department, priority, estimatedResolutionDays,
    status: 'Pending',
    statusHistory: [{
      status:    'Pending',
      timestamp: new Date().toISOString(),
      note:      'Complaint received and auto-classified by AI agent'
    }],
    submittedAt: new Date().toISOString(),
    updatedAt:   new Date().toISOString(),
  };

  processed.aiSummary = [
    `AI Agent analyzed the description and auto-classified this as: "${issueType}".`,
    `Priority set to ${priority.level} based on urgency keyword analysis.`,
    `Routed to ${department.dept} for resolution.`,
    `Estimated resolution within ${estimatedResolutionDays} working day(s).`
  ].join(' ');

  return processed;
}

module.exports = { processComplaint, classifyIssueType };