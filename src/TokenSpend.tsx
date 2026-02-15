import { List, Icon } from "@raycast/api";
import { usePromise } from "@raycast/utils";
import { getTokenSpend } from "./utils/openclaw";

export default function TokenSpendView() {
  const { data: spend, isLoading, revalidate } = usePromise(async () => {
    return await getTokenSpend();
  });

  if (isLoading) {
    return <List isLoading />;
  }

  const totalCost = spend?.reduce((sum, s) => sum + s.cost, 0) || 0;
  const totalTokens = spend?.reduce((sum, s) => sum + s.totalTokens, 0) || 0;

  return (
    <List
      navigationTitle="Token Spend"
      isLoading={isLoading}
    >
      <List.Section title="Summary">
        <List.Item
          title="Total Cost (Today)"
          subtitle={`$${totalCost.toFixed(4)}`}
          icon={{ source: Icon.CheckCircle, tintColor: 'green' }}
        />
        <List.Item
          title="Total Tokens"
          subtitle={`${totalTokens.toLocaleString()}`}
          icon={Icon.Tag}
        />
      </List.Section>

      <List.Section title="By Agent">
        {spend?.map((agent) => (
          <List.Item
            key={agent.agentId}
            title={`${agent.agentEmoji} ${agent.agentName}`}
            subtitle={`${agent.totalTokens.toLocaleString()} tokens`}
            accessories={[
              {
                text: `$${agent.cost.toFixed(4)}`,
                tooltip: `Cost: $${agent.cost.toFixed(4)}`
              }
            ]}
            icon={Icon.Circle}
          />
        ))}
      </List.Section>

      {(!spend || spend.length === 0) && (
        <List.EmptyView
          icon={Icon.Circle}
          title="No Token Data"
          description="No active sessions with token usage."
        />
      )}
    </List>
  );
}
