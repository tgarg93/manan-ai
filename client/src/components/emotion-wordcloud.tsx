import { useState } from "react";
import { Wordcloud } from "@visx/wordcloud";
import { scaleLog } from "@visx/scale";
import { Text } from "@visx/text";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { X, ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface WordData {
  text: string;
  value: number;
}

interface EmotionWordCloudProps {
  emotionBreakdown: Record<string, number>;
  totalEntries: number;
}

export default function EmotionWordCloud({ emotionBreakdown, totalEntries }: EmotionWordCloudProps) {
  const [selectedEmotion, setSelectedEmotion] = useState<string | null>(null);
  const [showEntries, setShowEntries] = useState(false);

  // Transform emotion data for word cloud
  const words: WordData[] = Object.entries(emotionBreakdown)
    .filter(([, count]) => count > 0)
    .map(([emotion, count]) => ({
      text: emotion.charAt(0).toUpperCase() + emotion.slice(1),
      value: count as number,
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 20); // Limit to top 20 emotions

  // Fetch journal entries for selected emotion
  const { data: emotionEntries, isLoading: isLoadingEntries } = useQuery({
    queryKey: ["/api/journal-entries/by-emotion", selectedEmotion],
    queryFn: async () => {
      if (!selectedEmotion) return [];
      const response = await fetch(`/api/journal-entries/by-emotion/${selectedEmotion.toLowerCase()}`);
      if (!response.ok) throw new Error('Failed to fetch entries');
      return response.json();
    },
    enabled: !!selectedEmotion,
    refetchOnWindowFocus: false,
  });

  const fontScale = scaleLog({
    domain: [Math.min(...words.map(w => w.value)), Math.max(...words.map(w => w.value))],
    range: [10, 80],
  });

  const fontSizeSetter = (datum: WordData) => fontScale(datum.value);

  const fixedValueGenerator = () => 0.5;

  const handleWordClick = (word: WordData) => {
    setSelectedEmotion(word.text);
    setShowEntries(true);
  };

  const getEmotionColor = (emotion: string, value: number) => {
    const intensity = value / Math.max(...words.map(w => w.value));
    
    // Define emotion-specific color palettes
    const emotionColors: Record<string, string> = {
      happy: `hsl(45, 100%, ${Math.max(50, 100 - intensity * 50)}%)`,
      grateful: `hsl(120, 60%, ${Math.max(40, 80 - intensity * 40)}%)`,
      excited: `hsl(300, 80%, ${Math.max(50, 90 - intensity * 40)}%)`,
      peaceful: `hsl(200, 70%, ${Math.max(50, 90 - intensity * 40)}%)`,
      anxious: `hsl(0, 70%, ${Math.max(50, 90 - intensity * 40)}%)`,
      sad: `hsl(240, 50%, ${Math.max(50, 90 - intensity * 40)}%)`,
      overwhelmed: `hsl(30, 70%, ${Math.max(50, 90 - intensity * 40)}%)`,
      fearful: `hsl(0, 30%, ${Math.max(40, 80 - intensity * 40)}%)`,
    };

    return emotionColors[emotion.toLowerCase()] || `hsl(220, 50%, ${Math.max(50, 90 - intensity * 40)}%)`;
  };

  if (showEntries && selectedEmotion) {
    return (
      <Card className="rounded-2xl shadow-sm border-white/20 bg-white/5 backdrop-blur-sm">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-white text-lg">
              Journal Entries for "{selectedEmotion}"
            </CardTitle>
            <p className="text-white/60 text-sm mt-1">
              {emotionEntries?.length || 0} entries found
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowEntries(false)}
            className="text-white/70 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back to Cloud
          </Button>
        </CardHeader>
        <CardContent className="max-h-96 overflow-y-auto">
          {isLoadingEntries ? (
            <div className="flex items-center justify-center h-32">
              <div className="text-white/60">Loading entries...</div>
            </div>
          ) : emotionEntries && emotionEntries.length > 0 ? (
            <div className="space-y-4">
              {emotionEntries.map((entry: any) => (
                <div
                  key={entry.id}
                  className="p-4 rounded-lg bg-white/10 border border-white/10 hover:bg-white/15 transition-colors"
                >
                  <div className="flex items-start justify-between mb-2">
                    <h4 className="text-white font-medium text-sm">
                      {entry.title || "Untitled Entry"}
                    </h4>
                    <span className="text-white/50 text-xs">
                      {new Date(entry.timestamp).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-white/80 text-sm line-clamp-3 mb-3">
                    {entry.content}
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {entry.emotions?.map((emotion: string) => (
                      <Badge
                        key={emotion}
                        variant="secondary"
                        className={`text-xs ${
                          emotion.toLowerCase() === selectedEmotion.toLowerCase()
                            ? "bg-white/30 text-white"
                            : "bg-white/10 text-white/70"
                        }`}
                      >
                        {emotion}
                      </Badge>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-center h-32 text-white/60">
              No entries found for this emotion
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="rounded-2xl shadow-sm border-white/20 bg-white/5 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="text-white text-lg">Emotion Cloud</CardTitle>
        <p className="text-white/60 text-sm">Click on any emotion to see related journal entries</p>
      </CardHeader>
      <CardContent>
        {words.length > 0 ? (
          <div className="h-96 w-full">
            <Wordcloud
              words={words}
              width={600}
              height={400}
              fontSize={fontSizeSetter}
              font="Inter"
              padding={2}
              spiral="archimedean"
              rotate={0}
              random={fixedValueGenerator}
            >
              {(cloudWords) =>
                cloudWords.map((w, i) => {
                  const wordData = words.find(word => word.text === w.text) || { text: w.text || '', value: 1 };
                  return (
                    <Text
                      key={`${w.text}-${i}`}
                      fill={getEmotionColor(wordData.text, wordData.value)}
                      textAnchor="middle"
                      transform={`translate(${w.x}, ${w.y})`}
                      fontSize={w.size}
                      fontFamily={w.font}
                      className="cursor-pointer hover:opacity-80 transition-opacity select-none"
                      onClick={() => handleWordClick(wordData)}
                    >
                      {w.text}
                    </Text>
                  );
                })
              }
            </Wordcloud>
          </div>
        ) : (
          <div className="flex items-center justify-center h-96 text-white/60">
            <p>Start journaling to see your emotion cloud</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}