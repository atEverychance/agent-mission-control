import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { Pheromone } from '../types';

const PHEROMONE_DIR = path.join(os.homedir(), 'clawd/pheromones/active');
const BROADCAST_DIR = path.join(os.homedir(), 'clawd/pheromones/broadcast');

/**
 * Get all pheromones for a recipient (or broadcast)
 */
export function getPheromones(recipient: string = 'latreis'): Pheromone[] {
  const pheromones: Pheromone[] = [];
  
  // Read direct pheromones
  if (fs.existsSync(PHEROMONE_DIR)) {
    const files = fs.readdirSync(PHEROMONE_DIR).filter(f => f.endsWith('.json'));
    for (const file of files) {
      try {
        const content = fs.readFileSync(path.join(PHEROMONE_DIR, file), 'utf-8');
        const p = JSON.parse(content);
        if (p.to === recipient || p.to === 'broadcast') {
          pheromones.push(parsePheromone(p));
        }
      } catch (e) {
        console.error(`Failed to parse pheromone ${file}:`, e);
      }
    }
  }
  
  // Read broadcasts
  if (fs.existsSync(BROADCAST_DIR)) {
    const files = fs.readdirSync(BROADCAST_DIR).filter(f => f.endsWith('.json'));
    for (const file of files) {
      try {
        const content = fs.readFileSync(path.join(BROADCAST_DIR, file), 'utf-8');
        const p = JSON.parse(content);
        if (p.status !== 'acknowledged') {
          pheromones.push(parsePheromone(p));
        }
      } catch (e) {
        console.error(`Failed to parse broadcast ${file}:`, e);
      }
    }
  }
  
  // Sort by priority (high first) then by date (newest first)
  return pheromones.sort((a, b) => {
    if (a.priority === 'high' && b.priority !== 'high') return -1;
    if (b.priority === 'high' && a.priority !== 'high') return 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

/**
 * Count pheromones by priority for an agent
 */
export function countPheromones(agentId: string): { total: number; highPriority: number } {
  const pheromones = getPheromones(agentId);
  return {
    total: pheromones.length,
    highPriority: pheromones.filter(p => p.priority === 'high').length
  };
}

/**
 * Acknowledge a pheromone
 */
export function acknowledgePheromone(id: string): void {
  const paths = [
    path.join(PHEROMONE_DIR, `${id}.json`),
    path.join(BROADCAST_DIR, `${id}.json`)
  ];
  
  for (const p of paths) {
    if (fs.existsSync(p)) {
      try {
        const content = fs.readFileSync(p, 'utf-8');
        const pheromone = JSON.parse(content);
        pheromone.status = 'acknowledged';
        pheromone.acknowledged_at = new Date().toISOString();
        fs.writeFileSync(p, JSON.stringify(pheromone, null, 2));
        return;
      } catch (e) {
        console.error(`Failed to acknowledge pheromone ${id}:`, e);
      }
    }
  }
}

/**
 * Parse pheromone from JSON
 */
function parsePheromone(p: any): Pheromone {
  return {
    id: p.id || generateId(),
    type: p.type || 'info',
    from: p.from || 'unknown',
    fromEmoji: p.fromEmoji || getAgentEmoji(p.from),
    to: p.to || 'broadcast',
    message: p.message || p.task || p.content || 'No message',
    priority: p.priority || 'normal',
    createdAt: new Date(p.created_at || p.createdAt || Date.now()),
    status: p.status || 'unacknowledged',
    context: p.context
  };
}

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export function getAgentEmoji(agentName: string): string {
  const emojiMap: { [key: string]: string } = {
    'latreis': '🐾',
    'trendspotter': '🐝',
    'dr-mito': '🧬',
    'wordsmith': '✒️',
    'main': '🐾',
    'bigbrain': '🧠',
    'writer': '✍️',
    'researcher': '🔬',
    'artist': '🎨',
    'coder': '💻'
  };
  return emojiMap[agentName.toLowerCase()] || '🤖';
}

export function getPriorityColor(priority: string): string {
  switch (priority) {
    case 'high':
      return '#FF453A'; // Red
    case 'normal':
      return '#FF9F0A'; // Orange/Yellow
    case 'low':
      return '#30D158'; // Green
    default:
      return '#98989D'; // Gray
  }
}

export function getPriorityIcon(priority: string): string {
  switch (priority) {
    case 'high':
      return '🔴';
    case 'normal':
      return '🟡';
    case 'low':
      return '🟢';
    default:
      return '⚪';
  }
}
