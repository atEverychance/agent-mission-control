import { execSync } from 'child_process';
import { LiveSession, Agent } from '../types';
import { countPheromones, getAgentEmoji } from './pheromones';

/**
 * Get all active sessions from OpenClaw
 */
export async function getSessions(): Promise<LiveSession[]> {
  try {
    const result = execSync('openclaw sessions list --json 2>/dev/null || echo "[]"', {
      encoding: 'utf-8',
      timeout: 10000
    });
    const data = JSON.parse(result);
    
    if (!data.sessions || !Array.isArray(data.sessions)) {
      return [];
    }
    
    return data.sessions.map(parseSession).filter(Boolean);
  } catch (e) {
    console.error('Failed to get sessions:', e);
    return [];
  }
}

/**
 * Parse session data from OpenClaw
 */
function parseSession(s: any): LiveSession | null {
  if (!s || !s.sessionId) return null;
  
  const agentName = extractAgentName(s);
  
  return {
    key: s.sessionId || s.key || 'unknown',
    kind: s.kind || 'unknown',
    agentName: agentName,
    model: s.model || 'unknown',
    tokens: s.totalTokens || s.tokens || 0,
    messages: s.totalMessages || s.messages || estimateMessages(s.totalTokens),
    startedAt: s.createdAt ? new Date(s.createdAt) : new Date(),
    updatedAt: s.updatedAt ? new Date(s.updatedAt) : new Date(),
    recentMessages: s.recentMessages || []
  };
}

/**
 * Extract agent name from session
 */
function extractAgentName(s: any): string {
  const key = s.sessionId || s.key || '';
  const label = s.label || s.displayName || '';
  
  // Try to extract from session key
  if (key.includes('trendspotter')) return 'trendspotter';
  if (key.includes('dr-mito')) return 'dr-mito';
  if (key.includes('wordsmith')) return 'wordsmith';
  if (key.includes('latreis') || key.includes('main')) return 'latreis';
  
  // Try to extract from label
  if (label.includes('trendspotter')) return 'trendspotter';
  if (label.includes('dr-mito')) return 'dr-mito';
  if (label.includes('wordsmith')) return 'wordsmith';
  if (label.includes('latreis') || label.includes('main')) return 'latreis';
  
  // Try to extract from additional fields
  if (s.additional?.agentName) return s.additional.agentName;
  
  // Default
  return 'unknown';
}

/**
 * Get all agents with their status
 */
export async function getAgents(): Promise<Agent[]> {
  const sessions = await getSessions();
  const agentList: Agent[] = [];
  
  // Known agents in the system
  const knownAgents = [
    { id: 'latreis', name: 'Latreis', emoji: '🐾', role: 'Chief of Staff' },
    { id: 'trendspotter', name: 'trendspotter', emoji: '🐝', role: 'Intelligence' },
    { id: 'dr-mito', name: 'dr-mito', emoji: '🧬', role: 'Health Research' },
    { id: 'wordsmith', name: 'wordsmith', emoji: '✒️', role: 'Content' }
  ];
  
  // Create agent entries for known agents
  for (const known of knownAgents) {
    const session = sessions.find(s => s.agentName === known.id);
    const pheromones = countPheromones(known.id);
    
    agentList.push({
      id: known.id,
      name: known.name,
      emoji: known.emoji,
      role: known.role,
      status: session ? 'active' : 'idle',
      model: session?.model || 'unknown',
      sessionKey: session?.key,
      pheromoneCount: pheromones.total,
      highPriorityPheromones: pheromones.highPriority,
      lastMessage: session ? `Active in ${session.kind}` : undefined,
      lastActiveAt: session?.updatedAt || new Date(),
      tokens: session?.tokens,
      messages: session?.messages
    });
  }
  
  // Add any additional agents from sessions
  for (const session of sessions) {
    if (!agentList.find(a => a.id === session.agentName)) {
      const pheromones = countPheromones(session.agentName);
      agentList.push({
        id: session.agentName,
        name: session.agentName,
        emoji: getAgentEmoji(session.agentName),
        role: 'Unknown',
        status: 'active',
        model: session.model,
        sessionKey: session.key,
        pheromoneCount: pheromones.total,
        highPriorityPheromones: pheromones.highPriority,
        lastMessage: `Active in ${session.kind}`,
        lastActiveAt: session.updatedAt,
        tokens: session.tokens,
        messages: session.messages
      });
    }
  }
  
  return agentList.sort((a, b) => {
    // Sort by status (active first), then by high priority pheromones
    if (a.status === 'active' && b.status !== 'active') return -1;
    if (b.status === 'active' && a.status !== 'active') return 1;
    return b.highPriorityPheromones - a.highPriorityPheromones;
  });
}

