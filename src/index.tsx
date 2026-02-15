import { List, ActionPanel, Action, Icon, showToast, Toast, Detail } from "@raycast/api";
import { usePromise } from "@raycast/utils";
import { useState, useCallback } from "react";
import { Agent, Pheromone } from "./types";
import { getAgents, wakeAgent } from "./utils/openclaw";
import { getPheromones, acknowledgePheromone, getPriorityIcon } from "./utils/pheromones";

export default function Command() {
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
  const [view, setView] = useState<"agents" | "pheromones">("agents");

  const { data: agents, isLoading: agentsLoading, revalidate: revalidateAgents } = usePromise(async () => {
    return await getAgents();
  });

  const { data: pheromones, isLoading: pheromonesLoading, revalidate: revalidatePheromones } = usePromise(
    (agentId?: string) => {
      if (agentId) {
        const allPheromones = getPheromones(agentId);
        return Promise.resolve(allPheromones.filter(p => p.to === agentId || p.to === 'broadcast'));
      }
      return Promise.resolve(getPheromones('latreis'));
    },
    [selectedAgent?.id]
  );

  const totalPheromones = agents?.reduce((sum, a) => sum + a.pheromoneCount, 0) || 0;
  const highPriorityPheromones = agents?.reduce((sum, a) => sum + a.highPriorityPheromones, 0) || 0;

  const handleWake = useCallback(async (agent: Agent) => {
    const toast = await showToast({ style: Toast.Style.Animated, title: `Waking ${agent.name}...` });
    
    const success = await wakeAgent(agent.id);
    
    if (success) {
      toast.style = Toast.Style.Success;
      toast.title = `${agent.name} is waking up!`;
      revalidateAgents();
    } else {
      toast.style = Toast.Style.Failure;
      toast.title = `Failed to wake ${agent.name}`;
    }
  }, [revalidateAgents]);

  const handleAckPheromone = useCallback(async (pheromone: Pheromone) => {
    acknowledgePheromone(pheromone.id);
    revalidatePheromones();
    revalidateAgents();
    showToast({ style: Toast.Style.Success, title: "Pheromone acknowledged" });
  }, [revalidatePheromones, revalidateAgents]);

  if (view === "pheromones") {
    return (
      <List
        navigationTitle="📨 Pheromones"
        searchBarPlaceholder="Filter pheromones..."
        isLoading={pheromonesLoading}
      >
        <List.Section title={`🔴 High Priority`}>
          {pheromones
            ?.filter(p => p.priority === 'high')
            .map((pheromone) => (
              <List.Item
                key={pheromone.id}
                title={pheromone.message}
                subtitle={`From ${pheromone.fromEmoji || '🤖'} ${pheromone.from}`}
                accessories={[{ tag: pheromone.type }]}
                actions={
                  <ActionPanel>
                    <Action
                      title="Acknowledge"
                      icon={Icon.Checkmark}
                      onAction={() => handleAckPheromone(pheromone)}
                    />
                    <Action
                      title="Back to Agents"
                      icon={Icon.ArrowLeft}
                      shortcut={{ modifiers: ["cmd"], key: "[" }}
                      onAction={() => setView("agents")}
                    />
                  </ActionPanel>
                }
              />
            ))}
        </List.Section>
        
        <List.Section title={`🟡 Normal Priority`}>
          {pheromones
            ?.filter(p => p.priority === 'normal')
            .map((pheromone) => (
              <List.Item
                key={pheromone.id}
                title={pheromone.message}
                subtitle={`From ${pheromone.fromEmoji || '🤖'} ${pheromone.from}`}
                accessories={[{ tag: pheromone.type }]}
                actions={
                  <ActionPanel>
                    <Action
                      title="Acknowledge"
                      icon={Icon.Checkmark}
                      onAction={() => handleAckPheromone(pheromone)}
                    />
                    <Action
                      title="Back to Agents"
                      icon={Icon.ArrowLeft}
                      shortcut={{ modifiers: ["cmd"], key: "[" }}
                      onAction={() => setView("agents")}
                    />
                  </ActionPanel>
                }
              />
            ))}
        </List.Section>
        
        <List.Section title={`🟢 Low Priority`}>
          {pheromones
            ?.filter(p => p.priority === 'low')
            .map((pheromone) => (
              <List.Item
                key={pheromone.id}
                title={pheromone.message}
                subtitle={`From ${pheromone.fromEmoji || '🤖'} ${pheromone.from}`}
                accessories={[{ tag: pheromone.type }]}
                actions={
                  <ActionPanel>
                    <Action
                      title="Acknowledge"
                      icon={Icon.Checkmark}
                      onAction={() => handleAckPheromone(pheromone)}
                    />
                    <Action
                      title="Back to Agents"
                      icon={Icon.ArrowLeft}
                      shortcut={{ modifiers: ["cmd"], key: "[" }}
                      onAction={() => setView("agents")}
                    />
                  </ActionPanel>
                }
              />
            ))}
        </List.Section>
      </List>
    );
  }

  return (
    <List
      navigationTitle="🔭 Agent Observatory"
      searchBarPlaceholder="Search agents or filter by status..."
      isLoading={agentsLoading}
      isShowingDetail
      selectedItemId={selectedAgent?.id}
      onSelectionChange={(id) => {
        const agent = agents?.find(a => a.id === id);
        setSelectedAgent(agent || null);
      }}
    >
      <List.Section title={`Agents`} subtitle={`${totalPheromones} pheromones · ${highPriorityPheromones} high priority`}>
        {agents?.map((agent) => (
          <List.Item
            key={agent.id}
            id={agent.id}
            title={`${agent.emoji} ${agent.name}`}
            subtitle={`${agent.role}`}
            accessories={[
              {
                tag: agent.status === 'active' ? '🟢 Active' : 
                     agent.status === 'idle' ? '⏸️ Idle' : 
                     agent.status === 'error' ? '🔴 Error' : '⚪ Unknown',
                tooltip: `Status: ${agent.status}`
              },
              ...(agent.highPriorityPheromones > 0 ? [{
                icon: Icon.Exclamationmark,
                text: `${agent.highPriorityPheromones}`,
                tooltip: `${agent.highPriorityPheromones} high priority pheromones`
              }] : []),
              ...(agent.pheromoneCount > 0 ? [{
                icon: Icon.Message,
                text: `${agent.pheromoneCount}`,
                tooltip: `${agent.pheromoneCount} total pheromones`
              }] : []),
              ...(agent.status === 'active' ? [{
                text: `${Math.round((agent.tokens || 0) / 1000)}k tokens`,
                tooltip: `${agent.tokens} tokens used`
              }] : [])
            ]}
            detail={
              <List.Item.Detail
                markdown={getAgentDetailMarkdown(agent)}
              />
            }
            actions={
              <ActionPanel>
                <Action
                  title="Wake Agent"
                  icon={Icon.Bolt}
                  shortcut={{ modifiers: ["cmd"], key: "w" }}
                  onAction={() => handleWake(agent)}
                />
                <Action
                  title="View Pheromones"
                  icon={Icon.Message}
                  shortcut={{ modifiers: ["cmd"], key: "p" }}
                  onAction={() => {
                    setSelectedAgent(agent);
                    setView("pheromones");
                  }}
                />
                <Action
                  title="Refresh"
                  icon={Icon.ArrowClockwise}
                  shortcut={{ modifiers: ["cmd"], key: "r" }}
                  onAction={revalidateAgents}
                />
              </ActionPanel>
            }
          />
        ))}
      </List.Section>
    </List>
  );
}

