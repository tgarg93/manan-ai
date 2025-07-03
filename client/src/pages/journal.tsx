import { useState } from "react";
import { Link } from "wouter";
import { MoreHorizontal } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
      {/* Simple Mode Header */}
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
              <DropdownMenuItem>
                <Link href="/journals" className="w-full">
                  Journals
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Link href="/insights" className="w-full">
                  Insights
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Link href="/knowledge-graph" className="w-full">
                  Knowledge Graph
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Link href="/profile" className="w-full">
                  Profile
                </Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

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