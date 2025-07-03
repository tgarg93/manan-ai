import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Link, useLocation } from "wouter";

const registerSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters"),
  email: z.string().email("Please enter a valid email address").optional().or(z.literal("")),
  password: z.string().min(6, "Password must be at least 6 characters"),
  confirmPassword: z.string(),
  name: z.string().optional(),
  migrateDemoData: z.boolean().optional(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type RegisterForm = z.infer<typeof registerSchema>;

interface DemoData {
  entryCount: number;
  knowledgeNodeCount: number;
  relationshipCount: number;
}

export default function Register() {
  const [, setLocation] = useLocation();
  const [migrateDemoData, setMigrateDemoData] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch demo data information
  const { data: demoData } = useQuery<DemoData>({
    queryKey: ["/api/auth/demo-data"],
    retry: false,
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
  });

  const registerMutation = useMutation({
    mutationFn: (data: RegisterForm) => {
      const { confirmPassword, ...submitData } = data;
      return apiRequest("POST", "/api/auth/register", submitData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      toast({
        title: "Welcome to मनन!",
        description: "Your account has been created successfully.",
      });
      setLocation("/journal");
    },
    onError: (error: Error) => {
      toast({
        title: "Registration failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: RegisterForm) => {
    // Include migration preference
    setValue("migrateDemoData", migrateDemoData);
    registerMutation.mutate({ ...data, migrateDemoData });
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <Card className="w-full max-w-md bg-card border-border">
        <CardHeader className="text-center">
          <div className="mb-4">
            <h1 className="text-4xl font-light text-foreground tracking-wide">मनन</h1>
            <p className="text-muted-foreground mt-2">AI-Powered Journal & Reflection</p>
          </div>
          <CardTitle className="text-2xl text-foreground">Create Account</CardTitle>
          <p className="text-muted-foreground">Join us and start your mindful journey</p>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username" className="text-sm font-medium text-foreground">
                Username *
              </Label>
              <Input
                id="username"
                type="text"
                placeholder="Choose a username"
                className="bg-background border-border"
                {...register("username")}
              />
              {errors.username && (
                <p className="text-sm text-destructive">{errors.username.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm font-medium text-foreground">
                Email (optional)
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="Enter your email"
                className="bg-background border-border"
                {...register("email")}
              />
              {errors.email && (
                <p className="text-sm text-destructive">{errors.email.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="name" className="text-sm font-medium text-foreground">
                Full Name (optional)
              </Label>
              <Input
                id="name"
                type="text"
                placeholder="Enter your full name"
                className="bg-background border-border"
                {...register("name")}
              />
              {errors.name && (
                <p className="text-sm text-destructive">{errors.name.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-sm font-medium text-foreground">
                Password *
              </Label>
              <Input
                id="password"
                type="password"
                placeholder="Create a password"
                className="bg-background border-border"
                {...register("password")}
              />
              {errors.password && (
                <p className="text-sm text-destructive">{errors.password.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword" className="text-sm font-medium text-foreground">
                Confirm Password *
              </Label>
              <Input
                id="confirmPassword"
                type="password"
                placeholder="Confirm your password"
                className="bg-background border-border"
                {...register("confirmPassword")}
              />
              {errors.confirmPassword && (
                <p className="text-sm text-destructive">{errors.confirmPassword.message}</p>
              )}
            </div>

            {demoData && (demoData.entryCount > 0 || demoData.knowledgeNodeCount > 0) && (
              <div className="space-y-3 p-4 bg-muted/50 rounded-lg border border-border">
                <div className="text-sm font-medium text-foreground">Keep Your Demo Data</div>
                <p className="text-sm text-muted-foreground">
                  You have {demoData.entryCount} journal entries and {demoData.knowledgeNodeCount} knowledge insights from exploring the demo.
                </p>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="migrateDemoData"
                    checked={migrateDemoData}
                    onCheckedChange={setMigrateDemoData}
                  />
                  <Label htmlFor="migrateDemoData" className="text-sm font-medium text-foreground">
                    Transfer my demo data to this new account
                  </Label>
                </div>
              </div>
            )}

            <Button
              type="submit"
              className="w-full bg-primary hover:bg-primary/90"
              disabled={registerMutation.isPending}
            >
              {registerMutation.isPending ? "Creating account..." : "Create Account"}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-muted-foreground">
              Already have an account?{" "}
              <Link href="/login" className="text-primary hover:underline">
                Sign in
              </Link>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}