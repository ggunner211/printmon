import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface StatsCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  iconColor?: string;
  valueColor?: string;
  className?: string;
}

export function StatsCard({
  title,
  value,
  subtitle,
  icon,
  iconColor = "text-blue-600",
  valueColor = "text-gray-800",
  className,
}: StatsCardProps) {
  return (
    <Card className={cn("shadow-sm border border-gray-200", className)}>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600">{title}</p>
            <p className={cn("text-3xl font-bold", valueColor)}>{value}</p>
            {subtitle && (
              <p className="text-xs text-gray-500 mt-2">{subtitle}</p>
            )}
          </div>
          <div className={cn("w-12 h-12 rounded-lg flex items-center justify-center", iconColor)}>
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
