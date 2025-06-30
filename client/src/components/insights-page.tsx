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
        {/* Emotion Word Cloud */}
        <EmotionWordCloud 
          emotionBreakdown={emotionBreakdown} 
          totalEntries={totalEntries}
        />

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