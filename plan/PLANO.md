# Plano de produto e arquitetura

## 1 · O que o usuário deve conseguir descobrir

- Quando o sinal mudou e por quanto tempo ficou diferente?
- A mudança foi um pico curto ou uma transição persistente reconhecida pelo monitor?
- O perfil anterior reapareceu? Como o sinal se comportou perto de uma observação manual da porta?
- Quais horários tiveram mais variação e quais ficaram sem cobertura?

A primeira versão atende ao escritório com um celular, um roteador e o PC já disponíveis. Nenhuma compra, alteração do firmware, permissão adicional no Android ou modificação nos projetos vizinhos faz parte do plano inicial.

## 2 · Fluxo proposto

```mermaid
flowchart LR
    R[Roteador] -->|Wi-Fi| A[Android · Sensor Wi-Fi]
    A -->|CSV via USB| M[Wi-Fi Assinatura · 8766]
    M -->|GET /estado| G[Adaptador local do Ghost]
    M -->|CSV sob demanda| G
    G -->|Mesma origem| V[Cena WebGL e gráficos]
    S[Cenário sintético identificado] --> V
    C[CSV local escolhido pelo usuário] --> V
```

**Proposta técnica para a primeira versão.** TypeScript, Three.js e WebGL 2 no navegador, com Vite para desenvolvimento. Um pequeno servidor Python local serve os arquivos compilados e consulta o monitor com a biblioteca padrão. A porta sugerida é 8767 em 127.0.0.1, configurável em caso de conflito. O painel atual permanece na 8766. Não criar um segundo leitor ADB nem outra cópia contínua do banco.

Usar o mesmo modelo de dados para o histórico e a cena. Separar o relógio das medições do relógio de desenho. O primeiro avança com leituras válidas ou reprodução. O segundo permite mover a câmera sem inventar sinal entre amostras. Manter o código de conversão de RSSI em geometria isolado e testável.

## 3 · Entregas

| Fase | Entrega demonstrável | Critério de conclusão |
|---|---|---|
| F0 · Fonte | Leitor de teste, amostra sintética e adaptador local | Validar o contrato do monitor, deduplicar lotes e identificar ausência de dados sem alterar a origem |
| F1 · Cena | Visão isométrica, relevo temporal, gráfico em dBm e câmera livre | Pausar e selecionar um instante mostra o mesmo valor na cena e no gráfico |
| F2 · Ao vivo | USB por meio do monitor, perfis, transições e observações manuais | Receber leituras novas, distinguir instabilidade de mudança confirmada e recuperar conexão sem repetir eventos |
| F3 · Reprodução | Linha do tempo, velocidade, comparação de trechos e mapa de calor temporal de 24 h | Reproduzir um CSV atravessando a meia-noite, preservando lacunas e horários |
| F4 · Investigação | Destacar trechos incomuns por comparação com o histórico | Demonstrar o motivo de cada destaque, avaliar falsos alertas em dias separados e permitir desligar a função |
| F5 · Pesquisa opcional | Avaliar múltiplos enlaces ou CSI para estudos espaciais | Planejar hardware, sincronização, posições conhecidas e validação independente antes de exibir qualquer estimativa espacial |

**Primeiro marco utilizável** · F0 a F2. O usuário deve abrir um endereço local e alternar entre demonstração e dados reais sem editar arquivos. A seleção da fonte deve ser explícita. Uma queda do monitor nunca deve iniciar a simulação por conta própria.

## 4 · Histórico e investigação

Para até 24 h, ler CSV em blocos, manter índices por tempo e resumir em escalas diferentes. Desenhar o intervalo visível com faixas de mínimo e máximo para preservar picos. No mapa de calor, cada célula representa um minuto e mostra a amplitude entre os percentis 10 e 90 das medianas por segundo, em dB. Exibir cobertura junto à amplitude. Marcar em cinza minutos com menos de 54 segundos representados. Nunca preencher uma lacuna com zero.

Na F4, começar pela comparação robusta da amplitude e da mediana com trechos do mesmo contexto de rede e posição. Estimar parâmetros em dias anteriores e reservar outro dia para avaliação. Só testar um modelo de aprendizado se houver volume suficiente e uma referência simples para comparar. As anotações da porta são evidência do observador e ficam separadas dos sinais usados pelo algoritmo.

## 5 · Qualidade, privacidade e decisões

- Meta inicial no PC do laboratório em 1920 × 1080: pelo menos 30 quadros/s em 95% dos intervalos de um segundo durante dez minutos. Medir também o tempo p95 entre a chegada do lote e a atualização do gráfico, com meta de 250 ms. Esses números são alvos futuros.
- Reduzir partículas, resolução interna e brilho se a GPU ficar saturada. Oferecer gráfico 2D se WebGL 2 estiver indisponível. Medir recursos após uma hora e confirmar que os históricos visíveis têm tamanho limitado.
- Usar dependências empacotadas localmente. Não enviar medições à nuvem. Não registrar nomes de rede, seriais ou rotinas em logs. Guardar capturas privadas apenas em .data, ignorada pelo Git.
- Enquadramento inicial esquemático. Dimensões do escritório e posições reais só entram se forem medidas pelo usuário. A escolha do equipamento para a F5 fica em aberto até a primeira versão demonstrar utilidade.
