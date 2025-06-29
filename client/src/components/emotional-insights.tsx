import { Card, CardContent } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer } from "recharts";

export default function EmotionalSummary() {
  const { data: insights, isLoading } = useQuery({
    queryKey: ["/api/insights"],
    refetchOnWindowFocus: false,
  });

  // Transform trend data for chart
  const getTrendData = (trend: number[]) => {
    return trend.map((score, index) => ({
      day: `Day ${index + 1}`,
      score: score || 5,
    }));
  };

  const getCurrentMoodColor = (score: number) => {
    if (score >= 7) return "from-secondary to-green-400";
    if (score >= 5) return "from-accent to-yellow-400";
    return "from-orange-400 to-red-400";
  };

  const getCurrentMoodDescription = (score: number) => {
    if (score >= 8) return "Feeling great and energized";
    if (score >= 7) return "Feeling optimistic and positive";
    if (score >= 6) return "Feeling good overall";
    if (score >= 5) return "Feeling neutral and balanced";
    if (score >= 4) return "Feeling somewhat down";
    return "Feeling low and need support";
  };

  if (isLoading) {
    return (
      <Card className="rounded-2xl shadow-sm border-white/20 bg-white/5 backdrop-blur-sm">
        <CardContent className="p-6">
          <div className="animate-pulse">
            <div className="h-4 bg-white/20 rounded w-1/2 mb-4"></div>
            <div className="space-y-3">
              <div className="h-3 bg-white/20 rounded"></div>
              <div className="h-32 bg-white/20 rounded"></div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const currentMood = (insights as any)?.averageSentiment || 5;
  const sentimentTrend = (insights as any)?.sentimentTrend || [];
  const trendData = getTrendData(sentimentTrend);
  const emotionBreakdown = (insights as any)?.emotionBreakdown || {};

  // Get top emotions
  const topEmotions = Object.entries(emotionBreakdown)
    .sort(([,a], [,b]) => (b as number) - (a as number))
    .slice(0, 3);

  const getEmotionColor = (emotion: string, index: number) => {
    const colors = ['secondary', 'primary', 'accent', 'neutral-300'];
    return colors[index] || 'neutral-300';
  };

  return (
    <Card className="rounded-2xl shadow-sm border-white/20 bg-white/5 backdrop-blur-sm">
      <CardContent className="p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Emotional Summary</h3>
        
        {/* 30-Day Trend Chart */}
        <div className="mb-6">
          <div className="flex justify-between items-center mb-3">
            <span className="text-sm font-medium text-white/70">30-Day Emotional Trend</span>
            <span className="text-sm text-green-400 font-medium">{currentMood.toFixed(1)}/10</span>
          </div>
          <div className="h-32 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <XAxis 
                  dataKey="day" 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.5)' }}
                  interval="preserveStartEnd"
                />
                <YAxis 
                  domain={[0, 10]}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.5)' }}
                  width={20}
                />
                <Line 
                  type="monotone" 
                  dataKey="score" 
                  stroke="#10b981" 
                  strokeWidth={2}
                  dot={{ fill: '#10b981', strokeWidth: 2, r: 3 }}
                  activeDot={{ r: 5, stroke: '#10b981', strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Emotions */}
        <div className="mb-4">
          <h4 className="text-sm font-medium text-white/70 mb-3">Top Emotions</h4>
          <div className="space-y-2">
            {topEmotions.length > 0 ? (
              topEmotions.map(([emotion, count], index) => (
                <div key={emotion} className="flex items-center justify-between">
                  <span className="text-sm text-white/80 capitalize">{emotion}</span>
                  <span className="text-xs text-white/60">{count as number}</span>
                </div>
              ))
            ) : (
              <p className="text-sm text-white/60">Start journaling to see emotion patterns</p>
            )}
          </div>
        </div>


      </CardContent>
    </Card>
  );
}
