import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Lightbulb } from "lucide-react";

export default function DailyPrompt() {
  const { data: prompt, isLoading } = useQuery({
    queryKey: ["/api/daily-prompt"],
    refetchOnWindowFocus: false,
  });

  if (isLoading) {
    return (
      <div className="text-center animate-pulse">
        <div className="h-12 sm:h-16 md:h-20 bg-muted rounded w-3/4 mx-auto"></div>
      </div>
    );
  }

  if (!prompt || !(prompt as any)?.prompt) {
    return (
      <div className="text-center">
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-medium text-foreground leading-tight">
          What's on your mind?
        </h1>
      </div>
    );
  }

  return (
    <div className="text-center">
      <h1 className="text-3xl sm:text-4xl md:text-5xl font-medium text-foreground leading-tight">
        {(prompt as any)?.prompt}
      </h1>
    </div>
  );
}
