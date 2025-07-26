import { useState, useRef, useCallback } from "react";

interface SpeechRecognitionEvent {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionResult {
  [index: number]: SpeechRecognitionAlternative;
  length: number;
  isFinal: boolean;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultList {
  [index: number]: SpeechRecognitionResult;
  length: number;
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onstart: ((this: SpeechRecognition, ev: Event) => any) | null;
  onend: ((this: SpeechRecognition, ev: Event) => any) | null;
  onerror: ((this: SpeechRecognition, ev: Event) => any) | null;
  onresult: ((this: SpeechRecognition, ev: SpeechRecognitionEvent) => any) | null;
}

declare global {
  interface Window {
    SpeechRecognition: {
      new (): SpeechRecognition;
    };
    webkitSpeechRecognition: {
      new (): SpeechRecognition;
    };
  }
}

export function useSpeechRecognition() {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  const isSupported = 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;

  const startListening = useCallback(() => {
    if (!isSupported) {
      console.error("Speech recognition is not supported in this browser");
      return;
    }

    try {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();

      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'en-US';
      
      // Improve recognition quality
      if ('maxAlternatives' in recognitionRef.current) {
        (recognitionRef.current as any).maxAlternatives = 5;
      }
      
      // Add grammar hints for better accuracy
      if ('grammars' in recognitionRef.current) {
        try {
          const grammar = new (window as any).SpeechGrammarList();
          // Add common names and words that get mistranscribed
          const grammarString = '#JSGF V1.0; grammar names; public <name> = Tushar | Alex | Manan | journal | journaling | reflection;';
          grammar.addFromString(grammarString, 1);
          (recognitionRef.current as any).grammars = grammar;
        } catch (e) {
          // Grammar not supported, continue without it
        }
      }

      recognitionRef.current.onstart = () => {
        setIsListening(true);
      };

      recognitionRef.current.onresult = (event: SpeechRecognitionEvent) => {
        let finalTranscript = "";
        let interimTranscript = "";

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          
          // Choose the highest confidence alternative if available
          let bestTranscript = result[0].transcript;
          let bestConfidence = result[0].confidence || 0;
          
          // Check for better alternatives
          for (let j = 1; j < result.length; j++) {
            if (result[j].confidence && result[j].confidence > bestConfidence) {
              bestTranscript = result[j].transcript;
              bestConfidence = result[j].confidence;
            }
          }
          
          if (result.isFinal) {
            // Clean up and add punctuation to final transcript
            let cleanedTranscript = bestTranscript.trim();
            
            // Add period if sentence doesn't end with punctuation
            if (cleanedTranscript && !/[.!?]$/.test(cleanedTranscript)) {
              cleanedTranscript += '.';
            }
            
            // Add space before if not the first word
            if (finalTranscript && cleanedTranscript) {
              cleanedTranscript = ' ' + cleanedTranscript;
            }
            
            finalTranscript += cleanedTranscript;
          } else {
            interimTranscript += bestTranscript;
          }
        }

        setTranscript(prev => prev + finalTranscript);
        setInterimTranscript(interimTranscript);
      };

      recognitionRef.current.onerror = (event) => {
        console.error("Speech recognition error:", event);
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
        setInterimTranscript("");
      };

      recognitionRef.current.start();
    } catch (error) {
      console.error("Error starting speech recognition:", error);
      setIsListening(false);
    }
  }, [isSupported]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
  }, []);

  const resetTranscript = useCallback(() => {
    setTranscript("");
    setInterimTranscript("");
  }, []);

  return {
    isSupported,
    isListening,
    transcript: transcript + interimTranscript,
    startListening,
    stopListening,
    resetTranscript,
  };
}
