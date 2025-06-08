import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Mic, Pause, Square, Play, Check, X, Edit3, Trash2 } from "lucide-react";
import { useSpeechRecognition } from "@/lib/speech-api";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { JournalEntry } from "@shared/schema";

interface VoiceRecorderProps {
  onTranscription: (text: string) => void;
  onEntryCreated?: (entryId: number) => void;
  showGreeting?: boolean;
}

export default function VoiceRecorder({ onTranscription, onEntryCreated, showGreeting = true }: VoiceRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [showFullTranscript, setShowFullTranscript] = useState(false);
  const [editableText, setEditableText] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout>();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const {
    isSupported,
    transcript,
    startListening,
    stopListening,
    resetTranscript
  } = useSpeechRecognition();

  useEffect(() => {
    if (transcript) {
      onTranscription(transcript);
      // Auto-scroll the live transcription to the right
      if (scrollContainerRef.current && isRecording) {
        scrollContainerRef.current.scrollLeft = scrollContainerRef.current.scrollWidth;
      }
    }
  }, [transcript, onTranscription, isRecording]);

  const saveEntryMutation = useMutation({
    mutationFn: async (entryContent: string) => {
      const response = await apiRequest("POST", "/api/journal-entries", {
        content: entryContent,
      });
      return response.json() as Promise<JournalEntry>;
    },
    onSuccess: (entry) => {
      onEntryCreated?.(entry.id);
      toast({
        title: "Entry Saved",
        description: "Your journal entry has been saved successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/journal-entries"] });
      queryClient.invalidateQueries({ queryKey: ["/api/insights"] });
      // Reset state
      setShowFullTranscript(false);
      setEditableText("");
      setIsEditing(false);
      resetTranscript();
    },
    onError: (error) => {
      toast({
        title: "Save Failed",
        description: "Failed to save your entry. Please try again.",
        variant: "destructive",
      });
      console.error("Error saving entry:", error);
    },
  });

  const handleStartRecording = async () => {
    if (!isSupported) {
      alert("Speech recognition is not supported in your browser");
      return;
    }

    resetTranscript();
    setIsRecording(true);
    setIsPaused(false);
    setRecordingTime(0);
    setShowFullTranscript(false);
    setEditableText("");
    setIsEditing(false);
    
    intervalRef.current = setInterval(() => {
      setRecordingTime(prev => prev + 1);
    }, 1000);

    startListening();
  };

  const handlePauseRecording = () => {
    setIsPaused(true);
    stopListening();
    
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
  };

  const handleResumeRecording = () => {
    setIsPaused(false);
    startListening();
    
    intervalRef.current = setInterval(() => {
      setRecordingTime(prev => prev + 1);
    }, 1000);
  };

  const handleStopRecording = () => {
    setIsRecording(false);
    setIsPaused(false);
    
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }

    stopListening();
    
    // Show full transcript for confirmation
    if (transcript.trim()) {
      setShowFullTranscript(true);
      setEditableText(transcript);
    }
  };

  const handleSaveEntry = () => {
    const textToSave = isEditing ? editableText : transcript;
    if (!textToSave.trim()) {
      toast({
        title: "Empty Entry",
        description: "Please add some content before saving.",
        variant: "destructive",
      });
      return;
    }
    saveEntryMutation.mutate(textToSave);
  };

  const handleEdit = () => {
    setIsEditing(true);
    setEditableText(transcript);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditableText(transcript);
  };

  const handleDiscard = () => {
    setShowFullTranscript(false);
    setEditableText("");
    setIsEditing(false);
    resetTranscript();
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Split transcript into words for horizontal scrolling effect
  const words = transcript.split(' ').filter(word => word.length > 0);
  const displayWords = words.slice(-12); // Show last 12 words

  return (
    <div className="w-full max-w-md mx-auto">
      {/* Greeting Text - Only show when not recording and showGreeting is true */}
      {showGreeting && !isRecording && !showFullTranscript && (
        <div className="text-center mb-16 max-w-md">
          <h2 className="text-3xl font-light text-white mb-2 leading-tight">
            Hello there,
            <br />
            How are you today?
          </h2>
        </div>
      )}

      {/* Live Transcription during recording */}
      {isRecording && (
        <div className="mb-8">
          <div 
            ref={scrollContainerRef}
            className="overflow-x-auto scrollbar-hide whitespace-nowrap px-4 py-3 bg-black/20 rounded-lg border border-white/10 backdrop-blur-sm"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            <div className="inline-flex space-x-2">
              {displayWords.length > 0 ? (
                displayWords.map((word, index) => (
                  <span 
                    key={index} 
                    className="text-white/80 text-lg animate-in fade-in duration-200"
                  >
                    {word}
                  </span>
                ))
              ) : (
                <span className="text-white/50 text-lg italic">
                  Start speaking...
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Timer Display */}
      {isRecording && (
        <div className="text-center mb-8">
          <div className="text-2xl font-light text-white/90 font-mono tracking-wider">
            {formatTime(recordingTime)}
          </div>
        </div>
      )}

      {/* Main Recording Button */}
      <div className="text-center mb-12">
        <div 
          className={`w-20 h-20 mx-auto bg-gradient-to-br from-green-500 to-green-600 rounded-full flex items-center justify-center relative cursor-pointer transition-all duration-300 ${
            isRecording && !isPaused ? 'scale-110 shadow-2xl shadow-green-500/40' : 'hover:scale-105 shadow-lg shadow-green-500/20'
          }`}
          onClick={!isRecording ? handleStartRecording : undefined}
        >
          <Mic className="text-white text-3xl" />
          {isRecording && !isPaused && (
            <>
              <div className="absolute inset-0 rounded-full border-2 border-green-400/60 animate-ping"></div>
              <div className="absolute inset-0 rounded-full border-2 border-green-300/40 animate-ping" style={{ animationDelay: '0.3s' }}></div>
            </>
          )}
        </div>
      </div>

      {/* Control Buttons - Only show functional ones */}
      {isRecording && (
        <div className="flex justify-center items-center space-x-6">
          {!isPaused ? (
            <button 
              onClick={handlePauseRecording}
              className="w-12 h-12 bg-white/10 backdrop-blur-sm rounded-full flex items-center justify-center border border-white/20 hover:bg-white/20 transition-colors"
            >
              <Pause className="text-white/80 text-lg" />
            </button>
          ) : (
            <button 
              onClick={handleResumeRecording}
              className="w-12 h-12 bg-white/10 backdrop-blur-sm rounded-full flex items-center justify-center border border-white/20 hover:bg-white/20 transition-colors"
            >
              <Play className="text-white/80 text-lg" />
            </button>
          )}
          
          <button 
            onClick={handleStopRecording}
            className="w-12 h-12 bg-white/10 backdrop-blur-sm rounded-full flex items-center justify-center border border-white/20 hover:bg-white/20 transition-colors"
          >
            <Square className="text-white/80 text-lg" />
          </button>
        </div>
      )}

      {/* Full Transcript Confirmation */}
      {showFullTranscript && (
        <div className="mt-8 space-y-6 w-full max-w-2xl mx-auto">
          <div className="text-center">
            <h3 className="text-lg font-light text-white mb-6">Review your entry</h3>
          </div>
          
          {isEditing ? (
            <Textarea
              value={editableText}
              onChange={(e) => setEditableText(e.target.value)}
              className="w-full min-h-[120px] p-4 bg-black/20 border border-white/20 text-white placeholder:text-white/50 focus:border-green-500 resize-none backdrop-blur-sm"
              placeholder="Edit your thoughts..."
            />
          ) : (
            <div className="p-4 bg-black/20 rounded-lg border border-white/20 backdrop-blur-sm">
              <p className="text-white/90 leading-relaxed whitespace-pre-wrap">
                {transcript}
              </p>
            </div>
          )}

          <div className="flex justify-center space-x-6">
            {!isEditing ? (
              <>
                <button
                  onClick={handleEdit}
                  className="w-12 h-12 bg-white/10 backdrop-blur-sm rounded-full flex items-center justify-center border border-white/20 hover:bg-white/20 transition-colors"
                  title="Edit"
                >
                  <Edit3 className="text-white/80 h-5 w-5" />
                </button>
                <button
                  onClick={handleSaveEntry}
                  disabled={saveEntryMutation.isPending}
                  className="px-8 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 font-medium"
                >
                  {saveEntryMutation.isPending ? 'Submitting...' : 'Submit'}
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={handleCancelEdit}
                  className="w-12 h-12 bg-white/10 backdrop-blur-sm rounded-full flex items-center justify-center border border-white/20 hover:bg-white/20 transition-colors"
                  title="Cancel"
                >
                  <X className="text-white/80 h-5 w-5" />
                </button>
                <button
                  onClick={handleSaveEntry}
                  disabled={saveEntryMutation.isPending}
                  className="px-8 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 font-medium"
                >
                  {saveEntryMutation.isPending ? 'Submitting...' : 'Submit'}
                </button>
              </>
            )}
            <button
              onClick={handleDiscard}
              className="w-12 h-12 bg-white/10 backdrop-blur-sm rounded-full flex items-center justify-center border border-white/20 hover:bg-red-500/20 transition-colors"
              title="Discard"
            >
              <Trash2 className="text-white/60 hover:text-red-400 h-5 w-5 transition-colors" />
            </button>
          </div>
        </div>
      )}

      {!isSupported && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4 text-center backdrop-blur-sm">
          <p className="text-sm text-white/80">
            Voice recording is not supported in your browser.
          </p>
        </div>
      )}
    </div>
  );
}
