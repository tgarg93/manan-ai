import { useState, useEffect } from "react";
import { useLocation, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import DailyPrompt from "@/components/daily-prompt";
import RecentEntries from "@/components/recent-entries";
import NewJournalEntry from "@/components/new-journal-entry";
import InsightsPage from "@/components/insights-page";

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
            <Link href="/journal">
              <button className="text-2xl font-light text-white hover:text-white/80 transition-colors">
                मनन
              </button>
            </Link>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="w-10 h-10 flex items-center justify-center text-white/80 hover:text-white transition-colors">
                  <MoreHorizontal className="h-6 w-6" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem onClick={toggleAdvanced}>Journals</DropdownMenuItem>
                <DropdownMenuItem onClick={() => {
                  setShowAdvanced(true);
                  // Switch to insights tab after a brief delay to ensure tabs are rendered
                  setTimeout(() => {
                    const insightsTab = document.querySelector('[data-state="inactive"][value="insights"]') as HTMLElement;
                    if (insightsTab) insightsTab.click();
                  }, 100);
                }}>Insights</DropdownMenuItem>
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
                <Link href="/journal">
                  <button className="text-2xl font-light text-foreground tracking-wide hover:text-foreground/80 transition-colors">
                    मनन
                  </button>
                </Link>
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
                </DropdownMenuContent>
              </DropdownMenu>
              </div>
            </div>
          </div>
        </header>
      )}

      {showAdvanced ? (
        // Advanced View - Tabbed Layout
        <div className="max-w-7xl mx-auto px-6 py-8">
          <Tabs defaultValue="journal" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-8 bg-white/10 border-white/20">
              <TabsTrigger 
                value="journal" 
                className="data-[state=active]:bg-white data-[state=active]:text-black text-white/70"
              >
                Journal
              </TabsTrigger>
              <TabsTrigger 
                value="insights" 
                className="data-[state=active]:bg-white data-[state=active]:text-black text-white/70"
              >
                Insights
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="journal" className="space-y-8">
              {/* AI Reflection Chat */}
              <AIReflectionChat entryId={currentEntryId} />

              {/* Recent Entries */}
              <RecentEntries onEntryClick={handleEntryClick} />
            </TabsContent>
            
            <TabsContent value="insights">
              <InsightsPage />
            </TabsContent>
          </Tabs>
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
