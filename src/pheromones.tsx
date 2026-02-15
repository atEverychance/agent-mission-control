import { List, ActionPanel, Action, Icon, showToast, Toast } from "@raycast/api";
import { usePromise } from "@raycast/utils";
import { useCallback } from "react";
import { getPheromones, acknowledgePheromone, getPriorityIcon } from "./utils/pheromones";

export default function Command() {
  const { data: pheromones, isLoading, revalidate } = usePromise(async () => {
    return getPheromones('latreis');
  });

  const handleAck = useCallback((id: string) => {
    acknowledgePheromone(id);
    revalidate();
    showToast({ style: Toast.Style.Success, title: "Acknowledged" });
  }, [revalidate]);

  const highPriority = pheromones?.filter(p => p.priority === 'high') || [];
  const normalPriority = pheromones?.filter(p => p.priority === 'normal') || [];
  const lowPriority = pheromones?.filter(p => p.priority === 'low') || [];

  return (
    <List
      navigationTitle="📨 Pheromones"
      searchBarPlaceholder="Filter pheromones..."
      isLoading={isLoading}
    >
      {highPriority.length > 0 && (
        <List.Section title={`🔴 High Priority (${highPriority.length})`}>
          {highPriority.map((p) => (
            <List.Item
              key={p.id}
              title={p.message}
              subtitle={`From ${p.fromEmoji || '🤖'} ${p.from}`}
              accessories={[{ tag: p.type }]}
              actions={
                <ActionPanel>
                  <Action
                    title="Acknowledge"
                    icon={Icon.Checkmark}
                    onAction={() => handleAck(p.id)}
                  />
                </ActionPanel>
              }
            />
          ))}
        </List.Section>
      )}
      
      {normalPriority.length > 0 && (
        <List.Section title={`🟡 Normal (${normalPriority.length})`}>
          {normalPriority.map((p) => (
            <List.Item
              key={p.id}
              title={p.message}
              subtitle={`From ${p.fromEmoji || '🤖'} ${p.from}`}
              accessories={[{ tag: p.type }]}
              actions={
                <ActionPanel>
                  <Action
                    title="Acknowledge"
                    icon={Icon.Checkmark}
                    onAction={() => handleAck(p.id)}
                  />
                </ActionPanel>
              }
            />
          ))}
        </List.Section>
      )}
      
      {lowPriority.length > 0 && (
        <List.Section title={`🟢 Low Priority (${lowPriority.length})`}>
          {lowPriority.map((p) => (
            <List.Item
              key={p.id}
              title={p.message}
              subtitle={`From ${p.fromEmoji || '🤖'} ${p.from}`}
              accessories={[{ tag: p.type }]}
              actions={
                <ActionPanel>
                  <Action
                    title="Acknowledge"
                    icon={Icon.Checkmark}
                    onAction={() => handleAck(p.id)}
                  />
                </ActionPanel>
              }
            />
          ))}
        </List.Section>
      )}
      
      {pheromones?.length === 0 && (
        <List.EmptyView
          title="No Pheromones"
          description="All caught up! No signals waiting for you."
          icon={Icon.Message}
        />
      )}
    </List>
  );
}
