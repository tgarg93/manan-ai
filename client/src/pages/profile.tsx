import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Camera, Edit3, Save, X } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import NavigationHeader from "@/components/navigation-header";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

interface UserProfile {
  id: number;
  username: string;
  email?: string;
  profilePicture?: string;
  name?: string;
  dateOfBirth?: string;
  sex?: string;
  relationship?: string;
  location?: string;
}

export default function Profile() {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<Partial<UserProfile>>({});
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: profile, isLoading } = useQuery<UserProfile>({
    queryKey: ["/api/profile"],
    refetchOnWindowFocus: false,
  });

  const updateProfileMutation = useMutation({
    mutationFn: (data: Partial<UserProfile>) => 
      apiRequest("PATCH", "/api/profile", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/profile"] });
      setIsEditing(false);
      toast({
        title: "Profile updated",
        description: "Your profile has been successfully updated.",
        duration: 1000,
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update profile. Please try again.",
        variant: "destructive",
        duration: 1000,
      });
    },
  });

  const logoutMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/auth/logout", {}),
    onSuccess: () => {
      queryClient.clear();
      toast({
        title: "Logged out",
        description: "You have been logged out successfully.",
        duration: 1000,
      });
      setLocation("/login");
    },
    onError: () => {
      // Even if logout fails on server, clear local state
      queryClient.clear();
      setLocation("/login");
    },
  });

  const deleteAccountMutation = useMutation({
    mutationFn: () => apiRequest("DELETE", "/api/auth/delete-account", {}),
    onSuccess: () => {
      queryClient.clear();
      // Clear localStorage including onboarding data
      localStorage.clear();
      toast({
        title: "Account deleted",
        description: "Your account has been permanently deleted.",
        duration: 1000,
      });
      // Use window.location to ensure complete redirect
      window.location.href = "/login";
    },
    onError: (error: Error) => {
      // Check if it's actually a success (account deleted but session cleared)
      if (error.message.includes("401") || error.message.includes("Unauthorized")) {
        // This likely means the deletion succeeded but session was cleared
        queryClient.clear();
        localStorage.clear();
        toast({
          title: "Account deleted",
          description: "Your account has been permanently deleted.",
          duration: 1000,
        });
        window.location.href = "/login";
      } else {
        toast({
          title: "Error",
          description: "Failed to delete account. Please try again.",
          variant: "destructive",
          duration: 1000,
        });
      }
    },
  });

  const resetOnboarding = () => {
    localStorage.removeItem('onboardingData');
    toast({
      title: "Onboarding reset",
      description: "Page will refresh to restart onboarding flow.",
      duration: 1000,
    });
    setTimeout(() => {
      window.location.reload();
    }, 1000);
  };

  const handleEdit = () => {
    setFormData(profile || {});
    setIsEditing(true);
  };

  const handleSave = () => {
    updateProfileMutation.mutate(formData);
  };

  const handleCancel = () => {
    setFormData({});
    setIsEditing(false);
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const getInitials = (name?: string) => {
    if (!name) return "U";
    return name.split(" ").map(n => n[0]).join("").toUpperCase();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <NavigationHeader />
        <div className="max-w-4xl mx-auto p-6 pt-24">
          <div className="animate-pulse space-y-6">
            <div className="flex items-center justify-between">
              <div className="h-8 bg-muted rounded w-32"></div>
              <div className="h-9 bg-muted rounded w-24"></div>
            </div>
            <div className="bg-card rounded-2xl p-6 space-y-4">
              <div className="flex items-center space-x-4">
                <div className="h-20 w-20 bg-muted rounded-full"></div>
                <div className="space-y-2">
                  <div className="h-4 bg-muted rounded w-32"></div>
                  <div className="h-3 bg-muted rounded w-24"></div>
                </div>
              </div>
              <div className="space-y-3">
                {[1, 2, 3, 4, 5].map(i => (
                  <div key={i} className="space-y-2">
                    <div className="h-3 bg-muted rounded w-20"></div>
                    <div className="h-8 bg-muted rounded"></div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <NavigationHeader />
      <div className="max-w-4xl mx-auto p-6 pt-24">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold text-foreground">Profile</h1>
          {!isEditing ? (
            <Button
              onClick={handleEdit}
              variant="outline"
              className="border-border"
            >
              <Edit3 className="h-4 w-4 mr-2" />
              Edit Profile
            </Button>
          ) : (
            <div className="flex space-x-2">
              <Button
                onClick={handleSave}
                disabled={updateProfileMutation.isPending}
                className="bg-primary hover:bg-primary/90"
              >
                <Save className="h-4 w-4 mr-2" />
                Save
              </Button>
              <Button
                onClick={handleCancel}
                variant="outline"
                className="border-border"
              >
                <X className="h-4 w-4 mr-2" />
                Cancel
              </Button>
            </div>
          )}
        </div>

        <Card className="bg-card border-border">
          <CardHeader className="text-center pb-4">
            <div className="flex justify-center mb-4">
              <div className="relative">
                <Avatar className="h-20 w-20">
                  <AvatarImage src={isEditing ? formData.profilePicture : profile?.profilePicture} />
                  <AvatarFallback className="bg-primary text-primary-foreground text-xl">
                    {getInitials(isEditing ? formData.name : profile?.name)}
                  </AvatarFallback>
                </Avatar>
                {isEditing && (
                  <Button
                    size="sm"
                    className="absolute -bottom-2 -right-2 h-8 w-8 rounded-full p-0 bg-primary hover:bg-primary/90"
                  >
                    <Camera className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
            <CardTitle className="text-foreground">
              {isEditing ? formData.name || "Enter your name" : profile?.name || "Name not set"}
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Personal Information Section */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-foreground border-b border-border pb-2">Personal Information</h3>
              <div className="grid gap-6">
              <div className="space-y-2">
                <Label htmlFor="name" className="text-sm font-medium text-foreground">Full Name</Label>
                {isEditing ? (
                  <Input
                    id="name"
                    value={formData.name || ""}
                    onChange={(e) => handleInputChange("name", e.target.value)}
                    placeholder="Enter your full name"
                    className="bg-background border-border"
                  />
                ) : (
                  <p className="text-foreground px-3 py-2 bg-muted rounded-md border border-border">
                    {profile?.name || "Not set"}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="dateOfBirth" className="text-sm font-medium text-foreground">Date of Birth</Label>
                {isEditing ? (
                  <Input
                    id="dateOfBirth"
                    type="date"
                    value={formData.dateOfBirth || ""}
                    onChange={(e) => handleInputChange("dateOfBirth", e.target.value)}
                    className="bg-background border-border"
                  />
                ) : (
                  <p className="text-foreground px-3 py-2 bg-muted rounded-md border border-border">
                    {profile?.dateOfBirth ? new Date(profile.dateOfBirth + 'T00:00:00').toLocaleDateString() : "Not set"}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="sex" className="text-sm font-medium text-foreground">Sex</Label>
                {isEditing ? (
                  <Select
                    value={formData.sex || ""}
                    onValueChange={(value) => handleInputChange("sex", value)}
                  >
                    <SelectTrigger className="bg-background border-border">
                      <SelectValue placeholder="Select your sex" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                      <SelectItem value="prefer-not-to-say">Prefer not to say</SelectItem>
                    </SelectContent>
                  </Select>
                ) : (
                  <p className="text-foreground px-3 py-2 bg-muted rounded-md border border-border">
                    {profile?.sex ? profile.sex.charAt(0).toUpperCase() + profile.sex.slice(1) : "Not set"}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="relationship" className="text-sm font-medium text-foreground">Relationship Status</Label>
                {isEditing ? (
                  <Select
                    value={formData.relationship || ""}
                    onValueChange={(value) => handleInputChange("relationship", value)}
                  >
                    <SelectTrigger className="bg-background border-border">
                      <SelectValue placeholder="Select your relationship status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="single">Single</SelectItem>
                      <SelectItem value="in-relationship">In a relationship</SelectItem>
                      <SelectItem value="married">Married</SelectItem>
                      <SelectItem value="divorced">Divorced</SelectItem>
                      <SelectItem value="widowed">Widowed</SelectItem>
                      <SelectItem value="complicated">It's complicated</SelectItem>
                      <SelectItem value="prefer-not-to-say">Prefer not to say</SelectItem>
                    </SelectContent>
                  </Select>
                ) : (
                  <p className="text-foreground px-3 py-2 bg-muted rounded-md border border-border">
                    {profile?.relationship ? profile.relationship.split("-").map((word: string) => 
                      word.charAt(0).toUpperCase() + word.slice(1)
                    ).join(" ") : "Not set"}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="location" className="text-sm font-medium text-foreground">Address</Label>
                {isEditing ? (
                  <Input
                    id="location"
                    value={formData.location || ""}
                    onChange={(e) => handleInputChange("location", e.target.value)}
                    placeholder="Enter your full address (e.g., 123 Main St, City, State, ZIP)"
                    className="bg-background border-border"
                  />
                ) : (
                  <p className="text-foreground px-3 py-2 bg-muted rounded-md border border-border">
                    {profile?.location || "Not set"}
                  </p>
                )}
              </div>
            </div>
            </div>

            {/* Account Settings Section */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-foreground border-b border-border pb-2">Account Settings</h3>
              <div className="grid gap-4">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-medium text-foreground">Email Address</Label>
                  <p className="text-foreground px-3 py-2 bg-muted rounded-md border border-border">
                    {profile?.email || "No email set"}
                  </p>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-foreground">Password</Label>
                  <p className="text-muted-foreground px-3 py-2 bg-muted rounded-md border border-border">
                    ••••••••••••
                  </p>
                </div>
                
                {/* Development tools - only show for testing account */}
                {profile?.email === 'test@mananai.com' && (
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-foreground">Development Tools</Label>
                    <Button
                      variant="outline"
                      onClick={resetOnboarding}
                      className="w-full justify-start"
                    >
                      Reset Onboarding Flow
                    </Button>
                    <p className="text-xs text-muted-foreground">
                      Clear onboarding data and restart the welcome experience
                    </p>
                  </div>
                )}

                {/* Delete Account */}
                <div className="space-y-2">
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="destructive">
                        Delete Account
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete Account</AlertDialogTitle>
                        <AlertDialogDescription>
                          Are you sure you want to delete your account? This action cannot be undone. 
                          All your journal entries, knowledge graph data, and personal information will be permanently deleted.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => deleteAccountMutation.mutate()}
                          disabled={deleteAccountMutation.isPending}
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                          {deleteAccountMutation.isPending ? "Deleting..." : "Delete Account"}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}