function getAgentDetailMarkdown(agent: Agent): string {
  const statusEmoji = agent.status === 'active' ? '🟢' : 
                      agent.status === 'idle' ? '⏸️' : 
                      agent.status === 'error' ? '🔴' : '⚪';
  
  const pheromoneSection = agent.pheromoneCount > 0 
    ? `## 📨 Pheromones

**Total:** ${agent.pheromoneCount} waiting  
**High Priority:** ${agent.highPriorityPheromones}

` : '';
  
  const sessionSection = agent.status === 'active' && agent.sessionKey
    ? `## 🔥 Current Session

**Session:** \`${agent.sessionKey}\`  
**Model:** ${agent.model}  
**Tokens:** ${agent.tokens?.toLocaleString() || 'N/A'}  
**Messages:** ${agent.messages || 'N/A'}  
**Last Active:** ${agent.lastActiveAt?.toLocaleTimeString()}

`
    : agent.status === 'idle' 
      ? `## 💤 Status

**Last Active:** ${agent.lastActiveAt?.toLocaleString()}

`
      : '';

  return `# ${agent.emoji} ${agent.name}

**Role:** ${agent.role}  
**Status:** ${statusEmoji} ${agent.status.charAt(0).toUpperCase() + agent.status.slice(1)}

${pheromoneSection}${sessionSection}---

*Agent ID: \`${agent.id}\`*
`;
}
