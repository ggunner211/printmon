import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { 
  Settings as SettingsIcon, 
  Download, 
  Save, 
  Shield, 
  Bell, 
  Database, 
  Network, 
  Key, 
  Mail,
  Globe,
  Server,
  AlertCircle,
  CheckCircle,
  Monitor,
  Printer,
  Users
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface SystemSettings {
  agentDownloadEnabled: boolean;
  autoDiscoveryEnabled: boolean;
  collectionInterval: number;
  maxOfflineTime: number;
  enableNotifications: boolean;
  smtpServer: string;
  smtpPort: number;
  smtpUser: string;
  smtpPassword: string;
  systemAdminEmail: string;
  companyRegistrationEnabled: boolean;
  maxCompaniesPerTenant: number;
}

export default function Settings() {
  const [activeTab, setActiveTab] = useState("general");
  const [settings, setSettings] = useState<SystemSettings>({
    agentDownloadEnabled: true,
    autoDiscoveryEnabled: true,
    collectionInterval: 300, // 5 minutes
    maxOfflineTime: 600, // 10 minutes
    enableNotifications: true,
    smtpServer: "",
    smtpPort: 587,
    smtpUser: "",
    smtpPassword: "",
    systemAdminEmail: "",
    companyRegistrationEnabled: true,
    maxCompaniesPerTenant: 50,
  });
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  const saveSettingsMutation = useMutation({
    mutationFn: async (newSettings: SystemSettings) => {
      setIsSaving(true);
      // Simulate API call since we don't have a settings endpoint yet
      await new Promise(resolve => setTimeout(resolve, 1000));
      return newSettings;
    },
    onSuccess: () => {
      toast({
        title: "Configurações salvas",
        description: "As configurações do sistema foram atualizadas com sucesso.",
      });
      setIsSaving(false);
    },
    onError: () => {
      toast({
        title: "Erro",
        description: "Falha ao salvar as configurações. Tente novamente.",
        variant: "destructive",
      });
      setIsSaving(false);
    },
  });

  const handleSave = () => {
    saveSettingsMutation.mutate(settings);
  };

  const handleDownloadAgent = () => {
    // Simulate agent download
    toast({
      title: "Download iniciado",
      description: "O agente SCI está sendo baixado...",
    });
  };

  const handleTestConnection = () => {
    toast({
      title: "Teste de conexão",
      description: "Testando configurações SMTP...",
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-gray-800">Configurações do Sistema</h2>
          <p className="text-gray-600 text-sm mt-1">Configure parâmetros globais e opções avançadas da plataforma SCI</p>
        </div>
        <div className="flex items-center space-x-3 mt-4 lg:mt-0">
          <Button variant="outline" onClick={handleDownloadAgent}>
            <Download className="mr-2" size={16} />
            Download Agente
          </Button>
          <Button 
            onClick={handleSave} 
            disabled={isSaving}
            className="bg-primary-600 hover:bg-primary-700"
          >
            <Save className="mr-2" size={16} />
            {isSaving ? "Salvando..." : "Salvar Configurações"}
          </Button>
        </div>
      </div>

      {/* Settings Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="general">Geral</TabsTrigger>
          <TabsTrigger value="agents">Agentes</TabsTrigger>
          <TabsTrigger value="notifications">Notificações</TabsTrigger>
          <TabsTrigger value="security">Segurança</TabsTrigger>
          <TabsTrigger value="advanced">Avançado</TabsTrigger>
        </TabsList>

        {/* General Settings */}
        <TabsContent value="general" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <SettingsIcon className="mr-2" size={20} />
                  Configurações Gerais
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="systemAdminEmail">Email do Administrador</Label>
                  <Input
                    id="systemAdminEmail"
                    type="email"
                    value={settings.systemAdminEmail}
                    onChange={(e) => setSettings(prev => ({ ...prev, systemAdminEmail: e.target.value }))}
                    placeholder="admin@empresa.com"
                  />
                  <p className="text-sm text-gray-500">Email principal para notificações do sistema</p>
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Registro de Empresas</Label>
                    <p className="text-sm text-gray-500">Permitir registro automático de novas empresas</p>
                  </div>
                  <Switch
                    checked={settings.companyRegistrationEnabled}
                    onCheckedChange={(checked) => 
                      setSettings(prev => ({ ...prev, companyRegistrationEnabled: checked }))
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="maxCompanies">Máximo de Empresas por Tenant</Label>
                  <Input
                    id="maxCompanies"
                    type="number"
                    value={settings.maxCompaniesPerTenant}
                    onChange={(e) => setSettings(prev => ({ ...prev, maxCompaniesPerTenant: parseInt(e.target.value) }))}
                    min="1"
                    max="1000"
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Database className="mr-2" size={20} />
                  Status do Sistema
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Banco de Dados</span>
                  <Badge variant="default" className="bg-emerald-100 text-emerald-800">
                    <CheckCircle className="mr-1" size={12} />
                    Conectado
                  </Badge>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Servidor Web</span>
                  <Badge variant="default" className="bg-emerald-100 text-emerald-800">
                    <CheckCircle className="mr-1" size={12} />
                    Ativo
                  </Badge>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Agentes Conectados</span>
                  <Badge variant="outline">
                    <Monitor className="mr-1" size={12} />
                    142 ativos
                  </Badge>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Impressoras Monitoradas</span>
                  <Badge variant="outline">
                    <Printer className="mr-1" size={12} />
                    1,847 total
                  </Badge>
                </div>

                <Separator />

                <div className="text-xs text-gray-500 space-y-1">
                  <p>Versão do Sistema: v2.1.0</p>
                  <p>Última atualização: há 3 dias</p>
                  <p>Uptime: 15d 7h 23m</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Agents Settings */}
        <TabsContent value="agents" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Monitor className="mr-2" size={20} />
                  Configurações dos Agentes
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Download de Agente Habilitado</Label>
                    <p className="text-sm text-gray-500">Permitir download do instalador do agente</p>
                  </div>
                  <Switch
                    checked={settings.agentDownloadEnabled}
                    onCheckedChange={(checked) => 
                      setSettings(prev => ({ ...prev, agentDownloadEnabled: checked }))
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Descoberta Automática</Label>
                    <p className="text-sm text-gray-500">Descobrir impressoras automaticamente</p>
                  </div>
                  <Switch
                    checked={settings.autoDiscoveryEnabled}
                    onCheckedChange={(checked) => 
                      setSettings(prev => ({ ...prev, autoDiscoveryEnabled: checked }))
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="collectionInterval">Intervalo de Coleta (segundos)</Label>
                  <Input
                    id="collectionInterval"
                    type="number"
                    value={settings.collectionInterval}
                    onChange={(e) => setSettings(prev => ({ ...prev, collectionInterval: parseInt(e.target.value) }))}
                    min="60"
                    max="3600"
                  />
                  <p className="text-sm text-gray-500">Frequência de coleta de dados das impressoras</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="maxOfflineTime">Tempo Máximo Offline (segundos)</Label>
                  <Input
                    id="maxOfflineTime"
                    type="number"
                    value={settings.maxOfflineTime}
                    onChange={(e) => setSettings(prev => ({ ...prev, maxOfflineTime: parseInt(e.target.value) }))}
                    min="300"
                    max="7200"
                  />
                  <p className="text-sm text-gray-500">Tempo antes de considerar um agente offline</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Network className="mr-2" size={20} />
                  Conectividade e Proxy
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-start">
                    <Globe className="text-blue-600 mt-0.5 mr-3" size={20} />
                    <div>
                      <h4 className="font-semibold text-blue-800 mb-2">Configuração de Rede</h4>
                      <p className="text-sm text-blue-700 mb-3">
                        O SCI utiliza apenas conexões HTTPS de saída (porta 443) para compatibilidade 
                        com ambientes corporativos restritivos.
                      </p>
                      <ul className="text-sm text-blue-700 space-y-1">
                        <li>• Suporte automático a proxy corporativo</li>
                        <li>• Modo polling para clientes com firewall restrito</li>
                        <li>• Buffer local para conexões instáveis</li>
                        <li>• Exportação offline disponível</li>
                      </ul>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <Label className="text-sm font-medium">Modos de Comunicação Suportados</Label>
                  <div className="space-y-2">
                    <div className="flex items-center text-sm">
                      <div className="w-2 h-2 bg-emerald-400 rounded-full mr-3"></div>
                      <span>Conexão Direta (HTTPS/443)</span>
                    </div>
                    <div className="flex items-center text-sm">
                      <div className="w-2 h-2 bg-blue-400 rounded-full mr-3"></div>
                      <span>Proxy Corporativo</span>
                    </div>
                    <div className="flex items-center text-sm">
                      <div className="w-2 h-2 bg-amber-400 rounded-full mr-3"></div>
                      <span>Polling/Webhooks</span>
                    </div>
                    <div className="flex items-center text-sm">
                      <div className="w-2 h-2 bg-purple-400 rounded-full mr-3"></div>
                      <span>Exportação Local</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Notifications Settings */}
        <TabsContent value="notifications" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Bell className="mr-2" size={20} />
                  Configurações de Notificação
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Notificações Habilitadas</Label>
                    <p className="text-sm text-gray-500">Enviar notificações por email</p>
                  </div>
                  <Switch
                    checked={settings.enableNotifications}
                    onCheckedChange={(checked) => 
                      setSettings(prev => ({ ...prev, enableNotifications: checked }))
                    }
                  />
                </div>

                <Separator />

                <div className="space-y-4">
                  <Label className="text-sm font-medium">Tipos de Notificação</Label>
                  
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Agente Offline</span>
                      <Switch defaultChecked />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Nova Impressora Detectada</span>
                      <Switch defaultChecked />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Erro de Conexão</span>
                      <Switch defaultChecked />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Relatórios Semanais</span>
                      <Switch />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Alertas de Toner</span>
                      <Switch />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Mail className="mr-2" size={20} />
                  Configurações SMTP
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="smtpServer">Servidor SMTP</Label>
                  <Input
                    id="smtpServer"
                    value={settings.smtpServer}
                    onChange={(e) => setSettings(prev => ({ ...prev, smtpServer: e.target.value }))}
                    placeholder="smtp.gmail.com"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="smtpPort">Porta</Label>
                  <Input
                    id="smtpPort"
                    type="number"
                    value={settings.smtpPort}
                    onChange={(e) => setSettings(prev => ({ ...prev, smtpPort: parseInt(e.target.value) }))}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="smtpUser">Usuário</Label>
                  <Input
                    id="smtpUser"
                    value={settings.smtpUser}
                    onChange={(e) => setSettings(prev => ({ ...prev, smtpUser: e.target.value }))}
                    placeholder="usuario@dominio.com"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="smtpPassword">Senha</Label>
                  <Input
                    id="smtpPassword"
                    type="password"
                    value={settings.smtpPassword}
                    onChange={(e) => setSettings(prev => ({ ...prev, smtpPassword: e.target.value }))}
                    placeholder="••••••••"
                  />
                </div>

                <Button variant="outline" onClick={handleTestConnection} className="w-full">
                  <Network className="mr-2" size={16} />
                  Testar Conexão
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Security Settings */}
        <TabsContent value="security" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Shield className="mr-2" size={20} />
                  Configurações de Segurança
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
                  <div className="flex items-start">
                    <CheckCircle className="text-emerald-600 mt-0.5 mr-3" size={20} />
                    <div>
                      <h4 className="font-semibold text-emerald-800 mb-2">Segurança Integrada</h4>
                      <ul className="text-sm text-emerald-700 space-y-1">
                        <li>• Comunicação criptografada (HTTPS/TLS)</li>
                        <li>• Autenticação multi-tenant</li>
                        <li>• Isolamento de dados por empresa</li>
                        <li>• Logs de auditoria centralizados</li>
                      </ul>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Autenticação Obrigatória</span>
                    <Switch defaultChecked disabled />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Logs de Auditoria</span>
                    <Switch defaultChecked disabled />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Isolamento por Tenant</span>
                    <Switch defaultChecked disabled />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Key className="mr-2" size={20} />
                  Chaves e Certificados
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                  <div className="flex items-start">
                    <AlertCircle className="text-amber-600 mt-0.5 mr-3" size={20} />
                    <div>
                      <h4 className="font-semibold text-amber-800 mb-2">Gerenciamento Automático</h4>
                      <p className="text-sm text-amber-700">
                        Os certificados TLS são gerenciados automaticamente pela plataforma. 
                        Não é necessária configuração manual.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Certificado TLS</span>
                    <Badge variant="default" className="bg-emerald-100 text-emerald-800">
                      <CheckCircle className="mr-1" size={12} />
                      Válido
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Renovação Automática</span>
                    <Badge variant="default" className="bg-emerald-100 text-emerald-800">
                      <CheckCircle className="mr-1" size={12} />
                      Ativo
                    </Badge>
                  </div>
                </div>

                <div className="text-xs text-gray-500 pt-2 border-t">
                  <p>Expiração do certificado: 15/03/2025</p>
                  <p>Próxima renovação: 15/02/2025</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Advanced Settings */}
        <TabsContent value="advanced" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Server className="mr-2" size={20} />
                Configurações Avançadas
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex items-start">
                  <AlertCircle className="text-red-600 mt-0.5 mr-3" size={20} />
                  <div>
                    <h4 className="font-semibold text-red-800 mb-2">Atenção</h4>
                    <p className="text-sm text-red-700">
                      As configurações avançadas devem ser alteradas apenas por administradores 
                      experientes. Mudanças incorretas podem afetar o funcionamento do sistema.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="logLevel">Nível de Log</Label>
                    <Select defaultValue="info">
                      <SelectTrigger>
                        <SelectValue placeholder="Selecionar nível" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="debug">Debug</SelectItem>
                        <SelectItem value="info">Info</SelectItem>
                        <SelectItem value="warn">Warning</SelectItem>
                        <SelectItem value="error">Error</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="maxLogSize">Tamanho Máximo do Log (MB)</Label>
                    <Input
                      id="maxLogSize"
                      type="number"
                      defaultValue="100"
                      min="10"
                      max="1000"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="retentionDays">Retenção de Dados (dias)</Label>
                    <Input
                      id="retentionDays"
                      type="number"
                      defaultValue="90"
                      min="30"
                      max="365"
                    />
                    <p className="text-sm text-gray-500">Tempo de retenção dos logs e dados históricos</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="backupFrequency">Frequência de Backup</Label>
                    <Select defaultValue="daily">
                      <SelectTrigger>
                        <SelectValue placeholder="Selecionar frequência" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="hourly">A cada hora</SelectItem>
                        <SelectItem value="daily">Diário</SelectItem>
                        <SelectItem value="weekly">Semanal</SelectItem>
                        <SelectItem value="monthly">Mensal</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Modo de Manutenção</Label>
                      <p className="text-sm text-gray-500">Bloquear novos logins temporariamente</p>
                    </div>
                    <Switch />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Debug Mode</Label>
                      <p className="text-sm text-gray-500">Logs detalhados para diagnóstico</p>
                    </div>
                    <Switch />
                  </div>
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <Label htmlFor="customConfig">Configurações Personalizadas (JSON)</Label>
                <Textarea
                  id="customConfig"
                  placeholder='{"custom_setting": "value"}'
                  className="min-h-[100px] font-mono text-sm"
                />
                <p className="text-sm text-gray-500">
                  Configurações avançadas em formato JSON. Consulte a documentação antes de alterar.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
