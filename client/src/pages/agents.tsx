import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { RefreshCw, Download, Search, Settings, RotateCcw, Power, Monitor, CheckCircle, XCircle, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { StatsCard } from "@/components/ui/stats-card";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { AgentWithCompany } from "@/lib/types";

export default function Agents() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const { toast } = useToast();

  const { data: agents, isLoading } = useQuery<AgentWithCompany[]>({
    queryKey: ["/api/agents"],
    refetchInterval: 30000,
  });

  const updateAgentMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      await apiRequest("PUT", `/api/agents/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/agents"] });
      toast({
        title: "Agente atualizado",
        description: "O status do agente foi atualizado com sucesso.",
      });
    },
    onError: () => {
      toast({
        title: "Erro",
        description: "Falha ao atualizar o agente. Tente novamente.",
        variant: "destructive",
      });
    },
  });

  const filteredAgents = agents?.filter((agent) => {
    const matchesSearch = agent.company.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         agent.ipAddress.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         agent.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || agent.status === statusFilter;
    return matchesSearch && matchesStatus;
  }) || [];

  const agentStats = {
    online: agents?.filter(a => a.status === 'online').length || 0,
    offline: agents?.filter(a => a.status === 'offline').length || 0,
    collecting: agents?.filter(a => a.status === 'collecting').length || 0,
  };

  const handleForceCollection = (agentId: string) => {
    updateAgentMutation.mutate({
      id: agentId,
      data: { status: "collecting" }
    });
  };

  const handleRestartAgent = (agentId: string, agentName: string) => {
    if (confirm(`Tem certeza que deseja reiniciar o agente "${agentName}"?`)) {
      updateAgentMutation.mutate({
        id: agentId,
        data: { status: "offline" } // Would trigger restart logic
      });
    }
  };

  const formatTimeAgo = (date: string | Date | null) => {
    if (!date) return "Nunca";
    
    const now = new Date();
    const past = new Date(date);
    const diffMs = now.getTime() - past.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return "agora";
    if (diffMins < 60) return `há ${diffMins} min`;
    if (diffMins < 1440) return `há ${Math.floor(diffMins / 60)}h`;
    return `há ${Math.floor(diffMins / 1440)} dias`;
  };

  const getLastCollectionTime = () => {
    if (!agents || agents.length === 0) return "Sem dados";
    
    const mostRecent = agents
      .filter(a => a.lastSeen)
      .sort((a, b) => new Date(b.lastSeen!).getTime() - new Date(a.lastSeen!).getTime())[0];
    
    return mostRecent ? formatTimeAgo(mostRecent.lastSeen) : "Sem dados";
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-32 bg-gray-200 rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="h-64 bg-gray-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-gray-800">Agentes de Coleta</h2>
          <p className="text-gray-600 text-sm mt-1">Monitore e gerencie agentes em todas as empresas cliente</p>
        </div>
        <div className="flex items-center space-x-3 mt-4 lg:mt-0">
          <Button className="bg-emerald-600 hover:bg-emerald-700">
            <RefreshCw className="mr-2" size={16} />
            Atualizar Status
          </Button>
          <Button className="bg-primary-600 hover:bg-primary-700">
            <Download className="mr-2" size={16} />
            Download Agente
          </Button>
        </div>
      </div>

      {/* Agent Status Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatsCard
          title="Agentes Online"
          value={agentStats.online}
          icon={<CheckCircle className="text-xl" />}
          iconColor="bg-emerald-100"
          valueColor="text-emerald-600"
        />
        
        <StatsCard
          title="Agentes Offline"
          value={agentStats.offline}
          icon={<XCircle className="text-xl" />}
          iconColor="bg-red-100"
          valueColor="text-red-600"
        />
        
        <StatsCard
          title="Última Coleta"
          value={getLastCollectionTime()}
          icon={<Clock className="text-xl" />}
          iconColor="bg-amber-100"
        />
      </div>

      {/* Agents Table */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0">
            <CardTitle className="text-lg font-semibold">Agentes Monitorados</CardTitle>
            <div className="flex items-center space-x-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                <Input
                  placeholder="Buscar por empresa ou IP..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-64"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Filtrar por status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os status</SelectItem>
                  <SelectItem value="online">Online</SelectItem>
                  <SelectItem value="offline">Offline</SelectItem>
                  <SelectItem value="collecting">Coletando</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredAgents.length === 0 ? (
            <div className="text-center py-12">
              <Monitor className="mx-auto text-gray-400 mb-4" size={48} />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Nenhum agente encontrado</h3>
              <p className="text-gray-500">
                {agents?.length === 0 
                  ? "Nenhum agente foi registrado ainda."
                  : "Tente ajustar os filtros de busca."
                }
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Agente
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Empresa
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Impressoras
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Última Coleta
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Versão
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Ações
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredAgents.map((agent) => (
                    <tr key={agent.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className={`w-3 h-3 rounded-full mr-3 ${
                            agent.status === 'online' ? 'bg-emerald-400' :
                            agent.status === 'collecting' ? 'bg-blue-400' : 'bg-red-400'
                          }`} />
                          <div>
                            <div className="text-sm font-medium text-gray-900">{agent.name}</div>
                            <div className="text-sm text-gray-500">{agent.ipAddress}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <StatusBadge status={agent.status} />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {agent.company.name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {agent.printerCount}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {agent.status === 'collecting' ? 'em andamento' : formatTimeAgo(agent.lastSeen)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {agent.version}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                        <Button variant="ghost" size="sm" className="text-primary-600 hover:text-primary-700" title="Configurações">
                          <Settings size={16} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-emerald-600 hover:text-emerald-700"
                          title="Forçar Coleta"
                          onClick={() => handleForceCollection(agent.id)}
                          disabled={updateAgentMutation.isPending || agent.status === 'collecting'}
                        >
                          <RotateCcw size={16} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:text-red-700"
                          title="Reiniciar"
                          onClick={() => handleRestartAgent(agent.id, agent.name)}
                          disabled={updateAgentMutation.isPending}
                        >
                          <Power size={16} />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
