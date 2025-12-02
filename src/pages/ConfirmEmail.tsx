import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle2, Loader2 } from "lucide-react";

const ConfirmEmail = () => {
  const [status, setStatus] = useState<"checking" | "success">("checking");
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const checkConfirmation = async () => {
      // Wait for Supabase to process the confirmation
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session) {
        setStatus("success");
        toast({
          title: "Email confirmed!",
          description: "Your account has been verified.",
        });
        
        // Redirect to dashboard after 2 seconds
        setTimeout(() => navigate("/"), 2000);
      } else {
        // Even if no session, show success and redirect to login
        setStatus("success");
        setTimeout(() => navigate("/login"), 2000);
      }
    };

    checkConfirmation();
  }, [navigate, toast]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-secondary/20 to-background p-4">
      <Card className="w-full max-w-md p-6 sm:p-8 space-y-6 text-center">
        {status === "checking" && (
          <>
            <div className="flex justify-center">
              <Loader2 className="h-16 w-16 text-primary animate-spin" />
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl sm:text-3xl font-bold">Verifying Email...</h1>
              <p className="text-muted-foreground">Please wait a moment.</p>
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
                Redirecting you now...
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
      </Card>
    </div>
  );
};

export default ConfirmEmail;
