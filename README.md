# RotaCerta

<p align="center">
  <img src="assets/icon.png" width="120" alt="RotaCerta App Icon" />
</p>

<h3 align="center">Tecnologia e segurança durante seus deslocamentos.</h3>

<p align="center">
  Aplicativo mobile desenvolvido para auxiliar no acompanhamento de trajetos, permitindo criar rotas, definir pontos de verificação e compartilhar informações sobre o percurso com outras pessoas.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React_Native-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" />
  <img src="https://img.shields.io/badge/Expo-000020?style=for-the-badge&logo=expo&logoColor=white" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" />
  <img src="https://img.shields.io/badge/Status-Em_desenvolvimento-orange?style=for-the-badge" />
</p>

---

## Sobre o projeto

O **RotaCerta** é um aplicativo mobile desenvolvido com o objetivo de contribuir para a segurança das pessoas durante seus deslocamentos.

A proposta é permitir que o usuário planeje um trajeto, acompanhe seu progresso e estabeleça pontos de verificação ao longo do percurso. Dessa forma, é possível monitorar o andamento da viagem e registrar eventuais imprevistos.

O aplicativo também possui funcionalidades sociais, permitindo adicionar contatos e trocar mensagens dentro da aplicação.

O projeto foi desenvolvido utilizando React Native e Expo, com foco em dispositivos móveis Android.

## Funcionalidades

### Planejamento e acompanhamento de rotas

- Exibição de mapas interativos.
- Identificação da localização atual do usuário.
- Seleção de destinos diretamente pelo mapa.
- Cálculo de trajetos utilizando serviços de roteamento.
- Seleção de modalidades de transporte.
- Definição de duração para o percurso.
- Visualização da rota e dos pontos de verificação.

### Checkpoints

- Geração automática de pontos de verificação ao longo da rota.
- Monitoramento da localização durante uma corrida ativa.
- Identificação automática da chegada aos checkpoints.
- Atualização do progresso conforme os pontos são alcançados.
- Registro do horário de conclusão dos checkpoints.

### Recursos sociais

- Adição de contatos por identificador.
- Listagem de contatos adicionados.
- Conversas individuais.
- Envio e visualização de mensagens.

### Histórico de corridas

- Registro de corridas concluídas.
- Identificação dos locais de origem e destino.
- Exibição da modalidade de transporte.
- Consulta de horários previstos e reais.
- Visualização dos checkpoints concluídos.
- Registro de avisos e ocorrências.

### Configurações

O aplicativo possui uma área de configurações organizada em diferentes categorias:

- Minha conta.
- Localização.
- Notificações.
- Privacidade e segurança.
- Aparência.
- Ajuda e suporte.

---

## Tecnologias utilizadas

O projeto utiliza diferentes tecnologias para construir a interface, gerenciar a navegação, acessar a localização e trabalhar com mapas e rotas.