/**
 * Get details for a specific agent
 */
export async function getAgent(agentId: string): Promise<Agent | null> {
  const agents = await getAgents();
  return agents.find(a => a.id === agentId) || null;
}

/**
 * Wake an agent (run their cron job)
 */
export async function wakeAgent(agentId: string): Promise<boolean> {
  try {
    // Map agent IDs to cron job names
    const cronMap: { [key: string]: string } = {
      'trendspotter': 'trendspotter-ai',
      'dr-mito': 'dr-mito-wake',
      'wordsmith': 'wordsmith-process'
    };
    
    const cronId = cronMap[agentId];
    if (!cronId) {
      console.log(`No cron job found for agent ${agentId}`);
      return false;
    }
    
    execSync(`openclaw cron run ${cronId}`, {
      encoding: 'utf-8',
      timeout: 30000
    });
    
    return true;
  } catch (e) {
    console.error(`Failed to wake agent ${agentId}:`, e);
    return false;
  }
}

/**
 * Kill a session
 */
export async function killSession(sessionKey: string): Promise<boolean> {
  try {
    // Note: OpenClaw may not have a direct kill command
    // This is a placeholder for future implementation
    console.log(`Kill session requested: ${sessionKey}`);
    return false;
  } catch (e) {
    console.error(`Failed to kill session ${sessionKey}:`, e);
    return false;
  }
}

/**
 * Get recent messages from a session
 */
export async function getSessionMessages(sessionKey: string): Promise<string[]> {
  try {
    // This would require OpenClaw to support message retrieval
    // For now, return empty array
    return [];
  } catch (e) {
    console.error(`Failed to get messages for ${sessionKey}:`, e);
    return [];
  }
}

/**
 * Estimate message count from tokens (rough approximation)
 */
function estimateMessages(tokens: number): number {
  return Math.round(tokens / 500);
}

// ============ NEW: Activity Feed ============

export interface AgentActivity {
  agentName: string;
  agentEmoji: string;
  action: string;
  timestamp: Date;
  sessionKey: string;
}

/**
 * Get current agent activities for the activity feed
 */
