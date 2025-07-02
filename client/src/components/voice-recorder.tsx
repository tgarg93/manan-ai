import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Mic, Pause, Square, Play, Check, X, Edit3, Trash2, ArrowUp } from "lucide-react";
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
  const [isEditing, setIsEditing] = useState(true); // Start in edit mode by default
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const intervalRef = useRef<NodeJS.Timeout>();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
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
      console.log('Save entry called with:', {
        hasAudioBlob: !!entryData.audioBlob,
        audioBlobSize: entryData.audioBlob?.size,
        audioBlobType: entryData.audioBlob?.type,
        recordingTime: recordingTime
      });
      
      let audioData = null;
      let audioMimeType = null;
      let audioDuration = null;

      if (entryData.audioBlob) {
        audioData = await blobToBase64(entryData.audioBlob);
        audioMimeType = entryData.audioBlob.type;
        audioDuration = recordingTime;
        console.log('Audio data prepared:', {
          audioDataLength: audioData?.length,
          audioMimeType,
          audioDuration
        });
      }

      const response = await apiRequest("POST", "/api/journal-entries", {
        content: entryData.content,
        audioData,
        audioMimeType,
        audioDuration,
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

    try {
      // Request microphone access and start audio recording
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      // Reset audio state
      setAudioBlob(null);
      setAudioUrl(null);
      audioChunksRef.current = [];

      // Set up MediaRecorder for audio capture
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { 
          type: mediaRecorder.mimeType || 'audio/webm' 
        });
        console.log('Audio recording stopped, blob created:', {
          size: audioBlob.size,
          type: audioBlob.type,
          chunksCount: audioChunksRef.current.length
        });
        setAudioBlob(audioBlob);
        setAudioUrl(URL.createObjectURL(audioBlob));
        
        // Clean up stream
        stream.getTracks().forEach(track => track.stop());
      };

      // Start recording
      mediaRecorder.start();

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
    } catch (error) {
      console.error("Error starting recording:", error);
      toast({
        title: "Recording Failed",
        description: "Could not access microphone. Please check permissions.",
        variant: "destructive",
      });
    }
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
    
    // Stop audio recording
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    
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
    saveEntryMutation.mutate({ 
      content: textToSave, 
      audioBlob: audioBlob || undefined 
    });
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

      {/* ChatGPT-style Inline Review */}
      {showFullTranscript && (
        <div className="mt-8 w-full max-w-2xl mx-auto">
          <div className="text-center mb-6">
            <h3 className="text-lg font-light text-white">Edit your thoughts</h3>
          </div>
          
          {/* ChatGPT-style input with inline controls */}
          <div className="relative">
            <Textarea
              value={editableText}
              onChange={(e) => setEditableText(e.target.value)}
              className="w-full min-h-[120px] p-4 pr-20 pb-12 bg-black/20 border border-white/20 text-white placeholder:text-white/50 focus:border-purple-500 resize-none backdrop-blur-sm rounded-2xl"
              placeholder="Edit your thoughts..."
            />
            
            {/* Inline action buttons at bottom right */}
            <div className="absolute bottom-3 right-3 flex items-center space-x-2">
              <button
                onClick={handleDiscard}
                className="w-8 h-8 bg-white/10 backdrop-blur-sm rounded-lg flex items-center justify-center border border-white/20 hover:bg-red-500/20 transition-colors"
                title="Discard"
              >
                <Trash2 className="text-white/60 hover:text-red-400 h-4 w-4 transition-colors" />
              </button>
              <button
                onClick={handleSaveEntry}
                disabled={saveEntryMutation.isPending || !editableText.trim()}
                className="w-8 h-8 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 rounded-lg flex items-center justify-center transition-colors"
                title="Submit"
              >
                {saveEntryMutation.isPending ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <ArrowUp className="text-white h-4 w-4" />
                )}
              </button>
            </div>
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
