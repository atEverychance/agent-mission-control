import { List, Icon } from "@raycast/api";
import { usePromise } from "@raycast/utils";
import { getSystemStatus } from "./utils/openclaw";

export default function SystemStatusView() {
  const { data: status, isLoading, revalidate } = usePromise(async () => {
    return await getSystemStatus();
  });

  if (isLoading) {
    return <List isLoading />;
  }

  const statusColor = status?.gatewayStatus === 'running' ? 'green' : 
                      status?.gatewayStatus === 'stopped' ? 'red' : 
                      'gray';
  const statusIcon = status?.gatewayStatus === 'running' ? Icon.Checkmark : 
                     status?.gatewayStatus === 'stopped' ? Icon.XMarkCircle : 
                     Icon.QuestionMark;

  return (
    <List
      navigationTitle="System Status"
      isLoading={isLoading}
    >
      <List.Section title="Gateway">
        <List.Item
          title="Gateway Status"
          subtitle={status?.gatewayStatus === 'running' ? 'Running' : 
                   status?.gatewayStatus === 'stopped' ? 'Stopped' : 'Unknown'}
          icon={{ source: statusIcon, tintColor: statusColor }}
          accessories={[
            { tag: { value: status?.gatewayStatus || 'unknown', color: statusColor } }
          ]}
        />
        <List.Item
          title="Version"
          subtitle={status?.version || 'Unknown'}
          icon={Icon.Info}
        />
      </List.Section>

      <List.Section title="Infrastructure">
        <List.Item
          title="Connected Nodes"
          subtitle={`${status?.connectedNodes || 0} nodes`}
          icon={Icon.Cloud}
        />
        <List.Item
          title="Last Heartbeat"
          subtitle={status?.lastHeartbeat ? formatTimeAgo(status.lastHeartbeat) : 'Unknown'}
          icon={Icon.Heart}
          accessories={[
            { text: status?.lastHeartbeat?.toLocaleTimeString() || '--' }
          ]}
        />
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
