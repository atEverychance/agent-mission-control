import { showToast, Toast, List, ActionPanel, Action, Icon, getPreferenceValues } from "@raycast/api";
import { usePromise } from "@raycast/utils";
import { useState, useEffect } from "react";
import { execSync } from "child_process";
import * as fs from "fs";
import * as path from "path";
import * as os from "os";

// Types
export interface SquadAgent {
  id: string;
  name: string;
  role: string;
  emoji: string;
  status: "active" | "idle" | "error" | "unknown";
  lastMessage?: string;
  inboxCount: number;
  pheromoneCount: number;
}

export interface ExistingAgent {
  id: string;
  name: string;
  type: "cron" | "config";
  schedule?: string;
  nextRun?: string;
  lastStatus: string;
  lastRun?: string;
  model?: string;
}

export interface LiveSession {
  key: string;
  kind: string;
  age: string;
  model: string;
  tokens: string;
}

export interface Pheromone {
  id: string;
  type: string;
  from: string;
  to: string;
  status: string;
  created_at: string;
  expires_at: string;
  ttl_hours: number;
  task?: string;
  message?: string;
  priority?: string;
  level?: string;
}

// Data fetching functions
export function getSquadAgents(): SquadAgent[] {
  const squadDir = path.join(os.homedir(), "clawd/agents/squad");
  const inboxDir = path.join(squadDir, "shared/inbox");
  
  const agents = [
    { id: "chief", name: "Chief", role: "CEO", emoji: "👑" },
    { id: "builder", name: "Builder", role: "Developer", emoji: "🛠️" },
    { id: "buzz", name: "Buzz", role: "Marketing", emoji: "📢" },
    { id: "helper", name: "Helper", role: "Support", emoji: "🎧" },
    { id: "bean", name: "Bean", role: "Finance", emoji: "💰" },
    { id: "ops", name: "Ops", role: "Operations", emoji: "⚙️" },
  ];

  return agents.map(agent => {
    // Count legacy inbox messages
    let inboxCount = 0;
    try {
      if (fs.existsSync(inboxDir)) {
        const files = fs.readdirSync(inboxDir);
        inboxCount = files.filter(f => f.startsWith(`to-${agent.id}-`)).length;
      }
    } catch (e) {
      // ignore
    }

    // Count pheromones for this agent
    let pheromoneCount = 0;
    try {
      const activeDir = path.join(os.homedir(), "clawd/pheromones/active");
      const broadcastDir = path.join(os.homedir(), "clawd/pheromones/broadcast");
      
      if (fs.existsSync(activeDir)) {
        const files = fs.readdirSync(activeDir);
        for (const f of files) {
          if (f.endsWith('.json')) {
            const content = JSON.parse(fs.readFileSync(path.join(activeDir, f), 'utf-8'));
            if (content.to === agent.id || content.to === "broadcast") {
              pheromoneCount++;
            }
          }
        }
      }
      
      // Also count broadcasts
      if (fs.existsSync(broadcastDir)) {
        const files = fs.readdirSync(broadcastDir);
        for (const f of files) {
          if (f.endsWith('.json')) {
            const content = JSON.parse(fs.readFileSync(path.join(broadcastDir, f), 'utf-8'));
            if (content.status !== "acknowledged") {
              pheromoneCount++;
            }
          }
        }
      }
    } catch (e) {
      // ignore
    }

    // Check for recent activity (simplified)
    const status: SquadAgent["status"] = (pheromoneCount > 0 || inboxCount > 0) ? "active" : "idle";

    return {
      ...agent,
      status,
      inboxCount,
      pheromoneCount,
    };
  });
}

