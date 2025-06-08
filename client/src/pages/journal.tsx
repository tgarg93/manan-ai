import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, Brain, ChevronLeft, Trash2 } from "lucide-react";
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
      {!showAdvanced && (
        /* Simple Mode Header */
        <header className="absolute top-0 left-0 right-0 z-50 bg-transparent">
          <div className="flex justify-between items-center p-6">
            <button className="w-10 h-10 flex items-center justify-center text-white/80 hover:text-white transition-colors">
              <ChevronLeft className="h-6 w-6" />
            </button>
            <h1 className="text-lg font-medium text-white">Record</h1>
            <button className="w-10 h-10 flex items-center justify-center text-white/80 hover:text-white transition-colors">
              <Trash2 className="h-6 w-6" />
            </button>
          </div>
        </header>
      )}

      {showAdvanced && (
        /* Advanced Mode Header */
        <header className="border-b border-neutral-800/20 sticky top-0 z-50 bg-background/95 backdrop-blur-sm">
          <div className="max-w-4xl mx-auto px-6">
            <div className="flex justify-between items-center h-14">
              <div className="flex items-center">
                <h1 className="text-lg font-light text-foreground tracking-wide">मनन</h1>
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
      )}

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
        // Simple Landing Page - Full Screen Design
        <div className="relative min-h-[calc(100vh-3.5rem)] flex flex-col">
          {/* Flowing Green Gradient Background */}
          <div className="absolute inset-0 overflow-hidden">
            <div className="absolute top-20 left-1/2 transform -translate-x-1/2 w-[800px] h-[400px]">
              <svg viewBox="0 0 800 400" className="w-full h-full">
                <defs>
                  <linearGradient id="flowGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="rgb(34, 197, 94)" stopOpacity="0.8"/>
                    <stop offset="50%" stopColor="rgb(22, 163, 74)" stopOpacity="0.6"/>
                    <stop offset="100%" stopColor="rgb(21, 128, 61)" stopOpacity="0.4"/>
                  </linearGradient>
                </defs>
                <path
                  d="M0,200 Q200,50 400,200 T800,200 L800,400 L0,400 Z"
                  fill="url(#flowGradient)"
                  className="animate-pulse"
                />
                <path
                  d="M0,150 Q300,0 600,150 T1200,150 L1200,400 L0,400 Z"
                  fill="url(#flowGradient)"
                  opacity="0.3"
                  className="animate-pulse"
                  style={{ animationDelay: '1s' }}
                />
              </svg>
            </div>
            
            {/* Bottom flowing curves */}
            <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-[800px] h-[300px]">
              <svg viewBox="0 0 800 300" className="w-full h-full">
                <path
                  d="M0,300 L0,200 Q200,50 400,200 T800,200 L800,300 Z"
                  fill="url(#flowGradient)"
                  opacity="0.4"
                  className="animate-pulse"
                  style={{ animationDelay: '2s' }}
                />
              </svg>
            </div>
          </div>

          {/* Content */}
          <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6">
            {/* Main greeting */}
            <div className="text-center mb-16 max-w-md">
              <h2 className="text-3xl font-light text-white mb-2 leading-tight">
                Hello there,
                <br />
                How are you today?
              </h2>
            </div>

            {/* Voice Recording Interface */}
            <VoiceRecorder onTranscription={handleTranscription} onEntryCreated={handleEntryCreated} />

            {/* AI Chat appears after entry creation */}
            {currentEntryId && (
              <div className="mt-8 w-full max-w-2xl">
                <AIReflectionChat entryId={currentEntryId} />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
