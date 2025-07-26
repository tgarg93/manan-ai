import React from "react";
import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Mic, Pause, Square, Play, Check, X, Edit3, Trash2, ArrowUp } from "lucide-react";
import { useWhisperSpeech } from "@/lib/whisper-speech";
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
  const [isPaused, setIsPaused] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [showFullTranscript, setShowFullTranscript] = useState(false);
  const [editableText, setEditableText] = useState("");
  const [isEditing, setIsEditing] = useState(true);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const intervalRef = useRef<NodeJS.Timeout>();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const {
    isSupported: isWhisperSupported,
    transcript: whisperTranscript,
    startRecording,
    stopRecording,
    clearTranscript,
    isRecording: isWhisperRecording,
    isProcessing,
    error: whisperError
  } = useWhisperSpeech();

  useEffect(() => {
    if (whisperTranscript) {
      onTranscription(whisperTranscript);
      setEditableText(whisperTranscript);
      // Auto-scroll the live transcription to the right
      if (scrollContainerRef.current && isWhisperRecording) {
        scrollContainerRef.current.scrollLeft = scrollContainerRef.current.scrollWidth;
      }
    }
  }, [whisperTranscript, onTranscription, isWhisperRecording]);

  // Reset on component mount
  useEffect(() => {
    clearTranscript();
    setEditableText("");
    setShowFullTranscript(false);
  }, [clearTranscript]);

  // Show error toast when whisper error occurs
  useEffect(() => {
    if (whisperError) {
      toast({
        title: "Voice recording error",
        description: whisperError,
        variant: "destructive",
      });
    }
  }, [whisperError, toast]);

  // Convert audio blob to base64
  const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        const base64 = result.split(',')[1]; // Remove data:audio/webm;base64, prefix
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  };

  const saveEntryMutation = useMutation({
    mutationFn: async (entryData: { content: string; audioBlob?: Blob }) => {
      let audioData = null;
      let audioMimeType = null;
      let audioDuration = null;

      if (entryData.audioBlob) {
        audioData = await blobToBase64(entryData.audioBlob);
        audioMimeType = entryData.audioBlob.type;
        audioDuration = recordingTime;
      }

      return await apiRequest("/api/journal-entries", {
        method: "POST",
        body: {
          content: entryData.content,
          audioData,
          audioMimeType,
          audioDuration
        },
      }) as JournalEntry;
    },
    onSuccess: (newEntry) => {
      queryClient.invalidateQueries({ queryKey: ["/api/journal-entries"] });
      queryClient.invalidateQueries({ queryKey: ["/api/insights"] });
      toast({
        title: "Entry saved!",
        description: "Your journal entry has been saved successfully.",
      });
      
      if (onEntryCreated) {
        onEntryCreated(newEntry.id);
      }
      
      // Reset the form
      clearTranscript();
      setEditableText("");
      setIsEditing(true);
      setShowFullTranscript(false);
      setAudioBlob(null);
      setAudioUrl(null);
      setRecordingTime(0);
    },
    onError: (error) => {
      console.error("Error saving entry:", error);
      toast({
        title: "Error saving entry",
        description: "There was a problem saving your journal entry. Please try again.",
        variant: "destructive",
      });
    },
  });

  const startMediaRecording = async () => {
    try {
      audioChunksRef.current = [];
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setAudioBlob(audioBlob);
        const url = URL.createObjectURL(audioBlob);
        setAudioUrl(url);
        
        // Stop all tracks
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      
      // Start timer
      setRecordingTime(0);
      intervalRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);

    } catch (error) {
      console.error("Error starting media recording:", error);
      toast({
        title: "Recording failed",
        description: "Could not access microphone. Please check permissions.",
        variant: "destructive",
      });
    }
  };

  const handleStartRecording = async () => {
    if (!isWhisperSupported) {
      toast({
        title: "Voice not supported",
        description: "Voice recording is not available in your browser.",
        variant: "destructive",
      });
      return;
    }

    clearTranscript();
    setEditableText("");
    setIsEditing(false);
    
    // Start both Whisper transcription and media recording
    await Promise.all([
      startRecording(),
      startMediaRecording()
    ]);
  };

  const handleStopRecording = () => {
    stopRecording();
    
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    
    setIsEditing(true);
  };

  const handleSaveEntry = () => {
    const finalText = editableText.trim();
    if (!finalText) {
      toast({
        title: "Empty entry",
        description: "Please add some content before saving.",
        variant: "destructive",
      });
      return;
    }

    saveEntryMutation.mutate({
      content: finalText,
      audioBlob: audioBlob || undefined
    });
  };

  const handleClearRecording = () => {
    clearTranscript();
    setEditableText("");
    setIsEditing(true);
    setShowFullTranscript(false);
    setAudioBlob(null);
    setAudioUrl(null);
    setRecordingTime(0);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const highlightWords = (text: string) => {
    if (!text) return [];
    return text.split(' ').map((word: string, index: number) => (
      <span key={index} className="inline-block mr-1 mb-1">
        {word}
      </span>
    ));
  };

  return (
    <div className="space-y-6">
      {showGreeting && !whisperTranscript && !editableText && (
        <div className="text-center space-y-4 py-8">
          <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <Mic className="h-10 w-10 text-white" />
          </div>
          <h2 className="text-2xl font-semibold text-foreground">
            Ready to reflect?
          </h2>
          <p className="text-muted-foreground max-w-md mx-auto">
            Press the microphone button and start speaking. I'll transcribe your thoughts and help you explore them deeper.
          </p>
        </div>
      )}

      {/* Recording Status */}
      {isWhisperRecording && (
        <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse" />
              <span className="text-red-700 dark:text-red-300 font-medium">Recording</span>
              <span className="text-red-600 dark:text-red-400 text-sm">{formatTime(recordingTime)}</span>
            </div>
            <Button 
              onClick={handleStopRecording}
              size="sm"
              variant="destructive"
              className="bg-red-600 hover:bg-red-700"
            >
              <Square className="h-4 w-4 mr-1" />
              Stop
            </Button>
          </div>
        </div>
      )}

      {/* Processing Status */}
      {isProcessing && (
        <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
          <div className="flex items-center space-x-2">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600" />
            <span className="text-blue-700 dark:text-blue-300">Processing your recording...</span>
          </div>
        </div>
      )}

      {/* Live Transcription */}
      {isWhisperRecording && whisperTranscript && (
        <div className="bg-muted/50 rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-muted-foreground">Live transcription</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowFullTranscript(!showFullTranscript)}
            >
              {showFullTranscript ? 'Show less' : 'Show more'}
            </Button>
          </div>
          <div 
            ref={scrollContainerRef}
            className={`overflow-x-auto text-sm text-foreground ${showFullTranscript ? 'max-h-32 overflow-y-auto' : 'whitespace-nowrap'}`}
          >
            {highlightWords(whisperTranscript)}
          </div>
        </div>
      )}

      {/* Editable Transcript */}
      {(whisperTranscript || editableText) && !isWhisperRecording && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">Your entry</span>
            <div className="flex items-center space-x-2">
              {audioUrl && (
                <audio controls className="h-8">
                  <source src={audioUrl} type="audio/webm" />
                </audio>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsEditing(!isEditing)}
              >
                <Edit3 className="h-4 w-4 mr-1" />
                {isEditing ? 'Preview' : 'Edit'}
              </Button>
            </div>
          </div>

          {isEditing ? (
            <Textarea
              value={editableText}
              onChange={(e) => setEditableText(e.target.value)}
              placeholder="Edit your transcription here..."
              className="min-h-[120px] resize-none"
            />
          ) : (
            <div className="bg-muted/50 rounded-lg p-4 min-h-[120px] text-sm text-foreground whitespace-pre-wrap">
              {editableText || "No content yet..."}
            </div>
          )}

          <div className="flex items-center justify-between pt-4">
            <Button
              variant="ghost"
              onClick={handleClearRecording}
              size="sm"
            >
              <Trash2 className="h-4 w-4 mr-1" />
              Clear
            </Button>
            
            <Button
              onClick={handleSaveEntry}
              disabled={!editableText.trim() || saveEntryMutation.isPending}
              className="bg-purple-600 hover:bg-purple-700"
            >
              {saveEntryMutation.isPending ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                  Saving...
                </>
              ) : (
                <>
                  <ArrowUp className="h-4 w-4 mr-1" />
                  Save Entry
                </>
              )}
            </Button>
          </div>
        </div>
      )}

      {/* Recording Button */}
      {!isWhisperRecording && !whisperTranscript && !editableText && (
        <div className="flex justify-center">
          <Button
            onClick={handleStartRecording}
            disabled={!isWhisperSupported}
            size="lg"
            className="bg-purple-600 hover:bg-purple-700 text-white px-8 py-3 text-lg"
          >
            <Mic className="h-5 w-5 mr-2" />
            Start Recording
          </Button>
        </div>
      )}
    </div>
  );
}