import { useState } from "react";
import NavigationHeader from "@/components/navigation-header";
import VoiceRecorder from "@/components/voice-recorder";
import AIReflectionChat from "@/components/ai-reflection-chat";
import DailyPrompt from "@/components/daily-prompt";

export default function Journal() {
  const [currentEntry, setCurrentEntry] = useState("");
  const [currentEntryId, setCurrentEntryId] = useState<number | null>(null);

  const handleTranscription = (text: string) => {
    setCurrentEntry(text);
  };

  const handleEntryCreated = (entryId: number) => {
    setCurrentEntryId(entryId);
  };

  return (
    <div className="min-h-screen bg-background">
      <NavigationHeader showBackButton={false} />
      
      {/* Simple ChatGPT-style Interface */}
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
    </div>
  );
}