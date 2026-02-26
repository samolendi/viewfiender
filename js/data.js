/**
 * Skills interest data
 * Source: Design Strengths Quiz (February 2026)
 * Internal quiz scale (0–4) → display scale (1–5) by +1
 *
 * Category scores are the mean of subcategory display scores.
 */
const SKILLS_DATA = [
  {
    id: 'research',
    label: 'Research',
    color: '#4ECDC4',
    description: 'User research methods, synthesis, and insight generation — connecting with people to understand their needs.',
    score: 4.33,
    subcategories: [
      { label: 'Qualitative Research',  score: 4 },
      { label: 'Quantitative Research', score: 5 },
      { label: 'Research Synthesis',    score: 4 },
    ],
  },
  {
    id: 'interaction',
    label: 'Interaction Design',
    color: '#A78BFA',
    description: 'Information architecture, user flows, wireframing, and systems thinking — designing how things work.',
    score: 4.67,
    subcategories: [
      { label: 'IA & Flow Design',          score: 4 },
      { label: 'Wireframing & Prototyping', score: 5 },
      { label: 'Systems Thinking',          score: 5 },
    ],
  },
  {
    id: 'visual',
    label: 'Visual Design',
    color: '#F472B6',
    description: 'UI craft, design systems, and visual polish — making things look and feel excellent.',
    score: 4.0,
    subcategories: [
      { label: 'UI Polish & Refinement', score: 5 },
      { label: 'Design Systems',         score: 3 },
      { label: 'Creative Expression',    score: 4 },
    ],
  },
  {
    id: 'tech',
    label: 'Tech Skills',
    color: '#FB923C',
    description: 'Code literacy, AI tools, and design tooling — bridging design and engineering.',
    score: 5.0,
    subcategories: [
      { label: 'Code & Implementation', score: 5 },
      { label: 'AI & Automation',       score: 5 },
      { label: 'Design Tooling',        score: 5 },
    ],
  },
  {
    id: 'accessibility',
    label: 'Accessibility',
    color: '#34D399',
    description: 'WCAG compliance, inclusive design, and cognitive/sensory needs — designing for everyone.',
    score: 4.5,
    subcategories: [
      { label: 'Standards & Compliance', score: 4 },
      { label: 'Inclusive Design',       score: 5 },
    ],
  },
  {
    id: 'strategy',
    label: 'Strategy',
    color: '#FACC15',
    description: 'Problem framing, design vision, and business alignment — shaping what gets built and why.',
    score: 4.0,
    subcategories: [
      { label: 'Problem Framing', score: 3 },
      { label: 'Design Vision',   score: 5 },
    ],
  },
];
