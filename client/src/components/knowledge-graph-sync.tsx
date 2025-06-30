import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { RefreshCw, CheckCircle, AlertCircle, Clock } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

interface SyncStats {
  totalEntries: number;
  processedEntries: number;
  unprocessedEntries: number;
  percentageProcessed: number;
  lastExtracted: string | null;
}

export default function KnowledgeGraphSync() {
  const [isLoading, setIsLoading] = useState(false);
  const queryClient = useQueryClient();

  const { data: stats, isLoading: statsLoading } = useQuery<SyncStats>({
    queryKey: ["/api/knowledge-graph/stats"],
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 30 * 1000, // Refresh every 30 seconds
  });

  const syncMutation = useMutation({
    mutationFn: async () => {
      setIsLoading(true);
      return apiRequest("POST", "/api/extract-knowledge/incremental", {});
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/knowledge-graph"] });
      queryClient.invalidateQueries({ queryKey: ["/api/knowledge-graph/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/personal-insights"] });
      setIsLoading(false);
    },
    onError: () => {
      setIsLoading(false);
    }
  });

  const handleSync = () => {
    syncMutation.mutate();
  };

  const formatTimestamp = (timestamp: string | null) => {
    if (!timestamp) return "Never";
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = Math.abs(now.getTime() - date.getTime()) / (1000 * 60 * 60);
    
    if (diffInHours < 1) {
      const minutes = Math.floor(diffInHours * 60);
      return `${minutes} min ago`;
    } else if (diffInHours < 24) {
      const hours = Math.floor(diffInHours);
      return `${hours}h ago`;
    } else {
      const days = Math.floor(diffInHours / 24);
      return `${days}d ago`;
    }
  };

  if (statsLoading) {
    return (
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <RefreshCw className="h-4 w-4 animate-spin text-muted-foreground" />
            <span className="text-sm text-muted-foreground">Loading sync status...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  const isUpToDate = stats?.unprocessedEntries === 0;
  const percentage = stats?.percentageProcessed || 0;

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            {/* Sync Status Icon */}
            <div className="flex items-center gap-2">
              {isUpToDate ? (
                <CheckCircle className="h-4 w-4 text-green-500" />
              ) : (
                <AlertCircle className="h-4 w-4 text-orange-500" />
              )}
              <span className="text-sm font-medium">
                {isUpToDate ? "Up to date" : `${stats?.unprocessedEntries} entries to sync`}
              </span>
            </div>

            {/* Progress */}
            <div className="flex items-center gap-3">
              <div className="w-24">
                <Progress value={percentage} className="h-2" />
              </div>
              <span className="text-xs text-muted-foreground min-w-0">
                {stats?.processedEntries}/{stats?.totalEntries} processed ({percentage}%)
              </span>
            </div>

            {/* Last Updated */}
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="h-3 w-3" />
              <span>Updated {formatTimestamp(stats?.lastExtracted ?? null)}</span>
            </div>
          </div>

          {/* Sync Button */}
          <Button
            onClick={handleSync}
            disabled={isLoading || syncMutation.isPending || isUpToDate}
            size="sm"
            variant={isUpToDate ? "outline" : "default"}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`h-3 w-3 ${(isLoading || syncMutation.isPending) ? 'animate-spin' : ''}`} />
            {isLoading || syncMutation.isPending ? "Syncing..." : "Sync"}
          </Button>
        </div>

        {/* Success/Error Messages */}
        {syncMutation.isSuccess && (
          <div className="mt-3 text-xs text-green-600 flex items-center gap-1">
            <CheckCircle className="h-3 w-3" />
            Sync completed successfully
          </div>
        )}
        
        {syncMutation.isError && (
          <div className="mt-3 text-xs text-red-600 flex items-center gap-1">
            <AlertCircle className="h-3 w-3" />
            Sync failed. Please try again.
          </div>
        )}
      </CardContent>
    </Card>
  );
}