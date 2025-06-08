import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, Brain } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import VoiceRecorder from "@/components/voice-recorder";
import JournalEditor from "@/components/journal-editor";
import AIReflectionChat from "@/components/ai-reflection-chat";
import EmotionalInsights from "@/components/emotional-insights";
import DailyPrompt from "@/components/daily-prompt";
import AIRecommendations from "@/components/ai-recommendations";
import RecentEntries from "@/components/recent-entries";
import QuickActions from "@/components/quick-actions";

export default function Journal() {
  const [currentEntry, setCurrentEntry] = useState("");
  const [currentEntryId, setCurrentEntryId] = useState<number | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const handleTranscription = (text: string) => {
    setCurrentEntry(text);
  };

  const handleEntryCreated = (entryId: number) => {
    setCurrentEntryId(entryId);
  };

  const toggleAdvanced = () => {
    setShowAdvanced(!showAdvanced);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Minimalist Header */}
      <header className="border-b border-neutral-200 sticky top-0 z-50 bg-background/95 backdrop-blur-sm">
        <div className="max-w-4xl mx-auto px-6">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-gradient-to-br from-primary to-secondary rounded-lg flex items-center justify-center">
                <Brain className="text-white text-sm" />
              </div>
              <h1 className="text-xl font-medium text-foreground">मनन</h1>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground">
                  <MoreHorizontal className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem onClick={toggleAdvanced}>
                  {showAdvanced ? 'Simple View' : 'Advanced View'}
                </DropdownMenuItem>
                <DropdownMenuItem>View Insights</DropdownMenuItem>
                <DropdownMenuItem>Recent Entries</DropdownMenuItem>
                <DropdownMenuItem>Export Data</DropdownMenuItem>
                <DropdownMenuItem>Settings</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {showAdvanced ? (
        // Advanced View - Minimalist Layout
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Journaling Area */}
            <div className="lg:col-span-2 space-y-8">
              {/* Voice Recording Interface */}
              <VoiceRecorder onTranscription={handleTranscription} onEntryCreated={handleEntryCreated} />

              {/* AI Reflection Chat */}
              <AIReflectionChat entryId={currentEntryId} />

              {/* Recent Entries */}
              <RecentEntries />
            </div>

            {/* Sidebar */}
            <div className="space-y-8">
              {/* Emotional Insights */}
              <EmotionalInsights />

              {/* Daily Prompt */}
              <DailyPrompt />

              {/* AI Recommendations */}
              <AIRecommendations />

              {/* Quick Actions */}
              <QuickActions />
            </div>
          </div>
        </div>
      ) : (
        // Simple Landing Page
        <div className="max-w-2xl mx-auto px-6 py-20">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-light text-foreground mb-2">
              How are you feeling?
            </h2>
          </div>

          {/* Voice Recording Interface */}
          <VoiceRecorder onTranscription={handleTranscription} onEntryCreated={handleEntryCreated} />

          {/* AI Chat appears after entry creation */}
          {currentEntryId && (
            <div className="mt-8">
              <AIReflectionChat entryId={currentEntryId} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
