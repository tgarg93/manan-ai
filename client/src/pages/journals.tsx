import { useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, ArrowLeft, Plus } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import AIReflectionChat from "@/components/ai-reflection-chat";
import RecentEntries from "@/components/recent-entries";
import NewJournalEntry from "@/components/new-journal-entry";

export default function Journals() {
  const [currentEntryId, setCurrentEntryId] = useState<number | null>(null);
  const [showNewEntry, setShowNewEntry] = useState(false);

  const handleEntryClick = (entryId: number) => {
    setCurrentEntryId(entryId);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-neutral-800/20 sticky top-0 z-50 bg-background/95 backdrop-blur-sm">
        <div className="max-w-4xl mx-auto px-6">
          <div className="flex justify-between items-center h-14">
            <div className="flex items-center space-x-3">
              <Link 
                href="/journal" 
                className="text-muted-foreground hover:text-foreground transition-colors group"
              >
                <ArrowLeft className="h-4 w-4 group-hover:transform group-hover:-translate-x-1 transition-transform" />
              </Link>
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
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">
        {/* AI Reflection Chat */}
        <AIReflectionChat entryId={currentEntryId} />

        {/* Recent Entries */}
        <RecentEntries onEntryClick={handleEntryClick} />
      </div>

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