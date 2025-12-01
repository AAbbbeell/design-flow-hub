import { Button } from "@/components/ui/button";

interface PageHeaderProps {
  title: string;
  description?: string;
  action?: {
    label: string;
    icon?: React.ReactNode;
    onClick: () => void;
    variant?: "default" | "outline" | "ghost";
  };
}

export const PageHeader = ({ title, description, action }: PageHeaderProps) => {
  return (
    <header className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border">
      <div className="px-8 py-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold mb-1">{title}</h1>
            {description && (
              <p className="text-muted-foreground">{description}</p>
            )}
          </div>
          {action && (
            <Button
              onClick={action.onClick}
              variant={action.variant || "outline"}
              size="default"
              className="gap-2"
            >
              {action.icon}
              {action.label}
            </Button>
          )}
        </div>
      </div>
    </header>
  );
};
