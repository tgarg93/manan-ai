import { useState, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { 
  Plus, 
  Upload, 
  FileText, 
  Image, 
  FileX, 
  Calendar,
  Edit3,
  Trash2,
  Eye,
  EyeOff,
  X
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { formatDistanceToNow } from "date-fns";
import NavigationHeader from "@/components/navigation-header";
import type { NotesEntry, InsertNotesEntry } from "@shared/schema";

export default function Notes() {
  const [isCreating, setIsCreating] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [fromDate, setFromDate] = useState<Date | undefined>(undefined);
  const [toDate, setToDate] = useState<Date | undefined>(undefined);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: allNotes = [], isLoading } = useQuery<NotesEntry[]>({
    queryKey: ["/api/notes"],
  });

  // Filter notes based on date range
  const notes = allNotes.filter((note: NotesEntry) => {
    const noteDate = new Date(note.createdAt);
    const noteDateOnly = new Date(noteDate.getFullYear(), noteDate.getMonth(), noteDate.getDate());
    
    if (fromDate) {
      const fromDateOnly = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
      if (noteDateOnly < fromDateOnly) return false;
    }
    
    if (toDate) {
      const toDateOnly = new Date(toDate.getFullYear(), toDate.getMonth(), toDate.getDate());
      if (noteDateOnly > toDateOnly) return false;
    }
    
    return true;
  });

  const clearFilters = () => {
    setFromDate(undefined);
    setToDate(undefined);
  };

  const createNoteMutation = useMutation({
    mutationFn: async (data: { title: string; content: string; file?: File }) => {
      let fileData = null;
      let fileName = null;
      let fileMimeType = null;
      let fileSize = null;

      if (data.file) {
        fileData = await fileToBase64(data.file);
        fileName = data.file.name;
        fileMimeType = data.file.type;
        fileSize = data.file.size;
      }

      return await apiRequest("/api/notes", {
        method: "POST",
        body: {
          title: data.title,
          content: data.content,
          fileData,
          fileName,
          fileMimeType,
          fileSize,
        },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notes"] });
      setIsCreating(false);
      setNewTitle("");
      setNewContent("");
      setUploadedFile(null);
      toast({
        title: "Success",
        description: "Note created successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to create note",
        variant: "destructive",
      });
    },
  });

  const updateNoteMutation = useMutation({
    mutationFn: async (data: { id: number; title: string; content: string }) => {
      return await apiRequest(`/api/notes/${data.id}`, {
        method: "PATCH",
        body: {
          title: data.title,
          content: data.content,
        },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notes"] });
      setEditingId(null);
      toast({
        title: "Success",
        description: "Note updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update note",
        variant: "destructive",
      });
    },
  });

  const deleteNoteMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest(`/api/notes/${id}`, {
        method: "DELETE",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notes"] });
      toast({
        title: "Success",
        description: "Note deleted successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to delete note",
        variant: "destructive",
      });
    },
  });

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        const base64 = result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const validateFile = (file: File) => {
    const maxSize = 10 * 1024 * 1024; // 10MB
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain',
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp'
    ];

    if (file.size > maxSize) {
      toast({
        title: "File too large",
        description: "File must be smaller than 10MB",
        variant: "destructive",
      });
      return false;
    }

    if (!allowedTypes.includes(file.type)) {
      toast({
        title: "Invalid file type",
        description: "Only PDF, DOC, TXT, and image files are supported",
        variant: "destructive",
      });
      return false;
    }

    return true;
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      const file = files[0];
      if (validateFile(file)) {
        setUploadedFile(file);
        // Auto-generate title from filename if no title exists
        if (!newTitle.trim()) {
          setNewTitle(file.name.replace(/\.[^/.]+$/, "")); // Remove file extension
        }
      }
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && validateFile(file)) {
      setUploadedFile(file);
      // Auto-generate title from filename if no title exists
      if (!newTitle.trim()) {
        setNewTitle(file.name.replace(/\.[^/.]+$/, "")); // Remove file extension
      }
    }
  };

  const handleCreate = () => {
    // If uploading a file, title and content are optional
    if (uploadedFile) {
      const finalTitle = newTitle.trim() || uploadedFile.name.replace(/\.[^/.]+$/, "");
      const finalContent = newContent.trim() || `File: ${uploadedFile.name}`;
      
      createNoteMutation.mutate({
        title: finalTitle,
        content: finalContent,
        file: uploadedFile,
      });
      return;
    }

    // If no file, require title and content
    if (!newTitle.trim() || !newContent.trim()) {
      toast({
        title: "Missing information",
        description: "Please provide both title and content, or upload a file",
        variant: "destructive",
      });
      return;
    }

    createNoteMutation.mutate({
      title: newTitle,
      content: newContent,
    });
  };

  const handleUpdate = (note: NotesEntry, title: string, content: string) => {
    updateNoteMutation.mutate({
      id: note.id,
      title,
      content,
    });
  };

  const getFileIcon = (mimeType: string) => {
    if (mimeType.startsWith('image/')) {
      return <Image className="h-4 w-4" />;
    }
    return <FileText className="h-4 w-4" />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="min-h-screen bg-background">
      <NavigationHeader />
      
      <div className="max-w-4xl mx-auto p-6 pt-24">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Letters & Notes</h1>
            <p className="text-muted-foreground mt-2">
              Capture thoughts, save documents, and build your knowledge
            </p>
          </div>
          <Button
            onClick={() => setIsCreating(true)}
            className="gap-2"
          >
            <Plus className="h-4 w-4" />
            New Note
          </Button>
        </div>

        {/* Date Filters */}
        <div className="flex flex-wrap items-center gap-3 p-3 bg-white/5 rounded-xl border border-white/10 mb-6">
          <div className="flex items-center gap-2">
            <span className="text-sm text-white/70">From:</span>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-auto justify-start text-left font-normal bg-white/5 border-white/20 text-white hover:bg-white/10"
                >
                  <Calendar className="mr-2 h-4 w-4" />
                  {fromDate ? fromDate.toLocaleDateString() : "Select date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0 bg-slate-900 border-white/20" align="start">
                <CalendarComponent
                  mode="single"
                  selected={fromDate}
                  onSelect={setFromDate}
                  className="rounded-md border-0"
                  classNames={{
                    day_selected: "bg-purple-600 text-white",
                    day_today: "bg-purple-600/20 text-white",
                  }}
                />
              </PopoverContent>
            </Popover>
          </div>
          
          <div className="flex items-center gap-2">
            <span className="text-sm text-white/70">To:</span>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-auto justify-start text-left font-normal bg-white/5 border-white/20 text-white hover:bg-white/10"
                >
                  <Calendar className="mr-2 h-4 w-4" />
                  {toDate ? toDate.toLocaleDateString() : "Select date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0 bg-slate-900 border-white/20" align="start">
                <CalendarComponent
                  mode="single"
                  selected={toDate}
                  onSelect={setToDate}
                  className="rounded-md border-0"
                  classNames={{
                    day_selected: "bg-purple-600 text-white",
                    day_today: "bg-purple-600/20 text-white",
                  }}
                />
              </PopoverContent>
            </Popover>
          </div>
          
          {(fromDate || toDate) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="text-white/70 hover:text-white hover:bg-white/10"
            >
              <X className="mr-1 h-3 w-3" />
              Clear
            </Button>
          )}
          
          <div className="text-sm text-white/50 ml-auto">
            Showing {notes.length} of {allNotes.length} entries
          </div>
        </div>

        {/* Create new note form */}
        <AnimatePresence>
          {isCreating && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-6"
            >
              <Card>
                <CardHeader>
                  <h3 className="text-lg font-semibold">Create New Note</h3>
                  <p className="text-sm text-muted-foreground">
                    Add a title and content, or simply drag and drop a file
                  </p>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Input
                    placeholder="Note title (optional if uploading file)..."
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                  />
                  <Textarea
                    placeholder="Write your note here (optional if uploading file)..."
                    value={newContent}
                    onChange={(e) => setNewContent(e.target.value)}
                    rows={6}
                  />
                  
                  {/* Drag and drop file upload area */}
                  <div 
                    className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
                      isDragOver 
                        ? 'border-primary bg-primary/5' 
                        : 'border-muted-foreground/25 hover:border-muted-foreground/50'
                    }`}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                  >
                    <div className="space-y-2">
                      <Upload className="h-8 w-8 mx-auto text-muted-foreground" />
                      <div>
                        <p className="text-sm font-medium">Drop files here or click to upload</p>
                        <p className="text-xs text-muted-foreground">
                          PDF, DOC, TXT, and image files up to 10MB
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => fileInputRef.current?.click()}
                        className="gap-2"
                      >
                        <Upload className="h-4 w-4" />
                        Choose File
                      </Button>
                    </div>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.doc,.docx,.txt,.jpg,.jpeg,.png,.gif,.webp"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </div>

                  {uploadedFile && (
                    <div className="flex items-center gap-2 p-3 bg-muted rounded border">
                      {getFileIcon(uploadedFile.type)}
                      <div className="flex-1">
                        <p className="text-sm font-medium">{uploadedFile.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatFileSize(uploadedFile.size)}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setUploadedFile(null)}
                        className="p-1 h-8 w-8"
                      >
                        <FileX className="h-4 w-4" />
                      </Button>
                    </div>
                  )}

                  <div className="flex gap-2">
                    <Button
                      onClick={handleCreate}
                      disabled={createNoteMutation.isPending}
                    >
                      {createNoteMutation.isPending ? "Creating..." : "Create Note"}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setIsCreating(false);
                        setNewTitle("");
                        setNewContent("");
                        setUploadedFile(null);
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Notes list */}
        {isLoading ? (
          <div className="grid gap-4">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-6">
                  <div className="h-4 bg-muted rounded w-1/3 mb-2"></div>
                  <div className="h-3 bg-muted rounded w-full mb-1"></div>
                  <div className="h-3 bg-muted rounded w-2/3"></div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : notes.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No notes yet</h3>
              <p className="text-muted-foreground mb-4">
                Create your first note to start building your knowledge base
              </p>
              <Button onClick={() => setIsCreating(true)} className="gap-2">
                <Plus className="h-4 w-4" />
                Create First Note
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {notes.map((note: NotesEntry) => (
              <NoteCard
                key={note.id}
                note={note}
                isEditing={editingId === note.id}
                isExpanded={expandedId === note.id}
                onEdit={() => setEditingId(note.id)}
                onCancelEdit={() => setEditingId(null)}
                onUpdate={handleUpdate}
                onDelete={() => deleteNoteMutation.mutate(note.id)}
                onToggleExpand={() => setExpandedId(expandedId === note.id ? null : note.id)}
                isUpdating={updateNoteMutation.isPending}
                isDeleting={deleteNoteMutation.isPending}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

interface NoteCardProps {
  note: NotesEntry;
  isEditing: boolean;
  isExpanded: boolean;
  onEdit: () => void;
  onCancelEdit: () => void;
  onUpdate: (note: NotesEntry, title: string, content: string) => void;
  onDelete: () => void;
  onToggleExpand: () => void;
  isUpdating: boolean;
  isDeleting: boolean;
}

function NoteCard({
  note,
  isEditing,
  isExpanded,
  onEdit,
  onCancelEdit,
  onUpdate,
  onDelete,
  onToggleExpand,
  isUpdating,
  isDeleting,
}: NoteCardProps) {
  const [editTitle, setEditTitle] = useState(note.title);
  const [editContent, setEditContent] = useState(note.content);

  const getFileIcon = (mimeType: string) => {
    if (mimeType.startsWith('image/')) {
      return <Image className="h-4 w-4" />;
    }
    return <FileText className="h-4 w-4" />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const downloadFile = () => {
    if (note.fileData && note.fileName) {
      const link = document.createElement('a');
      link.href = `data:${note.fileMimeType};base64,${note.fileData}`;
      link.download = note.fileName;
      link.click();
    }
  };

  return (
    <Card>
      <CardContent className="p-6">
        {isEditing ? (
          <div className="space-y-4">
            <Input
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              placeholder="Note title..."
            />
            <Textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              rows={6}
              placeholder="Note content..."
            />
            <div className="flex gap-2">
              <Button
                onClick={() => onUpdate(note, editTitle, editContent)}
                disabled={isUpdating}
                size="sm"
              >
                {isUpdating ? "Saving..." : "Save"}
              </Button>
              <Button
                variant="outline"
                onClick={onCancelEdit}
                size="sm"
              >
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <div>
            <div className="flex items-start justify-between mb-2">
              <h3 className="text-lg font-semibold">{note.title}</h3>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onToggleExpand}
                  className="h-8 w-8 p-0"
                >
                  {isExpanded ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onEdit}
                  className="h-8 w-8 p-0"
                >
                  <Edit3 className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onDelete}
                  disabled={isDeleting}
                  className="h-8 w-8 p-0 text-red-500 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
            
            <div className="text-sm text-muted-foreground mb-3">
              <Calendar className="h-4 w-4 inline mr-1" />
              {formatDistanceToNow(new Date(note.createdAt), { addSuffix: true })}
            </div>

            <div className={`prose prose-sm max-w-none ${isExpanded ? '' : 'line-clamp-3'}`}>
              <p className="whitespace-pre-wrap">{note.content}</p>
            </div>

            {note.fileName && (
              <div className="mt-4 p-3 bg-muted rounded-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {getFileIcon(note.fileMimeType || '')}
                    <span className="text-sm font-medium">{note.fileName}</span>
                    <span className="text-xs text-muted-foreground">
                      ({formatFileSize(note.fileSize || 0)})
                    </span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={downloadFile}
                  >
                    Download
                  </Button>
                </div>
              </div>
            )}

            {note.sentimentLabel && (
              <div className="mt-3">
                <Badge variant="secondary">
                  {note.sentimentLabel}
                </Badge>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}