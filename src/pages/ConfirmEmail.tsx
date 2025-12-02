import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle2, XCircle } from "lucide-react";

const ConfirmEmail = () => {
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const confirmEmail = async () => {
      try {
        // Check if user is already confirmed
        const { data: { user } } = await supabase.auth.getUser();
        
        if (user?.email_confirmed_at) {
          setStatus("success");
          toast({
            title: "Email confirmed",
            description: "Your email has been successfully verified.",
          });
        } else {
          setStatus("error");
        }
      } catch (error) {
        console.error("Error confirming email:", error);
        setStatus("error");
      }
    };

    confirmEmail();
  }, [toast]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-secondary/20 to-background p-4">
      <Card className="w-full max-w-md p-6 sm:p-8 space-y-6 text-center">
        {status === "loading" && (
          <>
            <div className="space-y-2">
              <h1 className="text-2xl sm:text-3xl font-bold">Confirming Email...</h1>
              <p className="text-muted-foreground">Please wait while we verify your email.</p>
            </div>
          </>
        )}

        {status === "success" && (
          <>
            <div className="flex justify-center">
              <CheckCircle2 className="h-16 w-16 text-green-500" />
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-hero bg-clip-text text-transparent">
                Email Confirmed!
              </h1>
              <p className="text-muted-foreground">
                Your email has been successfully verified. You can now log in to your account.
              </p>
            </div>
            <Button
              onClick={() => navigate("/login")}
              className="w-full bg-gradient-hero hover:opacity-90"
            >
              Go to Login
            </Button>
          </>
        )}

        {status === "error" && (
          <>
            <div className="flex justify-center">
              <XCircle className="h-16 w-16 text-destructive" />
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl sm:text-3xl font-bold">Confirmation Failed</h1>
              <p className="text-muted-foreground">
                We couldn't verify your email. The link may have expired or is invalid.
              </p>
            </div>
            <div className="space-y-2">
              <Button
                onClick={() => navigate("/signup")}
                className="w-full bg-gradient-hero hover:opacity-90"
              >
                Sign Up Again
              </Button>
              <Button
                onClick={() => navigate("/login")}
                variant="outline"
                className="w-full"
              >
                Go to Login
              </Button>
            </div>
          </>
        )}
      </Card>
    </div>
  );
};

export default ConfirmEmail;
