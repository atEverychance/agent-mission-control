export interface Agent {
  id: string;
  name: string;
  emoji: string;
  role: string;
  status: 'active' | 'idle' | 'sleeping' | 'error';
  model: string;
  sessionKey?: string;
  pheromoneCount: number;
  highPriorityPheromones: number;
  lastMessage?: string;
  lastActiveAt: Date;
  tokens?: number;
  messages?: number;
}

export interface Pheromone {
  id: string;
  type: 'alert' | 'digest' | 'request' | 'completion' | 'info';
  from: string;
  fromEmoji?: string;
  to: string;
  message: string;
  priority: 'high' | 'normal' | 'low';
  createdAt: Date;
  status: 'unacknowledged' | 'acknowledged' | 'archived';
  context?: string;
}

export interface LiveSession {
  key: string;
  kind: string;
  agentName: string;
  model: string;
  tokens: number;
  messages: number;
  startedAt: Date;
  updatedAt: Date;
  recentMessages?: string[];
}
