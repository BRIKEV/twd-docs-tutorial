import { useNavigate, useNavigation } from "react-router";
import { Button } from "@/components/ui/button";

/** Error boundary of a route whose loader failed. */
export default function LoadError() {
  const navigate = useNavigate();
  const navigation = useNavigation();

  // A navigation, not useRevalidator: when the answer is very fast, React can
  // skip the render with the "loading" state, and then the error stays.
  const retry = () => navigate(".", { replace: true });

  return (
    <div role="alert" className="mx-auto max-w-md rounded-lg border bg-card p-8 text-center">
      <h1 className="text-xl font-bold">This page could not be loaded</h1>
      <p className="mt-2 text-muted-foreground">The API did not answer as expected.</p>
      <Button className="mt-6" onClick={retry} disabled={navigation.state === "loading"}>
        Try again
      </Button>
    </div>
  );
}
