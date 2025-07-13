import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, ArrowLeft, LogOut, Plus } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import ResetOnboardingButton from "./reset-onboarding-button";

interface NavigationHeaderProps {
  backHref?: string;
  showBackButton?: boolean;
  showNewEntryButton?: boolean;
  onNewEntry?: () => void;
}

export default function NavigationHeader({ 
  backHref = "/journal", 
  showBackButton = true,
  showNewEntryButton = false,
  onNewEntry
}: NavigationHeaderProps) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const logoutMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/auth/logout", {}),
    onSuccess: () => {
      queryClient.clear();
      // Use window.location for full page refresh to ensure clean logout state
      window.location.href = "/login";
    },
    onError: () => {
      toast({
        title: "Logout failed",
        description: "There was an error logging out. Please try again.",
        variant: "destructive",
      });
    },
  });

  return (
    <header className="border-b border-neutral-800/20 sticky top-0 z-50 bg-background/95 backdrop-blur-sm">
      <div className="max-w-4xl mx-auto px-6">
        <div className="flex justify-between items-center h-14">
          <div className="flex items-center space-x-3">
            {showBackButton && (
              <Link 
                href={backHref}
                className="text-muted-foreground hover:text-foreground transition-colors group"
              >
                <ArrowLeft className="h-4 w-4 group-hover:transform group-hover:-translate-x-1 transition-transform" />
              </Link>
            )}
            <Link href="/journal">
              <button className="text-2xl font-light text-foreground tracking-wide hover:text-foreground/80 transition-colors">
                मनन
              </button>
            </Link>
          </div>
          <div className="flex items-center space-x-2">
            {showNewEntryButton && onNewEntry && (
              <Button 
                onClick={onNewEntry}
                variant="outline" 
                size="sm" 
                className="text-sm"
              >
                <Plus className="h-4 w-4 mr-1" />
                New
              </Button>
            )}
            <ResetOnboardingButton />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground">
                  <MoreHorizontal className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem>
                  <Link href="/journals" className="w-full">
                    Journals
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <Link href="/insights" className="w-full">
                    Insights
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <Link href="/knowledge-graph" className="w-full">
                    Knowledge Graph
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <Link href="/profile" className="w-full">
                    Profile
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem 
                  onClick={() => logoutMutation.mutate()}
                  disabled={logoutMutation.isPending}
                  className="text-destructive focus:text-destructive"
                >
                  <LogOut className="h-4 w-4 mr-2" />
                  {logoutMutation.isPending ? "Logging out..." : "Logout"}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </header>
  );
}