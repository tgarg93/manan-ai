import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import type { JournalEntry } from "@shared/schema";

export default function RecentEntries() {
  const { data: entries = [], isLoading } = useQuery<JournalEntry[]>({
    queryKey: ["/api/journal-entries"],
    refetchOnWindowFocus: false,
  });

  const getSentimentColor = (sentimentLabel: string | null) => {
    switch (sentimentLabel) {
      case 'positive':
        return 'bg-green-400';
      case 'negative':
        return 'bg-red-400';
      case 'neutral':
      default:
        return 'bg-yellow-400';
    }
  };

  const getSentimentText = (sentimentLabel: string | null) => {
    switch (sentimentLabel) {
      case 'positive':
        return 'Positive';
      case 'negative':
        return 'Negative';
      case 'neutral':
      default:
        return 'Neutral';
    }
  };

  const formatDate = (timestamp: string | Date) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString('en-US', { 
      month: 'long', 
      day: 'numeric', 
      year: 'numeric' 
    });
  };

  const truncateContent = (content: string, maxLength = 120) => {
    if (content.length <= maxLength) return content;
    return content.slice(0, maxLength) + '...';
  };

  if (isLoading) {
    return (
      <Card className="rounded-2xl shadow-sm border-white/20 bg-white/5 backdrop-blur-sm">
        <CardContent className="p-6">
          <div className="animate-pulse">
            <div className="flex justify-between items-center mb-4">
              <div className="h-4 bg-white/20 rounded w-1/3"></div>
              <div className="h-3 bg-white/20 rounded w-16"></div>
            </div>
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="p-4 border border-white/20 rounded-xl bg-white/5">
                  <div className="flex justify-between items-start mb-2">
                    <div className="h-3 bg-white/20 rounded w-1/4"></div>
                    <div className="h-3 bg-white/20 rounded w-16"></div>
                  </div>
                  <div className="h-3 bg-white/20 rounded w-full mb-1"></div>
                  <div className="h-3 bg-white/20 rounded w-3/4"></div>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="rounded-2xl shadow-sm border-white/20 bg-white/5 backdrop-blur-sm">
      <CardContent className="p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold text-white">Journals</h3>
        </div>
        
        <div className="space-y-3">
          {(entries as JournalEntry[]).length === 0 ? (
            <div className="text-center text-white/60 py-8">
              <p className="text-sm">No entries yet. Start journaling to see your history!</p>
            </div>
          ) : (
            (entries as JournalEntry[]).map((entry: JournalEntry) => (
              <div 
                key={entry.id} 
                className="p-4 border border-white/20 rounded-xl hover:bg-white/10 transition-colors cursor-pointer group bg-white/5"
              >
                <div className="flex justify-between items-start mb-2">
                  <span className="text-sm font-medium text-white/70">
                    {formatDate(entry.timestamp)}
                  </span>
                  <div className="flex items-center space-x-1">
                    <div className={`w-2 h-2 ${getSentimentColor(entry.sentimentLabel)} rounded-full`}></div>
                    <span className={`text-xs font-medium ${
                      entry.sentimentLabel === 'positive' ? 'text-green-400' :
                      entry.sentimentLabel === 'negative' ? 'text-red-400' :
                      'text-yellow-400'
                    }`}>
                      {getSentimentText(entry.sentimentLabel)}
                    </span>
                  </div>
                </div>
                {entry.title && (
                  <h4 className="text-white font-medium text-sm mb-1 group-hover:text-white/90 transition-colors">
                    {entry.title}
                  </h4>
                )}
                <p className="text-white/80 text-sm leading-relaxed group-hover:text-white/90 transition-colors">
                  {truncateContent(entry.content)}
                </p>
                {entry.emotions && entry.emotions.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {entry.emotions.slice(0, 3).map((emotion, index) => (
                      <span 
                        key={index}
                        className="px-2 py-1 bg-white/10 text-white/70 text-xs rounded-full capitalize border border-white/20"
                      >
                        {emotion}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
