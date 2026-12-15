import { createFileRoute, redirect } from "@tanstack/react-router";
export const Route = createFileRoute("/policies/returns")({
  beforeLoad: () => { throw redirect({ to: "/policies/terms", statusCode: 301 }); },
});
