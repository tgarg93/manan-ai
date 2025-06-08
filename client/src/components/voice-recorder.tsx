import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Mic, MicOff, Play, Square } from "lucide-react";
import { useSpeechRecognition } from "@/lib/speech-api";

interface VoiceRecorderProps {
  onTranscription: (text: string) => void;
}

export default function VoiceRecorder({ onTranscription }: VoiceRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const intervalRef = useRef<NodeJS.Timeout>();
  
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
    }
  }, [transcript, onTranscription]);

  const handleStartRecording = async () => {
    if (!isSupported) {
      alert("Speech recognition is not supported in your browser");
      return;
    }

    resetTranscript();
    setIsRecording(true);
    setRecordingTime(0);
    
    // Start timer
    intervalRef.current = setInterval(() => {
      setRecordingTime(prev => prev + 1);
    }, 1000);

    // Start speech recognition
    startListening();
  };

  const handleStopRecording = () => {
    setIsRecording(false);
    
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }

    // Stop speech recognition
    stopListening();
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <Card className="rounded-2xl shadow-sm border-neutral-100">
      <CardContent className="p-6">
        <div className="text-center">
          <div className="mb-6">
            <div className={`w-24 h-24 mx-auto bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center mb-4 relative ${isRecording ? 'animate-pulse' : ''}`}>
              <Mic className="text-white text-2xl" />
              {isRecording && (
                <div className="absolute inset-0 rounded-full border-4 border-primary/20 animate-ping"></div>
              )}
            </div>
            <h3 className="text-lg font-semibold text-neutral-800 mb-2">
              {isRecording ? "Recording..." : "Start Voice Journal"}
            </h3>
            <p className="text-neutral-500 text-sm">
              {isRecording ? "Speak your thoughts clearly" : "Tap to record your thoughts and feelings"}
            </p>
          </div>
          
          <div className="flex justify-center space-x-4 mb-6">
            {!isRecording ? (
              <Button 
                onClick={handleStartRecording}
                className="px-6 py-3 bg-primary text-white rounded-xl font-medium hover:bg-primary/90 transition-colors flex items-center space-x-2"
              >
                <Play className="h-4 w-4" />
                <span>Start Recording</span>
              </Button>
            ) : (
              <Button 
                onClick={handleStopRecording}
                variant="outline"
                className="px-6 py-3 rounded-xl font-medium flex items-center space-x-2"
              >
                <Square className="h-4 w-4" />
                <span>Stop</span>
              </Button>
            )}
          </div>

          {/* Recording Status */}
          {isRecording && (
            <div className="bg-neutral-50 rounded-xl p-4">
              <div className="flex items-center justify-center space-x-2 text-sm text-neutral-600">
                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                <span>Recording: {formatTime(recordingTime)}</span>
              </div>
            </div>
          )}

          {/* Transcription Preview */}
          {transcript && !isRecording && (
            <div className="bg-neutral-50 rounded-xl p-4 mt-4">
              <p className="text-sm text-neutral-700 text-left">
                <strong>Transcription:</strong> {transcript}
              </p>
            </div>
          )}

          {!isSupported && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mt-4">
              <p className="text-sm text-yellow-800">
                Voice recording is not supported in your browser. Please use the text editor below.
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
