import { useEffect, useState } from "react";
import { useRoute, Link } from "wouter";
import { ArrowLeft } from "lucide-react";
import AIReflectionChat from "@/components/ai-reflection-chat";

export default function Conversation() {
  const [match, params] = useRoute("/journal/conversation/:id");
  const [entryId, setEntryId] = useState<number | null>(null);

  useEffect(() => {
    if (match && params?.id) {
      const id = parseInt(params.id);
      if (!isNaN(id)) {
        setEntryId(id);
      }
    }
  }, [match, params]);

  if (!match || !entryId) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-gray-900 flex items-center justify-center">
        <div className="text-white text-center">
          <h1 className="text-2xl font-bold mb-4">Conversation not found</h1>
          <Link href="/journal" className="text-purple-400 hover:text-purple-300">
            ← Back to Journals
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-neutral-800/20 sticky top-0 z-50 bg-background/95 backdrop-blur-sm">
        <div className="max-w-4xl mx-auto px-6">
          <div className="flex justify-between items-center h-14">
            <div className="flex items-center space-x-4">
              <Link 
                href="/journal" 
                className="flex items-center space-x-2 text-muted-foreground hover:text-foreground transition-colors group"
              >
                <ArrowLeft className="h-4 w-4 group-hover:transform group-hover:-translate-x-1 transition-transform" />
                <span className="text-sm font-medium">Back</span>
              </Link>
              <div className="h-4 w-px bg-border"></div>
              <button className="text-2xl font-light text-foreground tracking-wide">
                मनन
              </button>
            </div>
            <div className="text-sm text-muted-foreground">
              Conversation
            </div>
          </div>
        </div>
      </header>

      {/* Conversation content */}
      <div className="pt-20 pb-4 px-4">
        <div className="h-[calc(100vh-8rem)] max-w-4xl mx-auto w-full">
          <AIReflectionChat entryId={entryId} />
        </div>
      </div>
    </div>
  );
}