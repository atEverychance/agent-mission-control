import { List, Icon } from "@raycast/api";
import { usePromise } from "@raycast/utils";
import { getAgentActivities, AgentActivity } from "./utils/openclaw";

export default function ActivityFeed() {
  const { data: activities, isLoading, revalidate } = usePromise(async () => {
    return await getAgentActivities();
  });

  if (isLoading) {
    return <List isLoading />;
  }

  if (!activities || activities.length === 0) {
    return (
      <List>
        <List.EmptyView
          icon={Icon.Info}
          title="No Active Agents"
          description="All agents are idle. Trigger a cron job to wake them up."
        />
      </List>
    );
  }

  return (
    <List
      navigationTitle="Activity Feed"
      isLoading={isLoading}
    >
      <List.Section title={`Active Now (${activities.length})`}>
        {activities.map((activity, index) => (
          <List.Item
            key={`${activity.sessionKey}-${index}`}
            title={`${activity.agentEmoji} ${activity.agentName}`}
            subtitle={activity.action}
            accessories={[
              {
                text: formatTimeAgo(activity.timestamp),
                tooltip: activity.timestamp.toLocaleString()
              }
            ]}
            icon={Icon.Pause}
          />
        ))}
      </List.Section>
    </List>
  );
}

function formatTimeAgo(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);

  if (diffSec < 60) return 'just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHour < 24) return `${diffHour}h ago`;
  return date.toLocaleDateString();
}