export function getAgentPheromones(agentId: string): Pheromone[] {
  const pheromones: Pheromone[] = [];
  
  try {
    const activeDir = path.join(os.homedir(), "clawd/pheromones/active");
    const broadcastDir = path.join(os.homedir(), "clawd/pheromones/broadcast");
    
    // Read direct pheromones
    if (fs.existsSync(activeDir)) {
      const files = fs.readdirSync(activeDir);
      for (const f of files) {
        if (f.endsWith('.json')) {
          const content = JSON.parse(fs.readFileSync(path.join(activeDir, f), 'utf-8'));
          if (content.to === agentId) {
            pheromones.push(content);
          }
        }
      }
    }
    
    // Read broadcasts
    if (fs.existsSync(broadcastDir)) {
      const files = fs.readdirSync(broadcastDir);
      for (const f of files) {
        if (f.endsWith('.json')) {
          const content = JSON.parse(fs.readFileSync(path.join(broadcastDir, f), 'utf-8'));
          if (content.status !== "acknowledged") {
            pheromones.push(content);
          }
        }
      }
    }
  } catch (e) {
    console.error("Error reading pheromones:", e);
  }
  
  // Sort by created_at desc
  return pheromones.sort((a, b) => 
    new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

export function getExistingAgents(): ExistingAgent[] {
  const jobsPath = path.join(os.homedir(), ".openclaw/cron/jobs.json");
  const agents: ExistingAgent[] = [];

  try {
    if (fs.existsSync(jobsPath)) {
      const data = JSON.parse(fs.readFileSync(jobsPath, "utf-8"));
      if (data.jobs) {
        data.jobs.forEach((job: any) => {
          agents.push({
            id: job.id,
            name: job.name,
            type: "cron",
            schedule: job.schedule?.expr,
            nextRun: job.state?.nextRunAtMs ? new Date(job.state.nextRunAtMs).toLocaleString() : undefined,
            lastStatus: job.state?.lastStatus || "unknown",
            lastRun: job.state?.lastRunAtMs ? new Date(job.state.lastRunAtMs).toLocaleString() : undefined,
            model: job.payload?.model,
          });
        });
      }
    }
  } catch (e) {
    console.error("Error reading jobs:", e);
  }

  return agents;
}

export function getLiveSessions(): LiveSession[] {
  try {
    const output = execSync("openclaw status --json 2>/dev/null || echo '[]'", { 
      encoding: "utf-8",
      timeout: 5000 
    });
    const data = JSON.parse(output);
    
    if (data.sessions) {
      return data.sessions.map((s: any) => ({
        key: s.key || "unknown",
        kind: s.kind || "unknown",
        age: s.age || "unknown",
        model: s.model || "unknown",
        tokens: s.tokens || "unknown",
      }));
    }
  } catch (e) {
    console.error("Error getting sessions:", e);
  }
  return [];
}

export function wakeAgent(agentId: string): boolean {
  try {
    // Leave a pheromone to wake the agent
    const result = execSync(
      `pheromone create --to ${agentId} --from system --type task_assignment --task "Wake up and check your heartbeat" --priority high`,
      { encoding: "utf-8", timeout: 5000 }
    );
    
    showToast({
      style: Toast.Style.Success,
      title: `Waking ${agentId}...`,
      message: "Pheromone signal sent",
    });
    return true;
  } catch (e) {
    showToast({
      style: Toast.Style.Failure,
      title: "Failed to wake agent",
      message: String(e),
    });
  }
  return false;
}

export function viewAgentLogs(agentId: string): string {
  try {
    const reportDir = path.join(os.homedir(), "clawd/agents/squad/shared/reports");
    const files = fs.readdirSync(reportDir).filter(f => f.includes(agentId));
    if (files.length > 0) {
      const latest = files.sort().reverse()[0];
      return fs.readFileSync(path.join(reportDir, latest), "utf-8");
    }
  } catch (e) {
    // ignore
  }
  return "No logs found";
}

export function getPheromoneStats() {
  try {
    const output = execSync("pheromone status 2>/dev/null || echo 'Error'", {
      encoding: "utf-8",
      timeout: 5000
    });
    return output;
  } catch (e) {
    return "Could not fetch pheromone stats";
  }
}

export function acknowledgePheromone(pheromoneId: string, by?: string): boolean {
  try {
    const result = execSync(
      `pheromone ack ${pheromoneId}${by ? ` --by "${by}"` : ""}`,
      { encoding: "utf-8", timeout: 5000 }
    );
    showToast({
      style: Toast.Style.Success,
      title: "Pheromone acknowledged",
      message: "Moved to archive",
    });
    return true;
  } catch (e) {
    showToast({
      style: Toast.Style.Failure,
      title: "Failed to acknowledge",
      message: String(e),
    });
    return false;
  }
}
