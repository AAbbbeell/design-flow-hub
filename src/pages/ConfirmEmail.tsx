import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";

const ConfirmEmail = () => {
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const confirmEmail = async () => {
      try {
        // Get token from URL
        const token = searchParams.get('token');
        const type = searchParams.get('type');

        // If there's a token in the URL, Supabase will handle it automatically
        if (token && type === 'signup') {
          // Wait a moment for Supabase to process the token
          await new Promise(resolve => setTimeout(resolve, 1000));
        }

        // Check if user is confirmed
        const { data: { user }, error } = await supabase.auth.getUser();
        
        if (error) {
          console.error("Auth error:", error);
          setStatus("error");
          return;
        }

        if (user) {
          setStatus("success");
          toast({
            title: "Email confirmed",
            description: "Your email has been successfully verified.",
          });
          
          // Auto-redirect to dashboard after 2 seconds
          setTimeout(() => {
            navigate("/");
          }, 2000);
        } else {
          setStatus("error");
        }
      } catch (error) {
        console.error("Error confirming email:", error);
        setStatus("error");
      }
    };

    confirmEmail();
  }, [searchParams, toast, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-secondary/20 to-background p-4">
      <Card className="w-full max-w-md p-6 sm:p-8 space-y-6 text-center">
        {status === "loading" && (
          <>
            <div className="flex justify-center">
              <Loader2 className="h-16 w-16 text-primary animate-spin" />
            </div>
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
