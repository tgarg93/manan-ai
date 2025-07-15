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
  X,
  Plus,
  Archive
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import ResetOnboardingButton from "@/components/reset-onboarding-button";
import logoImage from "@assets/ChatGPT Image Jul 12, 2025, 09_36_18 PM_1752555606477.png";

interface SidebarProps {
  onNewEntry?: () => void;
  showNewEntryButton?: boolean;
}

export default function Sidebar({ onNewEntry, showNewEntryButton = false }: SidebarProps) {
  const [location] = useLocation();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const handleLogout = async () => {
    try {
      await apiRequest("POST", "/api/auth/logout");
      // Force full page refresh to clear all state
      window.location.href = '/login';
    } catch (error) {
      console.error('Logout error:', error);
      // Force logout anyway
      window.location.href = '/login';
    }
  };

  const navigationItems = [
    { 
      path: "/journal", 
      icon: BookOpen, 
      label: "Journal",
      isActive: location === "/" || location === "/journal"
    },
    { 
      path: "/journals", 
      icon: Archive, 
      label: "All Entries",
      isActive: location === "/journals"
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
    <>
      {/* Mobile overlay */}
      {!isCollapsed && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setIsCollapsed(true)}
        />
      )}
      
      {/* Sidebar */}
      <div className={`
        fixed top-0 left-0 h-full bg-background border-r border-border z-50 transition-all duration-300 ease-in-out
        ${isCollapsed ? '-translate-x-full lg:translate-x-0 lg:w-16' : 'translate-x-0 w-64'}
      `}>
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-border">
            {!isCollapsed && (
              <Link href="/journal" className="flex items-center gap-3">
                <img 
                  src={logoImage} 
                  alt="Manan" 
                  className="w-8 h-8 object-contain"
                />
                <span className="text-xl font-semibold text-foreground">Manan</span>
              </Link>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="lg:hidden"
            >
              {isCollapsed ? <Menu className="h-4 w-4" /> : <X className="h-4 w-4" />}
            </Button>
          </div>

          {/* Navigation */}
          <div className="flex-1 px-3 py-4 space-y-2">
            {showNewEntryButton && onNewEntry && !isCollapsed && (
              <Button 
                onClick={onNewEntry}
                className="w-full justify-start mb-4"
                size="sm"
              >
                <Plus className="h-4 w-4 mr-2" />
                New Entry
              </Button>
            )}

            {navigationItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link key={item.path} href={item.path}>
                  <Button
                    variant={item.isActive ? "secondary" : "ghost"}
                    className={`w-full justify-start ${isCollapsed ? 'px-2' : ''}`}
                    size="sm"
                  >
                    <Icon className={`h-4 w-4 ${isCollapsed ? '' : 'mr-2'}`} />
                    {!isCollapsed && item.label}
                  </Button>
                </Link>
              );
            })}
          </div>

          {/* Footer */}
          <div className="p-3 border-t border-border space-y-2">
            {!isCollapsed && <ResetOnboardingButton />}
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className={`w-full justify-start ${isCollapsed ? 'px-2' : ''}`}
                  size="sm"
                >
                  <LogOut className={`h-4 w-4 ${isCollapsed ? '' : 'mr-2'}`} />
                  {!isCollapsed && "Logout"}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem onClick={handleLogout} className="text-red-600">
                  <LogOut className="h-4 w-4 mr-2" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      {/* Mobile menu button for collapsed state */}
      {isCollapsed && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsCollapsed(false)}
          className="fixed top-4 left-4 z-40 lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </Button>
      )}
    </>
  );
}