import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Mic, Pause, Square, Play } from "lucide-react";
import { useSpeechRecognition } from "@/lib/speech-api";

interface VoiceRecorderProps {
  onTranscription: (text: string) => void;
}

export default function VoiceRecorder({ onTranscription }: VoiceRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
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
    setIsPaused(false);
    setRecordingTime(0);
    
    // Start timer
    intervalRef.current = setInterval(() => {
      setRecordingTime(prev => prev + 1);
    }, 1000);

    // Start speech recognition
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
    
    // Resume timer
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

    // Stop speech recognition
    stopListening();
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <Card className="rounded-2xl shadow-lg border-neutral-100">
      <CardContent className="p-8">
        <div className="text-center">
          {/* Main Recording Button */}
          <div className="mb-8">
            <div 
              className={`w-32 h-32 mx-auto bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center mb-6 relative cursor-pointer transition-all duration-300 ${
                isRecording && !isPaused ? 'animate-pulse scale-110 shadow-xl' : 'hover:scale-105 shadow-lg'
              }`}
              onClick={!isRecording ? handleStartRecording : undefined}
            >
              <Mic className="text-white text-4xl" />
              {isRecording && !isPaused && (
                <>
                  <div className="absolute inset-0 rounded-full border-4 border-primary/30 animate-ping"></div>
                  <div className="absolute inset-0 rounded-full border-4 border-primary/20 animate-ping animation-delay-75"></div>
                </>
              )}
            </div>
            
            {!isRecording && (
              <p className="text-neutral-500 text-lg">
                Tap the microphone to start recording
              </p>
            )}
          </div>

          {/* Real-time Transcription */}
          {(isRecording || transcript) && (
            <div className="mb-6 p-4 bg-neutral-50 rounded-xl min-h-[80px] flex items-center justify-center">
              {transcript ? (
                <p className="text-neutral-700 text-lg leading-relaxed text-center">
                  {transcript}
                </p>
              ) : (
                <p className="text-neutral-400 text-lg italic">
                  Start speaking...
                </p>
              )}
            </div>
          )}

          {/* Recording Status */}
          {isRecording && (
            <div className="mb-6 flex items-center justify-center space-x-3 text-lg text-neutral-600">
              <div className={`w-3 h-3 rounded-full ${isPaused ? 'bg-yellow-500' : 'bg-red-500 animate-pulse'}`}></div>
              <span>{isPaused ? 'Paused' : 'Recording'}: {formatTime(recordingTime)}</span>
            </div>
          )}

          {/* Control Buttons */}
          {isRecording && (
            <div className="flex justify-center space-x-4">
              {!isPaused ? (
                <Button 
                  onClick={handlePauseRecording}
                  variant="outline"
                  size="lg"
                  className="px-6 py-3 rounded-xl font-medium flex items-center space-x-2"
                >
                  <Pause className="h-5 w-5" />
                  <span>Pause</span>
                </Button>
              ) : (
                <Button 
                  onClick={handleResumeRecording}
                  size="lg"
                  className="px-6 py-3 bg-primary text-white rounded-xl font-medium hover:bg-primary/90 transition-colors flex items-center space-x-2"
                >
                  <Play className="h-5 w-5" />
                  <span>Resume</span>
                </Button>
              )}
              
              <Button 
                onClick={handleStopRecording}
                variant="destructive"
                size="lg"
                className="px-6 py-3 rounded-xl font-medium flex items-center space-x-2"
              >
                <Square className="h-5 w-5" />
                <span>Stop</span>
              </Button>
            </div>
          )}

          {!isSupported && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mt-6">
              <p className="text-sm text-yellow-800">
                Voice recording is not supported in your browser. Please use the text editor instead.
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
