import { useQuery } from "@tanstack/react-query";
import { Building, Monitor, Printer, AlertTriangle, Calendar, TrendingUp } from "lucide-react";
import { StatsCard } from "@/components/ui/stats-card";
import { StatusBadge } from "@/components/ui/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useStats } from "@/hooks/use-stats";
import type { AgentWithCompany, ActivityLogWithDetails } from "@/lib/types";

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useStats();
  
  const { data: agents, isLoading: agentsLoading } = useQuery<AgentWithCompany[]>({
    queryKey: ["/api/agents"],
    refetchInterval: 30000,
  });

  const { data: activity, isLoading: activityLoading } = useQuery<ActivityLogWithDetails[]>({
    queryKey: ["/api/activity"],
    refetchInterval: 30000,
  });

  if (statsLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 bg-gray-200 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  const formatTimeAgo = (date: string | Date) => {
    const now = new Date();
    const past = new Date(date);
    const diffMs = now.getTime() - past.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return "agora";
    if (diffMins < 60) return `há ${diffMins} min`;
    if (diffMins < 1440) return `há ${Math.floor(diffMins / 60)}h`;
    return `há ${Math.floor(diffMins / 1440)} dias`;
  };

  return (
    <div className="space-y-8">
      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard
          title="Total de Empresas"
          value={stats?.totalCompanies || 0}
          icon={<Building className="text-xl" />}
          iconColor="bg-blue-100"
        />
        
        <StatsCard
          title="Agentes Ativos"
          value={stats?.activeAgents || 0}
          subtitle="+12 nas últimas 24h"
          icon={<Monitor className="text-xl" />}
          iconColor="bg-emerald-100"
          valueColor="text-emerald-600"
        />
        
        <StatsCard
          title="Impressoras Monitoradas"
          value={stats?.totalPrinters || 0}
          icon={<Printer className="text-xl" />}
          iconColor="bg-purple-100"
        />
        
        <StatsCard
          title="Alertas Offline"
          value={stats?.offlineAlerts || 0}
          subtitle="Requer atenção"
          icon={<AlertTriangle className="text-xl" />}
          iconColor="bg-red-100"
          valueColor="text-red-600"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Print Volume Chart */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg font-semibold">Volume de Impressão (Últimos 7 dias)</CardTitle>
            <div className="text-sm text-gray-500 flex items-center">
              <Calendar className="mr-1" size={16} />
              Última atualização: há 2 min
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-64 bg-gradient-to-br from-blue-50 to-indigo-100 rounded-lg flex items-center justify-center">
              <div className="text-center text-gray-500">
                <TrendingUp className="mx-auto text-4xl mb-4 text-blue-400" size={48} />
                <p className="font-medium">Gráfico de Volume de Impressão</p>
                <p className="text-sm">Implementação de chart em desenvolvimento</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Agent Status */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg font-semibold">Status dos Agentes</CardTitle>
            <Button variant="ghost" size="sm" className="text-primary-600 hover:text-primary-700">
              Ver todos
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {agentsLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="h-16 bg-gray-100 rounded-lg animate-pulse" />
                  ))}
                </div>
              ) : (
                agents?.slice(0, 3).map((agent) => (
                  <div key={agent.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center">
                      <div className={`w-3 h-3 rounded-full mr-3 ${
                        agent.status === 'online' ? 'bg-emerald-400' :
                        agent.status === 'collecting' ? 'bg-blue-400' : 'bg-red-400'
                      }`} />
                      <div>
                        <p className="font-medium text-gray-800">{agent.company.name}</p>
                        <p className="text-sm text-gray-500">{agent.ipAddress}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <StatusBadge status={agent.status} />
                      <p className="text-xs text-gray-500 mt-1">{agent.printerCount} impressoras</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold">Atividade Recente</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {activityLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-16 bg-gray-100 rounded animate-pulse" />
                ))}
              </div>
            ) : activity && activity.length > 0 ? (
              activity.slice(0, 5).map((log) => (
                <div key={log.id} className="flex items-start space-x-4">
                  <div className={`w-2 h-2 rounded-full mt-2 ${
                    log.type.includes('online') || log.type.includes('created') ? 'bg-emerald-400' :
                    log.type.includes('offline') ? 'bg-red-400' : 'bg-blue-400'
                  }`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-800">{log.message}</p>
                    {log.company && (
                      <p className="text-xs text-gray-500 mt-1">
                        {log.company.name}
                        {log.agent && ` - ${log.agent.ipAddress}`}
                      </p>
                    )}
                    <p className="text-xs text-gray-400 mt-1">
                      {formatTimeAgo(log.createdAt)}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-gray-500">
                <p>Nenhuma atividade recente encontrada.</p>
              </div>
            )}
          </div>

          {activity && activity.length > 0 && (
            <div className="mt-6 text-center">
              <Button variant="ghost" className="text-primary-600 hover:text-primary-700">
                Ver todas as atividades
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
