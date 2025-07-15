import { useState } from "react";
import { Plus } from "lucide-react";
import Layout from "@/components/layout";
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
    <Layout 
      showNewEntryButton={true}
      onNewEntry={() => setShowNewEntry(true)}
    >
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
    </Layout>
  );
}