import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Bell, Brain } from "lucide-react";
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
  const [greeting, setGreeting] = useState("");
  const [currentDate, setCurrentDate] = useState("");

  useEffect(() => {
    // Set greeting based on time of day
    const hour = new Date().getHours();
    if (hour < 12) {
      setGreeting("Good morning");
    } else if (hour < 17) {
      setGreeting("Good afternoon");
    } else {
      setGreeting("Good evening");
    }

    // Set current date
    setCurrentDate(new Date().toLocaleDateString('en-US', { 
      weekday: 'long',
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    }));
  }, []);

  const handleTranscription = (text: string) => {
    setCurrentEntry(text);
  };

  const handleEntryCreated = (entryId: number) => {
    setCurrentEntryId(entryId);
  };

  const handleQuickEntry = () => {
    // Scroll to journal editor
    document.querySelector('#journal-editor')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-blue-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-neutral-100 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-primary to-secondary rounded-xl flex items-center justify-center">
                <Brain className="text-white text-lg" />
              </div>
              <h1 className="text-xl font-semibold text-neutral-800">MindfulJournal</h1>
            </div>
            <div className="flex items-center space-x-4">
              <Button variant="ghost" size="icon" className="text-neutral-500 hover:text-primary">
                <Bell className="h-5 w-5" />
              </Button>
              <div className="w-8 h-8 bg-gradient-to-br from-accent to-orange-400 rounded-full"></div>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Journaling Area */}
          <div className="lg:col-span-2 space-y-6">
            {/* Welcome Section */}
            <Card className="rounded-2xl shadow-sm border-neutral-100">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-semibold text-neutral-800">{greeting}, Sarah</h2>
                    <p className="text-neutral-500 mt-1">How are you feeling today?</p>
                  </div>
                  <div className="text-right">
                    <div className="text-sm text-neutral-500">{currentDate}</div>
                    <div className="text-xs text-secondary font-medium">7 day streak 🔥</div>
                  </div>
                </div>
              </CardContent>
            </Card>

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

      {/* Floating Action Button */}
      <div className="fixed bottom-6 right-6 z-50">
        <Button
          onClick={handleQuickEntry}
          className="w-14 h-14 bg-gradient-to-br from-primary to-secondary rounded-full shadow-lg hover:shadow-xl transition-all duration-200 group"
          size="icon"
        >
          <span className="text-white text-xl group-hover:rotate-90 transition-transform duration-200">+</span>
        </Button>
      </div>
    </div>
  );
}
