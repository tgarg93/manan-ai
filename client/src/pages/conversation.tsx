import { useEffect, useState } from "react";
import { useRoute, Link } from "wouter";
import { ArrowLeft, MoreHorizontal, Edit3, Calendar as CalendarIcon, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import AIReflectionChat from "@/components/ai-reflection-chat";
import type { JournalEntry } from "@shared/schema";

export default function Conversation() {
  const [match, params] = useRoute("/journal/conversation/:id");
  const [entryId, setEntryId] = useState<number | null>(null);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [isEditingDate, setIsEditingDate] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editDate, setEditDate] = useState<Date>(new Date());
  const { toast } = useToast();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (match && params?.id) {
      const id = parseInt(params.id);
      if (!isNaN(id)) {
        setEntryId(id);
      }
    }
  }, [match, params]);

  // Fetch journal entry data
  const { data: entry, isLoading: entryLoading } = useQuery<JournalEntry>({
    queryKey: ["/api/journal-entries", entryId],
    enabled: !!entryId,
  });

  // Update edit values when entry data changes
  useEffect(() => {
    if (entry && entry.timestamp) {
      setEditTitle(entry.title || "");
      const entryDate = new Date(entry.timestamp);
      if (!isNaN(entryDate.getTime())) {
        setEditDate(entryDate);
      }
    }
  }, [entry]);

  // Update entry mutation
  const updateEntryMutation = useMutation({
    mutationFn: async (updates: { title?: string; timestamp?: Date }) => {
      const response = await apiRequest("PATCH", `/api/journal-entries/${entryId}`, updates);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/journal-entries", entryId] });
      queryClient.invalidateQueries({ queryKey: ["/api/journal-entries"] });
      toast({
        title: "Updated Successfully",
        description: "Journal entry has been updated.",
      });
    },
    onError: () => {
      toast({
        title: "Update Failed", 
        description: "Failed to update entry. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSaveTitle = () => {
    if (editTitle !== (entry?.title || "")) {
      updateEntryMutation.mutate({ title: editTitle });
    }
    setIsEditingTitle(false);
  };

  const handleSaveDate = () => {
    if (entry?.timestamp) {
      const currentDate = new Date(entry.timestamp);
      if (!isNaN(currentDate.getTime()) && editDate.getTime() !== currentDate.getTime()) {
        updateEntryMutation.mutate({ timestamp: editDate });
      }
    }
    setIsEditingDate(false);
  };

  const handleCancelEdit = () => {
    setIsEditingTitle(false);
    setIsEditingDate(false);
    if (entry) {
      setEditTitle(entry.title || "");
      if (entry.timestamp) {
        const entryDate = new Date(entry.timestamp);
        if (!isNaN(entryDate.getTime())) {
          setEditDate(entryDate);
        }
      }
    }
  };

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
            <div className="flex items-center space-x-3">
              <Link 
                href="/journal?view=advanced" 
                className="text-muted-foreground hover:text-foreground transition-colors group"
              >
                <ArrowLeft className="h-4 w-4 group-hover:transform group-hover:-translate-x-1 transition-transform" />
              </Link>
              <button className="text-2xl font-light text-foreground tracking-wide">
                मनन
              </button>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground">
                  <MoreHorizontal className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem>
                  <Link href="/journal" className="w-full">
                    Back to Journals
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem>View Insights</DropdownMenuItem>
                <DropdownMenuItem>Export Data</DropdownMenuItem>
                <DropdownMenuItem>Settings</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {/* Entry Info Section */}
      <div className="max-w-4xl mx-auto px-6 py-4 border-b border-neutral-800/20">
        {entryLoading ? (
          <div className="animate-pulse space-y-2">
            <div className="h-6 bg-muted rounded w-1/3"></div>
            <div className="h-4 bg-muted rounded w-1/6"></div>
          </div>
        ) : entry ? (
          <div className="space-y-3">
            {/* Title Section */}
            <div className="flex items-center space-x-2">
              {isEditingTitle ? (
                <div className="flex items-center space-x-2 flex-1">
                  <Input
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    placeholder="Enter a title for this entry..."
                    className="flex-1"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveTitle();
                      if (e.key === 'Escape') handleCancelEdit();
                    }}
                    autoFocus
                  />
                  <Button size="sm" onClick={handleSaveTitle} disabled={updateEntryMutation.isPending}>
                    <Save className="h-3 w-3" />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={handleCancelEdit}>
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              ) : (
                <div className="flex items-center space-x-2 flex-1">
                  <h1 className="text-lg font-medium text-foreground">
                    {entry.title || "Untitled Entry"}
                  </h1>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setIsEditingTitle(true)}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <Edit3 className="h-3 w-3" />
                  </Button>
                </div>
              )}
            </div>

            {/* Date Section */}
            <div className="flex items-center space-x-2">
              {isEditingDate ? (
                <div className="flex items-center space-x-2">
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "justify-start text-left font-normal",
                          !editDate && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-3 w-3" />
                        {editDate ? format(editDate, "PPP") : "Pick a date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={editDate}
                        onSelect={(date) => date && setEditDate(date)}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                  <Button size="sm" onClick={handleSaveDate} disabled={updateEntryMutation.isPending}>
                    <Save className="h-3 w-3" />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={handleCancelEdit}>
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              ) : (
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-muted-foreground">
                    {entry.timestamp && !isNaN(new Date(entry.timestamp).getTime()) 
                      ? format(new Date(entry.timestamp), "PPP")
                      : "Unknown date"
                    }
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setIsEditingDate(true)}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <Edit3 className="h-3 w-3" />
                  </Button>
                </div>
              )}
            </div>
          </div>
        ) : null}
      </div>

      {/* Conversation content */}
      <div className="pb-4 px-4">
        <div className="h-[calc(100vh-12rem)] max-w-4xl mx-auto w-full">
          <AIReflectionChat entryId={entryId} />
        </div>
      </div>
    </div>
  );
}