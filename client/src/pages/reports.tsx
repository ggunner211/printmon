import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, Download, Filter, Calendar, BarChart3, PieChart, TrendingUp } from "lucide-react";

export default function Reports() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-gray-800">Relatórios</h2>
          <p className="text-gray-600 text-sm mt-1">Gere relatórios consolidados de impressão por empresa e período</p>
        </div>
        <div className="flex items-center space-x-3 mt-4 lg:mt-0">
          <Button variant="outline">
            <Filter className="mr-2" size={16} />
            Filtrar Período
          </Button>
          <Button className="bg-primary-600 hover:bg-primary-700">
            <Download className="mr-2" size={16} />
            Exportar Dados
          </Button>
        </div>
      </div>

      {/* Report Types */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card className="hover:shadow-md transition-shadow cursor-pointer">
          <CardHeader>
            <div className="flex items-center">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mr-4">
                <BarChart3 className="text-blue-600" size={24} />
              </div>
              <div>
                <CardTitle className="text-lg">Relatório por Empresa</CardTitle>
                <p className="text-sm text-gray-500">Volume de impressão detalhado por empresa</p>
              </div>
            </div>
          </CardHeader>
        </Card>

        <Card className="hover:shadow-md transition-shadow cursor-pointer">
          <CardHeader>
            <div className="flex items-center">
              <div className="w-12 h-12 bg-emerald-100 rounded-lg flex items-center justify-center mr-4">
                <PieChart className="text-emerald-600" size={24} />
              </div>
              <div>
                <CardTitle className="text-lg">Relatório Consolidado</CardTitle>
                <p className="text-sm text-gray-500">Visão geral de todas as empresas</p>
              </div>
            </div>
          </CardHeader>
        </Card>

        <Card className="hover:shadow-md transition-shadow cursor-pointer">
          <CardHeader>
            <div className="flex items-center">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mr-4">
                <TrendingUp className="text-purple-600" size={24} />
              </div>
              <div>
                <CardTitle className="text-lg">Tendências</CardTitle>
                <p className="text-sm text-gray-500">Análise de tendências e crescimento</p>
              </div>
            </div>
          </CardHeader>
        </Card>
      </div>

      {/* Coming Soon Message */}
      <Card>
        <CardContent className="p-12">
          <div className="text-center">
            <FileText className="mx-auto text-gray-400 mb-6" size={64} />
            <h3 className="text-2xl font-semibold text-gray-800 mb-4">Relatórios em Desenvolvimento</h3>
            <p className="text-gray-600 max-w-2xl mx-auto mb-8">
              O módulo de relatórios está sendo desenvolvido e estará disponível em breve. Você poderá gerar 
              relatórios detalhados de volume de impressão, custos por empresa, análises de tendências e muito mais.
            </p>
            
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 max-w-2xl mx-auto">
              <h4 className="font-semibold text-blue-800 mb-3">Funcionalidades Planejadas:</h4>
              <ul className="text-left text-blue-700 space-y-2">
                <li>• Relatórios de volume de impressão por empresa e período</li>
                <li>• Análise de custos e consumo de suprimentos</li>
                <li>• Gráficos de tendências e comparativos</li>
                <li>• Exportação em PDF, Excel e CSV</li>
                <li>• Relatórios programados e automáticos</li>
                <li>• Dashboard personalizado por cliente</li>
              </ul>
            </div>
            
            <Button className="mt-8 bg-primary-600 hover:bg-primary-700">
              <Calendar className="mr-2" size={16} />
              Aguardar Lançamento
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