| Tecnologia | Aplicação no projeto |
|---|---|
| [React Native](https://reactnative.dev/) | Desenvolvimento da interface mobile. |
| [Expo](https://expo.dev/) | Ambiente e ferramentas de desenvolvimento. |
| [TypeScript](https://www.typescriptlang.org/) | Tipagem estática e organização do código. |
| [React Navigation](https://reactnavigation.org/) | Navegação entre telas e menus. |
| [MapTiler](https://www.maptiler.com/) | Fornecimento de mapas e imagens cartográficas. |
| [OpenRouteService](https://openrouteservice.org/) | Cálculo e obtenção de trajetos. |
| [Expo Location](https://docs.expo.dev/versions/v58.0.0/sdk/location/) | Acesso à localização e monitoramento GPS. |
| [AsyncStorage](https://react-native-async-storage.github.io/async-storage/) | Persistência local dos dados das corridas. |
| [Ionicons](https://ionic.io/ionicons) | Ícones utilizados na interface. |

---

## Arquitetura e organização

O projeto está organizado em diretórios que separam as telas, componentes, serviços, contextos e definições de tipos.

```text
RotaCerta/
│
├── assets/
│   ├── icon.png
│   ├── splash-icon.png
│   └── ...
│
├── src/
│   │
│   ├── components/
│   │
│   ├── context/
│   │   └── SocialContext.tsx
│   │
│   ├── data/
│   │   └── contatos.ts
│   │
│   ├── screens/
│   │   ├── PaginaInicial.tsx
│   │   ├── Mapa.tsx
│   │   ├── Social.tsx
│   │   ├── Chat.tsx
│   │   ├── AdicionarContato.tsx
│   │   ├── CorridaAtual.tsx
│   │   ├── Historico.tsx
│   │   └── Configuracoes.tsx
│   │
│   ├── services/
│   │   ├── corridasStorage.ts
│   │   └── locationService.ts
│   │
│   └── types/
│       ├── corrida.ts
│       ├── social.ts
│       └── ...
│
├── App.tsx
├── app.json
├── package.json
├── tsconfig.json
└── index.ts
```

### Responsabilidade dos diretórios

**`components/`**

Armazena componentes reutilizáveis da interface.

**`context/`**

Contém os contextos utilizados para compartilhar estados e funcionalidades entre diferentes telas. O `SocialContext` gerencia os contatos e as mensagens.

**`data/`**

Armazena dados utilizados pela aplicação, como a lista de contatos de teste.

**`screens/`**

Contém as telas principais e secundárias do aplicativo.

**`services/`**

Reúne funcionalidades responsáveis por operações específicas, como armazenamento das corridas e serviços relacionados à localização.

**`types/`**

Define os tipos e estruturas de dados utilizados no projeto, facilitando a organização e a tipagem com TypeScript.

---

## Instalação e configuração

### 1. Pré-requisitos

Antes de executar o projeto, é necessário possuir:

- [Node.js](https://nodejs.org/) instalado.
- npm (instalado junto com o Node.js).
- [Expo Go](https://expo.dev/go) para executar no dispositivo, quando compatível com os módulos utilizados.
- Editor de código de sua preferência (recomendado: Visual Studio Code).

### 2. Clonar o repositório

```bash
git clone https://github.com/lbragaf/RotaCerta.git
```

Entre no diretório:

```bash
cd RotaCerta
```

### 3. Instalar as dependências

```bash
npm install
```

### 4. Configurar as variáveis de ambiente

O aplicativo utiliza chaves de acesso para os serviços de mapas e roteamento.

Crie um arquivo `.env` na raiz do projeto:

```env
EXPO_PUBLIC_MAPTILER_KEY=sua_chave_maptiler
EXPO_PUBLIC_ORS_KEY=sua_chave_openrouteservice
```

Substitua os valores pelos tokens obtidos nos respectivos serviços:

- [MapTiler](https://cloud.maptiler.com/)
- [OpenRouteService](https://openrouteservice.org/dev/#/signup)

**Importante:** não compartilhe chaves privadas em repositórios públicos. As variáveis com prefixo `EXPO_PUBLIC_` são incorporadas ao aplicativo e não devem ser consideradas segredos.

### 5. Executar o aplicativo

Inicie o servidor de desenvolvimento:

```bash
npx expo start
```

Depois, utilize o Expo Go para escanear o QR Code ou execute em um ambiente Android compatível.

Para iniciar diretamente no Android:

```bash
npx expo start --android
```

---

## Funcionamento do sistema de corridas

O funcionamento principal do RotaCerta é baseado no conceito de corridas, que representam os trajetos planejados pelo usuário.

O fluxo básico pode ser dividido nas seguintes etapas:

**1. Obtenção da localização**

O aplicativo solicita permissão de acesso à localização e obtém as coordenadas atuais do dispositivo.

**2. Definição do destino**

O usuário movimenta o mapa para selecionar o local de destino. Após a confirmação, o endereço é identificado por meio de geocodificação reversa.

**3. Configuração da corrida**

São definidos os parâmetros do percurso, incluindo modalidade de transporte, duração e pessoas convidadas.

**4. Cálculo da rota**

As coordenadas de origem e destino são enviadas à API do OpenRouteService, que retorna as informações geográficas necessárias para desenhar o trajeto.

**5. Geração dos checkpoints**

O aplicativo utiliza as coordenadas do percurso para distribuir pontos de verificação ao longo da rota.

**6. Acompanhamento**

Durante uma corrida ativa, o aplicativo monitora a localização do dispositivo e verifica a proximidade dos checkpoints.

Quando o usuário entra no raio de 30 metros de um ponto de verificação, ele é marcado automaticamente como concluído.

**7. Histórico**

Após a conclusão, as informações da corrida ficam disponíveis na área de histórico.

---

## Armazenamento de dados

Atualmente, o projeto utiliza o **AsyncStorage** para persistir informações das corridas diretamente no dispositivo.

O armazenamento utiliza a chave:

```text
@rotacerta:corridas:v1
```

As informações são armazenadas em formato JSON, incluindo:

- Identificador da corrida.
- Origem e destino.
- Coordenadas do percurso.
- Modalidade de transporte.
- Checkpoints e seus estados.
- Pessoas convidadas.
- Horários previstos e realizados.
- Avisos e ocorrências.

O projeto ainda não possui uma infraestrutura de backend ou banco de dados remoto. Os recursos sociais também utilizam dados de teste e gerenciamento local de estado.

---

## Integrações e APIs

### MapTiler

Responsável pelo fornecimento dos mapas utilizados na interface do aplicativo.

Site: [https://www.maptiler.com/](https://www.maptiler.com/)

### OpenRouteService

Responsável pelo cálculo de rotas entre as coordenadas de origem e destino.

O projeto utiliza diferentes perfis de roteamento:

| Modalidade | Perfil utilizado |
|---|---|
| A pé | `foot-walking` |
| Bicicleta | `cycling-regular` |
| Carro | `driving-car` |
| Moto | `driving-car` |
| Ônibus | `driving-car` |

Site: [https://openrouteservice.org/](https://openrouteservice.org/)

### Expo Location

Utilizado para solicitar permissões de localização, obter as coordenadas atuais e acompanhar os deslocamentos do usuário.

Documentação: [https://docs.expo.dev/versions/v58.0.0/sdk/location/](https://docs.expo.dev/versions/v58.0.0/sdk/location/)

---

## Melhorias futuras

Algumas possibilidades de evolução para o projeto incluem:

- Implementação de backend para gerenciamento dos usuários.
- Integração com banco de dados remoto.
- Autenticação e cadastro de contas.
- Comunicação em tempo real entre contatos.
- Compartilhamento remoto do acompanhamento das corridas.
- Sistema de notificações.
- Aprimoramento dos mecanismos de privacidade e segurança.
- Sincronização dos dados entre diferentes dispositivos.
