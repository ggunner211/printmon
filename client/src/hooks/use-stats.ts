import { useQuery } from "@tanstack/react-query";
import type { DashboardStats } from "@/lib/types";

export function useStats() {
  return useQuery<DashboardStats>({
    queryKey: ["/api/stats"],
    refetchInterval: 30000, // Refresh every 30 seconds
  });
}
