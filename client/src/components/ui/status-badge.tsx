import { cn } from "@/lib/utils";
import type { AgentStatus, PrinterStatus, CompanyStatus } from "@/lib/types";

interface StatusBadgeProps {
  status: AgentStatus | PrinterStatus | CompanyStatus;
  className?: string;
}

const statusConfig = {
  // Agent statuses
  online: {
    className: "bg-emerald-100 text-emerald-800",
    label: "Online",
  },
  offline: {
    className: "bg-red-100 text-red-800",
    label: "Offline",
  },
  collecting: {
    className: "bg-blue-100 text-blue-800",
    label: "Coletando",
  },
  // Printer statuses
  error: {
    className: "bg-red-100 text-red-800",
    label: "Erro",
  },
  unknown: {
    className: "bg-gray-100 text-gray-800",
    label: "Desconhecido",
  },
  // Company statuses
  active: {
    className: "bg-emerald-100 text-emerald-800",
    label: "Ativo",
  },
  inactive: {
    className: "bg-gray-100 text-gray-800",
    label: "Inativo",
  },
};

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = statusConfig[status];
  
  return (
    <span className={cn(
      "inline-flex px-2 py-1 text-xs font-semibold rounded-full",
      config.className,
      className
    )}>
      {config.label}
    </span>
  );
}
