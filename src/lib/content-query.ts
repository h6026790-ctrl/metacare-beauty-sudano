import { queryOptions } from "@tanstack/react-query";
import { publicContent } from "@/lib/api/content.functions";
export const contentQuery = () => queryOptions({ queryKey: ["public-content"], queryFn: () => publicContent(), staleTime: 0 });