export async function getAgentActivities(): Promise<AgentActivity[]> {
  try {
    const result = execSync('openclaw sessions list --json 2>/dev/null || echo "[]"', {
      encoding: 'utf-8',
      timeout: 10000
    });
    const data = JSON.parse(result);
    
    if (!data.sessions || !Array.isArray(data.sessions)) {
      return [];
    }
    
    const activities: AgentActivity[] = data.sessions.map((session: any) => ({
      agentName: extractAgentName(session),
      agentEmoji: getAgentEmoji(extractAgentName(session)),
      action: `Active in ${session.kind || 'session'}`,
      timestamp: session.updatedAt ? new Date(session.updatedAt) : new Date(),
      sessionKey: session.sessionId || session.key || 'unknown'
    }));
    
    return activities.sort((a, b) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  } catch (e) {
    console.error('Failed to get agent activities:', e);
    return [];
  }
}

// ============ NEW: Task Queue (Cron) ============

export interface CronJob {
  id: string;
  name: string;
  schedule: string;
  enabled: boolean;
  lastRun?: Date;
  status?: 'success' | 'failed' | 'running';
}

export interface CronJobRun {
  id: string;
  jobId: string;
  status: 'success' | 'failed' | 'running';
  startedAt: Date;
  finishedAt?: Date;
  duration?: number;
}

/**
 * Get list of cron jobs
 */
export async function getCronJobs(): Promise<CronJob[]> {
  try {
    const result = execSync('openclaw cron list --json 2>/dev/null || echo "[]"', {
      encoding: 'utf-8',
      timeout: 10000
    });
    const data = JSON.parse(result);
    
    if (!data.jobs || !Array.isArray(data.jobs)) {
      return [];
    }
    
    return data.jobs.map((job: any) => ({
      id: job.id || job.name || 'unknown',
      name: job.name || job.id || 'unknown',
      schedule: job.schedule || 'manual',
      enabled: job.enabled !== false,
      lastRun: job.lastRun ? new Date(job.lastRun) : undefined,
      status: job.lastStatus
    }));
  } catch (e) {
    console.error('Failed to get cron jobs:', e);
    return [];
  }
}

/**
 * Get recent runs for a cron job
 */
export async function getCronJobRuns(jobId: string, limit: number = 10): Promise<CronJobRun[]> {
  try {
    const result = execSync(`openclaw cron runs "${jobId}" --json 2>/dev/null || echo "[]"`, {
      encoding: 'utf-8',
      timeout: 10000
    });
    const data = JSON.parse(result);
    
    if (!data.runs || !Array.isArray(data.runs)) {
      return [];
    }
    
    return data.runs.slice(0, limit).map((run: any) => ({
      id: run.id || Math.random().toString(36),
      jobId: jobId,
      status: run.status || 'failed',
      startedAt: run.startedAt ? new Date(run.startedAt) : new Date(),
      finishedAt: run.finishedAt ? new Date(run.finishedAt) : undefined,
      duration: run.duration
    }));
  } catch (e) {
    console.error('Failed to get cron job runs:', e);
    return [];
  }
}

/**
 * Trigger a cron job manually
 */
export async function triggerCronJob(jobId: string): Promise<boolean> {
  try {
    execSync(`openclaw cron run "${jobId}"`, {
      encoding: 'utf-8',
      timeout: 30000
    });
    return true;
  } catch (e) {
    console.error(`Failed to trigger cron job ${jobId}:`, e);
    return false;
  }
}

// ============ NEW: System Status ============

export interface SystemStatus {
  gatewayStatus: 'running' | 'stopped' | 'unknown';
  connectedNodes: number;
  lastHeartbeat: Date;
  version?: string;
}

/**
 * Get system status from OpenClaw
 */
export async function getSystemStatus(): Promise<SystemStatus> {
  try {
    const result = execSync('openclaw status --json 2>/dev/null || echo "{}"', {
      encoding: 'utf-8',
      timeout: 10000
    });
    const data = JSON.parse(result);
    
    return {
      gatewayStatus: data.gateway?.status === 'running' ? 'running' : 
                     data.gateway?.status === 'stopped' ? 'stopped' : 'unknown',
      connectedNodes: data.nodes ? data.nodes.length : 0,
      lastHeartbeat: data.gateway?.lastHeartbeat ? new Date(data.gateway.lastHeartbeat) : new Date(),
      version: data.version
    };
  } catch (e) {
    console.error('Failed to get system status:', e);
    return {
      gatewayStatus: 'unknown',
      connectedNodes: 0,
      lastHeartbeat: new Date()
    };
  }
}

// ============ NEW: Token Spend ============

export interface TokenSpend {
  agentId: string;
  agentName: string;
  agentEmoji: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  cost: number; // USD
  date: Date;
}

/**
 * Get token spend by agent (today)
 */
export async function getTokenSpend(): Promise<TokenSpend[]> {
  try {
    const result = execSync('openclaw sessions list --json 2>/dev/null || echo "[]"', {
      encoding: 'utf-8',
      timeout: 10000
    });
    const data = JSON.parse(result);
    
    if (!data.sessions || !Array.isArray(data.sessions)) {
      return [];
    }
    
    // Aggregate by agent
    const agentUsage: { [key: string]: { inputTokens: number; outputTokens: number } } = {};
    
    data.sessions.forEach((session: any) => {
      const agentName = extractAgentName(session);
      if (!agentUsage[agentName]) {
        agentUsage[agentName] = { inputTokens: 0, outputTokens: 0 };
      }
      // Assume 50/50 split if not specified
      const total = session.totalTokens || session.tokens || 0;
      agentUsage[agentName].inputTokens += Math.round(total * 0.5);
      agentUsage[agentName].outputTokens += Math.round(total * 0.5);
    });
    
    // Calculate costs: $2.50/1M input, $7.50/1M output
    const spendData: TokenSpend[] = Object.entries(agentUsage).map(([agentId, usage]) => ({
      agentId,
      agentName: agentId,
      agentEmoji: getAgentEmoji(agentId),
      inputTokens: usage.inputTokens,
      outputTokens: usage.outputTokens,
      totalTokens: usage.inputTokens + usage.outputTokens,
      cost: (usage.inputTokens / 1000000) * 2.50 + (usage.outputTokens / 1000000) * 7.50,
      date: new Date()
    }));
    
    return spendData.sort((a, b) => b.cost - a.cost);
  } catch (e) {
    console.error('Failed to get token spend:', e);
    return [];
  }
}
