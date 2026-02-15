import { List, Icon, ActionPanel, Action, showToast, Toast } from "@raycast/api";
import { usePromise } from "@raycast/utils";
import { useState } from "react";
import { getCronJobs, getCronJobRuns, triggerCronJob } from "./utils/openclaw";

export default function TaskQueue() {
  const [selectedJob, setSelectedJob] = useState<string | null>(null);
  
  const { data: jobs, isLoading: jobsLoading, revalidate: revalidateJobs } = usePromise(async () => {
    return await getCronJobs();
  });

  const { data: runs, isLoading: runsLoading, revalidate: revalidateRuns } = usePromise(
    async (jobId: string | null) => {
      if (!jobId) return [];
      return await getCronJobRuns(jobId, 10);
    },
    [selectedJob || null]
  );

  const handleTrigger = async (jobId: string) => {
    const toast = await showToast({ style: Toast.Style.Animated, title: `Triggering ${jobId}...` });
    const success = await triggerCronJob(jobId);
    if (success) {
      toast.style = Toast.Style.Success;
      toast.title = `${jobId} triggered!`;
      revalidateRuns();
    } else {
      toast.style = Toast.Style.Failure;
      toast.title = `Failed to trigger ${jobId}`;
    }
  };

  if (jobsLoading) {
    return <List isLoading />;
  }

  if (!jobs || jobs.length === 0) {
    return (
      <List>
        <List.EmptyView
          icon={Icon.List}
          title="No Cron Jobs"
          description="No scheduled jobs found. Create one in OpenClaw."
        />
      </List>
    );
  }

  return (
    <List
      navigationTitle="Task Queue"
      isLoading={jobsLoading || runsLoading}
      selectedItemId={selectedJob || undefined}
      onSelectionChange={(id) => setSelectedJob(id as string || null)}
    >
      <List.Section title="Scheduled Jobs">
        {jobs.map((job) => (
          <List.Item
            key={job.id}
            id={job.id}
            title={job.name}
            subtitle={job.schedule}
            accessories={[
              {
                tag: { value: job.enabled ? 'Enabled' : 'Disabled' }
              },
              ...(job.lastRun ? [{
                text: formatTimeAgo(job.lastRun),
                tooltip: `Last run: ${job.lastRun.toLocaleString()}`
              }] : [])
            ]}
            actions={
              <ActionPanel>
                <Action
                  title="Trigger Now"
                  icon={Icon.Play}
                  onAction={() => handleTrigger(job.id)}
                />
                <Action
                  title="View Recent Runs"
                  icon={Icon.Clock}
                  onAction={() => setSelectedJob(job.id)}
                />
                <Action
                  title="Refresh"
                  icon={Icon.ArrowClockwise}
                  onAction={revalidateJobs}
                />
              </ActionPanel>
            }
          />
        ))}
      </List.Section>

      {selectedJob && runs && runs.length > 0 && (
        <List.Section title={`Recent Runs: ${selectedJob}`}>
          {runs.map((run) => (
            <List.Item
              key={run.id}
              title={`Run ${run.id.slice(0, 8)}`}
              icon={run.status === 'success' ? Icon.Checkmark : 
                    run.status === 'failed' ? Icon.XMarkCircle : 
                    Icon.Clock}
              accessories={[
                {
                  tag: { 
                    value: run.status, 
                  }
                },
                ...(run.duration ? [{
                  text: `${run.duration}ms`,
                  tooltip: `Duration: ${run.duration}ms`
                }] : [])
              ]}
            />
          ))}
        </List.Section>
      )}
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
