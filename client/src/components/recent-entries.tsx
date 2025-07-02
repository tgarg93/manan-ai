import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import { Trash2, MessageCircle, Calendar, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import type { JournalEntry } from "@shared/schema";
import AudioPlayer from "@/components/audio-player";

interface RecentEntriesProps {
  onEntryClick?: (entryId: number) => void;
}

export default function RecentEntries({ onEntryClick }: RecentEntriesProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  
  // Date filter state
  const [fromDate, setFromDate] = useState<Date | undefined>(undefined);
  const [toDate, setToDate] = useState<Date | undefined>(undefined);
  const { data: allEntries = [], isLoading } = useQuery<JournalEntry[]>({
    queryKey: ["/api/journal-entries"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/journal-entries?limit=50");
      return response.json();
    },
    refetchOnWindowFocus: false,
  });

  // Filter entries based on date range
  const entries = allEntries.filter(entry => {
    const entryDate = new Date(entry.timestamp);
    const entryDateOnly = new Date(entryDate.getFullYear(), entryDate.getMonth(), entryDate.getDate());
    
    if (fromDate) {
      const fromDateOnly = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
      if (entryDateOnly < fromDateOnly) return false;
    }
    
    if (toDate) {
      const toDateOnly = new Date(toDate.getFullYear(), toDate.getMonth(), toDate.getDate());
      if (entryDateOnly > toDateOnly) return false;
    }
    
    return true;
  });

  const clearFilters = () => {
    setFromDate(undefined);
    setToDate(undefined);
  };

  const deleteEntryMutation = useMutation({
    mutationFn: async (entryId: number) => {
      return await apiRequest("DELETE", `/api/journal-entries/${entryId}`);
    },
    onSuccess: () => {
      toast({
        title: "Entry Deleted",
        description: "Journal entry has been deleted successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/journal-entries"] });
      queryClient.invalidateQueries({ queryKey: ["/api/insights"] });
      queryClient.invalidateQueries({ queryKey: ["/api/knowledge-graph"] });
      queryClient.invalidateQueries({ queryKey: ["/api/knowledge-graph/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/personal-insights"] });
    },
    onError: () => {
      toast({
        title: "Delete Failed",
        description: "Failed to delete entry. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleDeleteEntry = (entryId: number, event: React.MouseEvent) => {
    event.stopPropagation();
    if (confirm("Are you sure you want to delete this journal entry? This action cannot be undone.")) {
      deleteEntryMutation.mutate(entryId);
    }
  };

  const handleEntryClick = (entryId: number) => {
    // Navigate to conversation page for this entry
    setLocation(`/journal/conversation/${entryId}`);
  };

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
        
        {/* Date Filters */}
        <div className="flex flex-wrap items-center gap-3 mb-4 p-3 bg-white/5 rounded-xl border border-white/10">
          <div className="flex items-center gap-2">
            <span className="text-sm text-white/70">From:</span>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-auto justify-start text-left font-normal bg-white/5 border-white/20 text-white hover:bg-white/10"
                >
                  <Calendar className="mr-2 h-4 w-4" />
                  {fromDate ? fromDate.toLocaleDateString() : "Select date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0 bg-slate-900 border-white/20" align="start">
                <CalendarComponent
                  mode="single"
                  selected={fromDate}
                  onSelect={setFromDate}
                  className="rounded-md border-0"
                  classNames={{
                    day_selected: "bg-purple-600 text-white",
                    day_today: "bg-purple-600/20 text-white",
                  }}
                />
              </PopoverContent>
            </Popover>
          </div>
          
          <div className="flex items-center gap-2">
            <span className="text-sm text-white/70">To:</span>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-auto justify-start text-left font-normal bg-white/5 border-white/20 text-white hover:bg-white/10"
                >
                  <Calendar className="mr-2 h-4 w-4" />
                  {toDate ? toDate.toLocaleDateString() : "Select date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0 bg-slate-900 border-white/20" align="start">
                <CalendarComponent
                  mode="single"
                  selected={toDate}
                  onSelect={setToDate}
                  className="rounded-md border-0"
                  classNames={{
                    day_selected: "bg-purple-600 text-white",
                    day_today: "bg-purple-600/20 text-white",
                  }}
                />
              </PopoverContent>
            </Popover>
          </div>
          
          {(fromDate || toDate) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="text-white/70 hover:text-white hover:bg-white/10"
            >
              <X className="mr-1 h-3 w-3" />
              Clear
            </Button>
          )}
          
          <div className="text-xs text-white/50">
            Showing {entries.length} of {allEntries.length} entries
          </div>
        </div>
        
        <div className="space-y-3">
          {entries.length === 0 ? (
            <div className="text-center text-white/60 py-8">
              <p className="text-sm">
                {allEntries.length === 0 
                  ? "No entries yet. Start journaling to see your history!" 
                  : "No entries found for the selected date range."
                }
              </p>
            </div>
          ) : (
            entries.map((entry: JournalEntry) => (
              <div 
                key={entry.id} 
                className="p-4 border border-white/20 rounded-xl hover:bg-white/10 transition-colors cursor-pointer group bg-white/5 relative"
                onClick={() => handleEntryClick(entry.id)}
              >
                <div className="flex justify-between items-start mb-2">
                  <span className="text-sm font-medium text-white/70">
                    {formatDate(entry.timestamp)}
                  </span>
                  <div className="flex items-center space-x-2">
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
                    {/* Action buttons */}
                    <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEntryClick(entry.id);
                        }}
                        className="p-1 rounded-lg bg-white/10 hover:bg-white/20 transition-colors"
                        title="View conversation"
                      >
                        <MessageCircle className="h-3 w-3 text-white/70" />
                      </button>
                      <button
                        onClick={(e) => handleDeleteEntry(entry.id, e)}
                        className="p-1 rounded-lg bg-white/10 hover:bg-red-500/20 transition-colors"
                        title="Delete entry"
                      >
                        <Trash2 className="h-3 w-3 text-white/70 hover:text-red-400" />
                      </button>
                    </div>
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
                
                {/* Audio player for voice recordings */}
                {entry.audioData && entry.audioMimeType && (
                  <div className="mt-3">
                    <AudioPlayer
                      audioData={entry.audioData}
                      audioMimeType={entry.audioMimeType}
                      audioDuration={entry.audioDuration || undefined}
                      className="border-white/20 bg-white/5"
                    />
                  </div>
                )}
                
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
