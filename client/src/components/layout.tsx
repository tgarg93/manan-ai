import Sidebar from "@/components/sidebar";

interface LayoutProps {
  children: React.ReactNode;
  onNewEntry?: () => void;
  showNewEntryButton?: boolean;
}

export default function Layout({ children, onNewEntry, showNewEntryButton = false }: LayoutProps) {
  return (
    <div className="min-h-screen bg-background">
      <Sidebar onNewEntry={onNewEntry} showNewEntryButton={showNewEntryButton} />
      {/* Main content with left margin for sidebar */}
      <div className="lg:ml-72 min-h-screen">
        {children}
      </div>
    </div>
  );
}