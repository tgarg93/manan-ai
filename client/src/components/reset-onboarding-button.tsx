import { useState } from "react";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Trash2, Loader2 } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface ResetOnboardingButtonProps {
  onReset?: () => void;
}

export default function ResetOnboardingButton({ onReset }: ResetOnboardingButtonProps) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  const resetMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/auth/reset-onboarding");
    },
    onSuccess: async (response) => {
      const data = await response.json();
      toast({
        title: "Onboarding Reset",
        description: `Deleted ${data.deletedEntries} journal entries and cleaned up knowledge data.`,
        duration: 3000,
      });
      
      // Clear local storage
      localStorage.removeItem('onboardingCompleted');
      localStorage.removeItem('onboardingData');
      
      setOpen(false);
      
      if (onReset) {
        onReset();
      } else {
        // Refresh the page to trigger onboarding flow
        window.location.reload();
      }
    },
    onError: (error: any) => {
      const errorMessage = error.message?.includes('403') 
        ? "Onboarding reset is only available for test accounts"
        : "Failed to reset onboarding data";
        
      toast({
        title: "Reset Failed",
        description: errorMessage,
        variant: "destructive",
        duration: 5000,
      });
    },
  });

  // Only show for test accounts (check email pattern)
  const isTestAccount = window.location.hostname.includes('localhost') || 
                       window.location.hostname.includes('replit.dev') ||
                       window.location.search.includes('test=true');

  if (!isTestAccount) {
    return null;
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="text-orange-600 border-orange-600 hover:bg-orange-50 dark:hover:bg-orange-950"
        >
          <Trash2 className="h-4 w-4 mr-2" />
          Reset Onboarding
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Reset Onboarding Data</AlertDialogTitle>
          <AlertDialogDescription>
            This will delete all your journal entries and knowledge graph data, returning you to the onboarding flow. 
            This action cannot be undone.
            <br /><br />
            <strong>Note:</strong> This feature is only available for test accounts.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => resetMutation.mutate()}
            disabled={resetMutation.isPending}
            className="bg-orange-600 hover:bg-orange-700"
          >
            {resetMutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Resetting...
              </>
            ) : (
              "Reset Data"
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}