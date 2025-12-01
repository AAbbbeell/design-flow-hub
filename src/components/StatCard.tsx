interface StatCardProps {
  label: string;
  value: number;
  description: string;
}

export const StatCard = ({ label, value, description }: StatCardProps) => {
  return (
    <div className="bg-gradient-card p-6 rounded-xl border border-border shadow-soft">
      <p className="text-sm text-muted-foreground mb-1">{label}</p>
      <p className="text-3xl font-bold mb-1">{value}</p>
      <p className="text-xs text-muted-foreground">{description}</p>
    </div>
  );
};
