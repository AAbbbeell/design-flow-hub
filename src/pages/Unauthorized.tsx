import { useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { Loader2, AlertCircle } from "lucide-react";

const Unauthorized = () => {
  const navigate = useNavigate();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/login");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-secondary/20 to-background p-4">
      <Card className="w-full max-w-md p-6 sm:p-8 space-y-6 text-center">
        <div className="flex justify-center">
          <AlertCircle className="h-16 w-16 text-yellow-500" />
        </div>
        
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-bold">Access Restricted</h1>
          <p className="text-muted-foreground">
            You don't have permission to access the admin dashboard. Please contact an administrator if you believe this is an error.
          </p>
        </div>

        <div className="space-y-3">
          <Button
            onClick={handleLogout}
            className="w-full bg-gradient-hero hover:opacity-90"
          >
            Sign Out
          </Button>
          <p className="text-xs text-muted-foreground">
            Logged in as a non-admin user
          </p>
        </div>
      </Card>
    </div>
  );
};

export default Unauthorized;
