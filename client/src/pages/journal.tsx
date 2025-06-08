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
    <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-blue-50">
      {/* Simple Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-neutral-100 sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-primary to-secondary rounded-xl flex items-center justify-center">
                <Brain className="text-white text-lg" />
              </div>
              <h1 className="text-xl font-semibold text-neutral-800">MindfulJournal</h1>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="text-neutral-500 hover:text-primary">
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
        // Advanced View (Original Layout)
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Journaling Area */}
            <div className="lg:col-span-2 space-y-6">
              {/* Voice Recording Interface */}
              <VoiceRecorder onTranscription={handleTranscription} />

              {/* Text Editor */}
              <div id="journal-editor">
                <JournalEditor 
                  initialContent={currentEntry}
                  onEntryCreated={handleEntryCreated}
                />
              </div>

              {/* AI Reflection Chat */}
              <AIReflectionChat entryId={currentEntryId} />

              {/* Recent Entries */}
              <RecentEntries />
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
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
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-neutral-800 mb-4">
              How are you feeling?
            </h2>
            <p className="text-lg text-neutral-600">
              Take a moment to share your thoughts
            </p>
          </div>

          {/* Voice Recording Interface */}
          <VoiceRecorder onTranscription={handleTranscription} />

          {/* Hidden Editor that gets populated */}
          {currentEntry && (
            <div className="mt-6">
              <JournalEditor 
                initialContent={currentEntry}
                onEntryCreated={handleEntryCreated}
              />
            </div>
          )}

          {/* AI Chat appears after entry creation */}
          {currentEntryId && (
            <div className="mt-6">
              <AIReflectionChat entryId={currentEntryId} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
