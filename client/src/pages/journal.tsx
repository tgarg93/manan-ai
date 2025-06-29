import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, Brain, ChevronLeft, Trash2, Plus } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import VoiceRecorder from "@/components/voice-recorder";
import JournalEditor from "@/components/journal-editor";
import AIReflectionChat from "@/components/ai-reflection-chat";
import EmotionalSummary from "@/components/emotional-insights";
import DailyPrompt from "@/components/daily-prompt";
import AIRecommendations from "@/components/ai-recommendations";
import RecentEntries from "@/components/recent-entries";
import QuickActions from "@/components/quick-actions";
import NewJournalEntry from "@/components/new-journal-entry";

export default function Journal() {
  const [location, setLocation] = useLocation();
  const [currentEntry, setCurrentEntry] = useState("");
  const [currentEntryId, setCurrentEntryId] = useState<number | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showNewEntry, setShowNewEntry] = useState(false);

  // Check if we should show advanced view based on URL params
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const view = urlParams.get('view');
    if (view === 'advanced') {
      setShowAdvanced(true);
    }
  }, [location]);

  const handleTranscription = (text: string) => {
    setCurrentEntry(text);
  };

  const handleEntryCreated = (entryId: number) => {
    setCurrentEntryId(entryId);
  };

  const handleEntryClick = (entryId: number) => {
    setCurrentEntryId(entryId);
    setShowAdvanced(true); // Show advanced view when clicking on entry
  };

  const toggleAdvanced = () => {
    setShowAdvanced(!showAdvanced);
  };

  return (
    <div className="min-h-screen bg-background">
      {!showAdvanced && (
        /* Simple Mode Header */
        <header className="absolute top-0 left-0 right-0 z-50 bg-transparent">
          <div className="flex justify-between items-center p-6">
            <button 
              onClick={() => window.location.reload()}
              className="text-2xl font-light text-white hover:text-white/80 transition-colors"
            >
              मनन
            </button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="w-10 h-10 flex items-center justify-center text-white/80 hover:text-white transition-colors">
                  <MoreHorizontal className="h-6 w-6" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem onClick={toggleAdvanced}>
                  Advanced View
                </DropdownMenuItem>
                <DropdownMenuItem>View Insights</DropdownMenuItem>
                <DropdownMenuItem onClick={toggleAdvanced}>Journals</DropdownMenuItem>
                <DropdownMenuItem>Export Data</DropdownMenuItem>
                <DropdownMenuItem>Settings</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
      )}

      {showAdvanced && (
        /* Advanced Mode Header */
        <header className="border-b border-neutral-800/20 sticky top-0 z-50 bg-background/95 backdrop-blur-sm">
          <div className="max-w-4xl mx-auto px-6">
            <div className="flex justify-between items-center h-14">
              <div className="flex items-center">
                <button 
                  onClick={() => window.location.reload()}
                  className="text-2xl font-light text-foreground tracking-wide hover:text-foreground/80 transition-colors"
                >
                  मनन
                </button>
              </div>
              <div className="flex items-center space-x-2">
                <Button 
                  onClick={() => setShowNewEntry(true)}
                  variant="outline" 
                  size="sm" 
                  className="text-sm"
                >
                  <Plus className="h-4 w-4 mr-1" />
                  New
                </Button>
                <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground">
                    <MoreHorizontal className="h-5 w-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem onClick={toggleAdvanced}>
                    Simple View
                  </DropdownMenuItem>
                  <DropdownMenuItem>View Insights</DropdownMenuItem>
                  <DropdownMenuItem onClick={toggleAdvanced}>Journals</DropdownMenuItem>
                  <DropdownMenuItem>Export Data</DropdownMenuItem>
                  <DropdownMenuItem>Settings</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              </div>
            </div>
          </div>
        </header>
      )}

      {showAdvanced ? (
        // Advanced View - Minimalist Layout
        <div className="max-w-7xl mx-auto px-6 py-8">
          {/* Emotional Summary - 30-Day Trend at Top */}
          <div className="mb-8">
            <EmotionalSummary />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Journaling Area */}
            <div className="lg:col-span-2 space-y-8">
              {/* AI Reflection Chat */}
              <AIReflectionChat entryId={currentEntryId} />

              {/* Recent Entries */}
              <RecentEntries onEntryClick={handleEntryClick} />
            </div>

            {/* Sidebar */}
            <div className="space-y-8">
              {/* AI Recommendations */}
              <AIRecommendations />

              {/* Quick Actions */}
              <QuickActions />
            </div>
          </div>
        </div>
      ) : (
        // Simple ChatGPT-style Interface
        <div className="pt-20 pb-4 px-4">
          {currentEntryId ? (
            // Full-screen chat interface
            <div className="h-[calc(100vh-10rem)] max-w-4xl mx-auto w-full">
              <AIReflectionChat entryId={currentEntryId} />
            </div>
          ) : (
            // Initial today's prompt landing
            <div className="flex-1 flex flex-col items-center justify-center px-6 max-w-2xl mx-auto">
              {/* Today's Prompt */}
              <div className="w-full mb-8">
                <DailyPrompt />
              </div>
              
              {/* Voice Recorder */}
              <VoiceRecorder 
                onTranscription={handleTranscription} 
                onEntryCreated={handleEntryCreated}
                showGreeting={false}
              />
            </div>
          )}
        </div>
      )}

      {/* New Journal Entry Modal */}
      {showNewEntry && (
        <NewJournalEntry 
          onClose={() => setShowNewEntry(false)}
          onEntryCreated={(entryId) => {
            setCurrentEntryId(entryId);
          }}
        />
      )}
    </div>
  );
}
