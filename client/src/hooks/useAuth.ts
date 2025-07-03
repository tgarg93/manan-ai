import { useQuery } from "@tanstack/react-query";

interface User {
  id: number;
  username: string;
  email?: string;
  name?: string;
}

export function useAuth() {
  const { data: user, isLoading, error } = useQuery<{ user: User }>({
    queryKey: ["/api/auth/user"],
    retry: false,
    refetchOnWindowFocus: false,
  });

  return {
    user: user?.user,
    isLoading,
    isAuthenticated: !!user?.user,
    error,
  };
}