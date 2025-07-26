import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { 
  BookOpen, 
  Brain, 
  BarChart3, 
  User, 
  LogOut, 
  Menu,
  Plus,
  Archive,
  ArrowLeft,
  FileText
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import ResetOnboardingButton from "@/components/reset-onboarding-button";
import logoImage from "@assets/ChatGPT Image Jul 12, 2025, 09_36_18 PM_1752555687239.png";

interface NavigationHeaderProps {
  showBackButton?: boolean;
  showNewEntryButton?: boolean;
  onNewEntry?: () => void;
}

export default function NavigationHeader({ 
  showBackButton = true, 
  showNewEntryButton = false, 
  onNewEntry 
}: NavigationHeaderProps) {
  const [location] = useLocation();

  const handleLogout = async () => {
    try {
      await apiRequest("POST", "/api/auth/logout");
      window.location.href = '/login';
    } catch (error) {
      console.error('Logout error:', error);
      window.location.href = '/login';
    }
  };

  const navigationItems = [
    { 
      path: "/journal", 
      icon: BookOpen, 
      label: "Home",
      isActive: location === "/" || location === "/journal"
    },
    { 
      path: "/journals", 
      icon: Archive, 
      label: "Journal Entries",
      isActive: location === "/journals"
    },
    { 
      path: "/notes", 
      icon: FileText, 
      label: "Letters & Notes",
      isActive: location === "/notes"
    },
    { 
      path: "/insights", 
      icon: BarChart3, 
      label: "Insights",
      isActive: location === "/insights"
    },
    { 
      path: "/knowledge-graph", 
      icon: Brain, 
      label: "Knowledge Graph",
      isActive: location === "/knowledge-graph"
    },
    { 
      path: "/profile", 
      icon: User, 
      label: "Profile",
      isActive: location === "/profile"
    },
  ];

  return (
    <header className="fixed top-0 left-0 right-0 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 z-50">
      <div className="flex items-center justify-between px-4 py-3">
        {/* Left side - Logo and optional back button */}
        <div className="flex items-center gap-4">
          {showBackButton && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => window.history.back()}
              className="p-2"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
          )}
          
          <Link to="/journal" className="flex items-center">
            <img 
              src={logoImage} 
              alt="Manan" 
              className="w-16 h-16 object-contain"
            />
          </Link>
        </div>

        {/* Right side - New Entry button and Hamburger menu */}
        <div className="flex items-center gap-3">
          {showNewEntryButton && onNewEntry && (
            <Button 
              onClick={onNewEntry}
              size="sm"
              className="gap-2"
            >
              <Plus className="h-4 w-4" />
              New Entry
            </Button>
          )}

          {/* Prominent Hamburger Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="lg"
                className="p-3 hover:bg-accent rounded-lg border border-border/50"
              >
                <Menu className="h-6 w-6" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 p-2">
              {/* Navigation Items */}
              {navigationItems.map((item) => {
                const Icon = item.icon;
                return (
                  <DropdownMenuItem key={item.path} asChild>
                    <Link to={item.path} className="cursor-pointer">
                      <div className={`flex items-center gap-3 px-2 py-2 rounded-md w-full ${
                        item.isActive ? 'bg-accent text-accent-foreground' : ''
                      }`}>
                        <Icon className="h-4 w-4" />
                        {item.label}
                      </div>
                    </Link>
                  </DropdownMenuItem>
                );
              })}
              
              {/* Divider */}
              <div className="h-px bg-border my-2" />
              
              {/* Development Tools */}
              <div className="px-2 py-1">
                <ResetOnboardingButton />
              </div>
              
              {/* Logout */}
              <DropdownMenuItem onClick={handleLogout} className="text-red-600 cursor-pointer">
                <div className="flex items-center gap-3 px-2 py-2 w-full">
                  <LogOut className="h-4 w-4" />
                  Logout
                </div>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}