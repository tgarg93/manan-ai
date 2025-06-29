import { Card, CardContent } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer } from "recharts";

export default function EmotionalSummary() {
  const { data: insights, isLoading } = useQuery({
    queryKey: ["/api/insights"],
    refetchOnWindowFocus: false,
  });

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
              <div className="h-20 bg-white/20 rounded"></div>
              <div className="h-16 bg-white/20 rounded"></div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const currentMood = insights?.averageSentiment || 5;
  const moodPercentage = (currentMood / 10) * 100;
  const sentimentTrend = insights?.sentimentTrend || [];
  const emotionBreakdown = insights?.emotionBreakdown || {};

  // Get top emotions
  const topEmotions = Object.entries(emotionBreakdown)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 4);

  const getEmotionColor = (emotion: string, index: number) => {
    const colors = ['secondary', 'primary', 'accent', 'neutral-300'];
    return colors[index] || 'neutral-300';
  };

  return (
    <Card className="rounded-2xl shadow-sm border-white/20 bg-white/5 backdrop-blur-sm">
      <CardContent className="p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Emotional Insights</h3>
        
        {/* Current Mood */}
        <div className="mb-6">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium text-neutral-600">Current Mood</span>
            <span className="text-sm text-secondary font-medium">{currentMood.toFixed(1)}/10</span>
          </div>
          <div className="w-full bg-neutral-100 rounded-full h-3">
            <div 
              className={`bg-gradient-to-r ${getCurrentMoodColor(currentMood)} h-3 rounded-full transition-all duration-500`}
              style={{ width: `${moodPercentage}%` }}
            ></div>
          </div>
          <p className="text-xs text-neutral-500 mt-1">{getCurrentMoodDescription(currentMood)}</p>
        </div>

        {/* Weekly Trend */}
        <div className="mb-6">
          <h4 className="text-sm font-medium text-neutral-600 mb-3">7-Day Trend</h4>
          <div className="flex items-end justify-between h-20 space-x-1">
            {sentimentTrend.map((score, index) => {
              const height = Math.max((score / 10) * 100, 10);
              const dayLabels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
              const isToday = index === sentimentTrend.length - 1;
              
              return (
                <div key={index} className="flex-1 flex flex-col items-center">
                  <div className="w-full bg-neutral-100 rounded-t-sm mb-1 relative" style={{ height: '100%' }}>
                    <div 
                      className={`w-full rounded-t-sm transition-all duration-500 ${
                        score >= 7 ? 'bg-secondary' : 
                        score >= 5 ? 'bg-primary' : 
                        score >= 3 ? 'bg-accent' : 'bg-red-400'
                      }`}
                      style={{ height: `${height}%`, position: 'absolute', bottom: 0 }}
                    ></div>
                  </div>
                  <span className={`text-xs ${isToday ? 'text-secondary font-medium' : 'text-neutral-400'}`}>
                    {dayLabels[index]}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Emotions Breakdown */}
        <div className="space-y-3">
          <h4 className="text-sm font-medium text-neutral-600">This Week's Emotions</h4>
          {topEmotions.length === 0 ? (
            <p className="text-sm text-neutral-500">No emotion data available yet. Start journaling to see insights!</p>
          ) : (
            <div className="space-y-2">
              {topEmotions.map(([emotion, count], index) => {
                const total = Object.values(emotionBreakdown).reduce((sum, val) => sum + val, 0);
                const percentage = total > 0 ? Math.round((count / total) * 100) : 0;
                
                return (
                  <div key={emotion} className="flex justify-between items-center">
                    <div className="flex items-center space-x-2">
                      <div className={`w-3 h-3 bg-${getEmotionColor(emotion, index)} rounded-full`}></div>
                      <span className="text-sm text-neutral-600 capitalize">{emotion}</span>
                    </div>
                    <span className="text-sm font-medium text-neutral-800">{percentage}%</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
