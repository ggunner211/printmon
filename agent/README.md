# SCI Agent - Sistema de Contagem de Impressão Agent

O SCI Agent é um agente distribuído para coleta automática de dados de impressoras em redes corporativas. Ele descobre impressoras automaticamente (rede SNMP e USB) e coleta contadores de impressão para envio ao painel central SCI.

## Características

- **Descoberta Automática**: Detecta impressoras na rede via SNMP e USB automaticamente
- **Coleta de Contadores**: Coleta páginas totais, coloridas, preto e branco, e níveis de toner
- **Comunicação HTTPS**: Funciona apenas com saídas HTTPS (porta 443) para redes restritivas
- **Multi-fabricante**: Suporte para HP, Canon, Epson, Brother, Ricoh, Xerox, Lexmark
- **Modo Proxy**: Suporte para redes corporativas com proxy
- **Instalação como Serviço**: Instalação automática como serviço do sistema
- **Monitoramento em Tempo Real**: Status e heartbeat para o painel central

## Requisitos

- Node.js 18+ 
- Acesso de rede HTTPS (porta 443)
- Privilégios administrativos para descoberta USB e instalação de serviço
- Acesso SNMP às impressoras de rede (porta 161)

## Instalação

### Método 1: NPM Global
```bash
npm install -g sci-agent
sci-agent setup
sci-agent start
```

### Método 2: Download Executável
1. Baixe o executável para seu sistema operacional
2. Execute `sci-agent setup` para configuração inicial
3. Execute `sci-agent install` para instalar como serviço
4. Execute `sci-agent start` para iniciar

### Método 3: Código Fonte
```bash
git clone <repository>
cd agent
npm install
npm run build
npm start
```

## Configuração

### Configuração Interativa
```bash
sci-agent setup
```

### Configuração Manual
Crie o arquivo `sci-agent.json` no diretório de configuração:

**Windows**: `%LOCALAPPDATA%\SCI-Agent\sci-agent.json`
**Linux**: `/etc/sci-agent/sci-agent.json`

```json
{
  "serverUrl": "https://sci.suaempresa.com",
  "companyId": "sua-empresa-id",
  "agentName": "Agente-Filial-SP",
  "collectionInterval": 300,
  "enableNetworkDiscovery": true,
  "enableUsbDiscovery": true,
  "networkRanges": [
    "192.168.1.0/24",
    "10.0.0.0/8"
  ],
  "httpProxy": "http://proxy.empresa.com:8080",
  "httpsProxy": "https://proxy.empresa.com:8080",
  "logLevel": "info"
}
```

## Comandos

### Comandos Principais
```bash
sci-agent start          # Iniciar agente
sci-agent stop           # Parar agente
sci-agent status         # Ver status
sci-agent config         # Ver configuração atual
```

### Instalação como Serviço
```bash
sci-agent install        # Instalar como serviço do sistema
sci-agent uninstall      # Remover serviço do sistema
```

### Testes e Diagnósticos
```bash
sci-agent test           # Testar conectividade e configuração
sci-agent discovery      # Executar descoberta uma vez
```

## Descoberta de Impressoras

### Impressoras de Rede (SNMP)
- Detecta impressoras via SNMP na porta 161
- Suporte para múltiplas faixas de rede
- Detecção automática de fabricante e modelo
- Fallback para detecção por portas (9100, 631, 515)

### Impressoras USB
- Detecta impressoras conectadas via USB
- Identifica fabricante por Vendor ID
- Monitoramento de conexão/desconexão

## Coleta de Dados

### Contadores Suportados
- **Páginas Totais**: Contador geral de páginas impressas
- **Páginas Coloridas**: Contador específico de impressões coloridas
- **Páginas Preto e Branco**: Contador de impressões monocromáticas
- **Nível de Toner**: Porcentagem de toner/tinta restante

### Protocolos Suportados
- **SNMP v1/v2c**: Protocolo principal para impressoras de rede
- **OIDs Específicos**: Suporte para OIDs específicos de cada fabricante
- **Comunicação USB**: Para impressoras conectadas diretamente

## Comunicação com Servidor

### Modos de Comunicação
1. **Direto**: Comunicação direta HTTPS com o servidor
2. **Proxy**: Através de proxy corporativo HTTP/HTTPS  
3. **Polling**: Para redes muito restritivas (futuro)

### Dados Enviados
- Heartbeat a cada 5 minutos
- Descoberta de impressoras a cada hora
- Coleta de contadores conforme intervalo configurado
- Logs de atividade e erros

## Segurança

### Comunicação Segura
- Apenas comunicação HTTPS de saída
- Autenticação via API key (opcional)
- Validação de certificados SSL

### Privilégios Mínimos
- Não requer portas de entrada abertas
- Acesso somente leitura às impressoras
- Logs detalhados de todas as atividades

## Logs

### Localização dos Logs
- **Windows**: `%LOCALAPPDATA%\SCI-Agent\logs\`
- **Linux**: `/var/log/sci-agent/`

### Tipos de Log
- `sci-agent.log`: Log principal com todas as atividades
- `error.log`: Apenas erros e problemas críticos

### Níveis de Log
- `error`: Apenas erros críticos
- `warn`: Avisos e erros
- `info`: Informações gerais (padrão)
- `debug`: Informações detalhadas para diagnóstico

## Solução de Problemas

### Problemas Comuns

#### Não encontra impressoras
1. Verificar se SNMP está habilitado nas impressoras
2. Verificar se as faixas de rede estão corretas
3. Testar conectividade: `sci-agent test`

#### Erro de conectividade
1. Verificar URL do servidor e conectividade
2. Verificar configuração de proxy se necessário
3. Verificar firewall permite saída HTTPS (443)

#### Problemas de permissão
1. Executar como administrador no Windows
2. Usar `sudo` no Linux para instalação
3. Verificar permissões do diretório de configuração

### Diagnóstico
```bash
# Testar configuração
sci-agent test

# Ver logs em tempo real (Linux)
tail -f /var/log/sci-agent/sci-agent.log

# Ver status detalhado
sci-agent status

# Executar descoberta manualmente
sci-agent discovery
```

## Desenvolvimento

### Compilação
```bash
cd agent
npm install
npm run build
```

### Execução em Desenvolvimento
```bash
npm run dev
```

### Estrutura do Projeto
```
agent/
├── src/
│   ├── agent.ts           # Classe principal do agente
│   ├── config.ts          # Gerenciamento de configuração
│   ├── logger.ts          # Sistema de logs
│   ├── discovery/         # Módulos de descoberta
│   ├── collector/         # Coleta de dados
│   ├── api/              # Comunicação com servidor
│   └── index.ts          # CLI e ponto de entrada
├── dist/                 # Código compilado
└── package.json
```

## Suporte

Para suporte técnico ou relatórios de bugs:
- Consulte os logs em `/var/log/sci-agent/`
- Execute `sci-agent test` para diagnóstico
- Verifique configuração com `sci-agent config`