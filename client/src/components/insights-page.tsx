import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, BarChart, Bar, Cell } from "recharts";
import EmotionWordCloud from "@/components/emotion-wordcloud";

type TimePeriod = "week" | "month" | "year" | "all";

export default function InsightsPage() {
  const [selectedPeriod, setSelectedPeriod] = useState<TimePeriod>("all");

  // Map time periods to days for API
  const getDaysForPeriod = (period: TimePeriod): number | undefined => {
    switch (period) {
      case "week": return 7;
      case "month": return 30;
      case "year": return 365;
      case "all": return undefined; // undefined means all time
    }
  };

  const { data: insights, isLoading } = useQuery({
    queryKey: ["/api/insights", { days: getDaysForPeriod(selectedPeriod) }],
    queryFn: async () => {
      const days = getDaysForPeriod(selectedPeriod);
      const url = days ? `/api/insights?days=${days}` : '/api/insights';
      const response = await fetch(url);
      if (!response.ok) throw new Error('Failed to fetch insights');
      return response.json();
    },
    refetchOnWindowFocus: false,
  });

  const periodLabels = {
    week: "Weekly",
    month: "Monthly", 
    year: "Yearly",
    all: "All Time"
  };

  // Transform emotion data for heatmap visualization
  const getEmotionHeatmapData = (emotionBreakdown: Record<string, number>) => {
    const emotions = Object.entries(emotionBreakdown)
      .sort(([,a], [,b]) => (b as number) - (a as number))
      .slice(0, 8); // Show top 8 emotions

    const maxCount = Math.max(...emotions.map(([,count]) => count as number));
    
    return emotions.map(([emotion, count], index) => ({
      emotion: emotion.charAt(0).toUpperCase() + emotion.slice(1),
      count: count as number,
      intensity: (count as number) / maxCount, // Normalized for color intensity
      color: getEmotionColor(emotion, count as number, maxCount)
    }));
  };

  // Get color based on emotion intensity
  const getEmotionColor = (emotion: string, count: number, maxCount: number) => {
    const intensity = count / maxCount;
    
    // Define emotion-specific color palettes
    const emotionColors: Record<string, string[]> = {
      happy: ['#fef3c7', '#fbbf24', '#f59e0b', '#d97706', '#92400e'],
      grateful: ['#d1fae5', '#6ee7b7', '#34d399', '#10b981', '#047857'],
      excited: ['#fce7f3', '#f9a8d4', '#f472b6', '#ec4899', '#be185d'],
      peaceful: ['#dbeafe', '#93c5fd', '#60a5fa', '#3b82f6', '#1d4ed8'],
      anxious: ['#fee2e2', '#fca5a5', '#f87171', '#ef4444', '#dc2626'],
      sad: ['#e0e7ff', '#c7d2fe', '#a5b4fc', '#818cf8', '#6366f1'],
      overwhelmed: ['#fef3c7', '#fcd34d', '#f59e0b', '#d97706', '#92400e'],
      fearful: ['#f3f4f6', '#d1d5db', '#9ca3af', '#6b7280', '#374151'],
      default: ['#f3f4f6', '#d1d5db', '#9ca3af', '#6b7280', '#374151']
    };

    const colors = emotionColors[emotion.toLowerCase()] || emotionColors.default;
    const colorIndex = Math.min(Math.floor(intensity * colors.length), colors.length - 1);
    return colors[colorIndex];
  };

  // Transform trend data for chart
  const getTrendData = (trend: number[]) => {
    const periodMap = {
      week: (i: number) => `Day ${i + 1}`,
      month: (i: number) => `Week ${Math.floor(i / 4) + 1}`,
      year: (i: number) => `Month ${Math.floor(i / 30) + 1}`,
      all: (i: number) => `Period ${i + 1}`
    };

    return trend.map((score, index) => ({
      period: periodMap[selectedPeriod](index),
      score: score || 5,
    }));
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-white/10 rounded w-1/3 mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="h-64 bg-white/5 rounded-lg"></div>
            <div className="h-64 bg-white/5 rounded-lg"></div>
          </div>
        </div>
      </div>
    );
  }

  const currentMood = (insights as any)?.averageSentiment || 5;
  const sentimentTrend = (insights as any)?.sentimentTrend || [];
  const emotionBreakdown = (insights as any)?.emotionBreakdown || {};
  const totalEntries = (insights as any)?.totalEntries || 0;

  const trendData = getTrendData(sentimentTrend);
  const emotionHeatmapData = getEmotionHeatmapData(emotionBreakdown);

  return (
    <div className="space-y-6">
      {/* Header with Time Period Toggle */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-white">Emotional Insights</h2>
          <p className="text-white/60 text-sm mt-1">
            {totalEntries} entries · Average mood: {currentMood.toFixed(1)}/10
          </p>
        </div>
        
        <div className="flex items-center space-x-2 bg-white/10 rounded-lg p-1">
          {(Object.keys(periodLabels) as TimePeriod[]).map((period) => (
            <Button
              key={period}
              variant={selectedPeriod === period ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setSelectedPeriod(period)}
              className={`text-xs ${
                selectedPeriod === period
                  ? "bg-white text-black"
                  : "text-white/70 hover:text-white hover:bg-white/10"
              }`}
            >
              {periodLabels[period]}
            </Button>
          ))}
        </div>
      </div>

      {/* Main Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Emotion Heatmap */}
        <Card className="rounded-2xl shadow-sm border-white/20 bg-white/5 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-white text-lg">Top Emotions</CardTitle>
            <p className="text-white/60 text-sm">Visual intensity shows frequency</p>
          </CardHeader>
          <CardContent>
            {emotionHeatmapData.length > 0 ? (
              <div className="grid grid-cols-2 gap-3">
                {emotionHeatmapData.map((emotion, index) => (
                  <div
                    key={emotion.emotion}
                    className="relative p-4 rounded-lg border border-white/10 transition-all hover:scale-105"
                    style={{ backgroundColor: emotion.color }}
                  >
                    <div className="text-sm font-medium text-gray-900">
                      {emotion.emotion}
                    </div>
                    <div className="text-lg font-bold text-gray-900 mt-1">
                      {emotion.count}
                    </div>
                    <div className="text-xs text-gray-700 opacity-80">
                      {((emotion.count / totalEntries) * 100).toFixed(0)}% of entries
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-center h-48 text-white/60">
                <p>Start journaling to see your emotion patterns</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Sentiment Trend Chart */}
        <Card className="rounded-2xl shadow-sm border-white/20 bg-white/5 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-white text-lg">
              {periodLabels[selectedPeriod]} Mood Trend
            </CardTitle>
            <p className="text-white/60 text-sm">Track your emotional journey over time</p>
          </CardHeader>
          <CardContent>
            {trendData.length > 0 ? (
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trendData}>
                    <XAxis 
                      dataKey="period" 
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.6)' }}
                      interval="preserveStartEnd"
                    />
                    <YAxis 
                      domain={[0, 10]}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.6)' }}
                      width={25}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="score" 
                      stroke="#10b981" 
                      strokeWidth={3}
                      dot={{ fill: '#10b981', strokeWidth: 0, r: 4 }}
                      activeDot={{ r: 6, stroke: '#10b981', strokeWidth: 2, fill: '#ffffff' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex items-center justify-center h-48 text-white/60">
                <p>Create more entries to see trends</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Additional Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="rounded-xl border-white/20 bg-white/5 backdrop-blur-sm">
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-white">{totalEntries}</div>
            <div className="text-sm text-white/60">Total Entries</div>
          </CardContent>
        </Card>
        
        <Card className="rounded-xl border-white/20 bg-white/5 backdrop-blur-sm">
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-white">{currentMood.toFixed(1)}/10</div>
            <div className="text-sm text-white/60">Average Mood</div>
          </CardContent>
        </Card>
        
        <Card className="rounded-xl border-white/20 bg-white/5 backdrop-blur-sm">
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-white">
              {Object.keys(emotionBreakdown).length}
            </div>
            <div className="text-sm text-white/60">Unique Emotions</div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}