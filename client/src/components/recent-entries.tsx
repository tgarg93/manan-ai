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
        return 'bg-secondary';
      case 'negative':
        return 'bg-red-500';
      case 'neutral':
      default:
        return 'bg-accent';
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
      <Card className="rounded-2xl shadow-sm border-neutral-100">
        <CardContent className="p-6">
          <div className="animate-pulse">
            <div className="flex justify-between items-center mb-4">
              <div className="h-4 bg-neutral-200 rounded w-1/3"></div>
              <div className="h-3 bg-neutral-200 rounded w-16"></div>
            </div>
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="p-4 border border-neutral-100 rounded-xl">
                  <div className="flex justify-between items-start mb-2">
                    <div className="h-3 bg-neutral-200 rounded w-1/4"></div>
                    <div className="h-3 bg-neutral-200 rounded w-16"></div>
                  </div>
                  <div className="h-3 bg-neutral-200 rounded w-full mb-1"></div>
                  <div className="h-3 bg-neutral-200 rounded w-3/4"></div>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="rounded-2xl shadow-sm border-neutral-100">
      <CardContent className="p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold text-neutral-800">Journals</h3>
        </div>
        
        <div className="space-y-3">
          {(entries as JournalEntry[]).length === 0 ? (
            <div className="text-center text-neutral-500 py-8">
              <p className="text-sm">No entries yet. Start journaling to see your history!</p>
            </div>
          ) : (
            (entries as JournalEntry[]).map((entry: JournalEntry) => (
              <div 
                key={entry.id} 
                className="p-4 border border-neutral-100 rounded-xl hover:bg-neutral-50 transition-colors cursor-pointer group"
              >
                <div className="flex justify-between items-start mb-2">
                  <span className="text-sm font-medium text-neutral-600">
                    {formatDate(entry.timestamp)}
                  </span>
                  <div className="flex items-center space-x-1">
                    <div className={`w-2 h-2 ${getSentimentColor(entry.sentimentLabel)} rounded-full`}></div>
                    <span className={`text-xs font-medium ${
                      entry.sentimentLabel === 'positive' ? 'text-secondary' :
                      entry.sentimentLabel === 'negative' ? 'text-red-500' :
                      'text-accent'
                    }`}>
                      {getSentimentText(entry.sentimentLabel)}
                    </span>
                  </div>
                </div>
                {entry.title && (
                  <h4 className="text-neutral-800 font-medium text-sm mb-1 group-hover:text-neutral-900 transition-colors">
                    {entry.title}
                  </h4>
                )}
                <p className="text-neutral-700 text-sm leading-relaxed group-hover:text-neutral-900 transition-colors">
                  {truncateContent(entry.content)}
                </p>
                {entry.emotions && entry.emotions.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {entry.emotions.slice(0, 3).map((emotion, index) => (
                      <span 
                        key={index}
                        className="px-2 py-1 bg-neutral-100 text-neutral-600 text-xs rounded-full capitalize"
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
