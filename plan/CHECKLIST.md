# Wi-Fi Ghost · acompanhamento

## 14/12/2026 · Planejamento

- [x] Criar diretório independente ao lado de wifi-sensor e wifi-assinatura.
- [x] Confirmar o acesso somente leitura ao monitor local e documentar os campos disponíveis.
- [x] Definir o conceito visual, o limite de um enlace e a experiência em caso de falha.
- [x] Especificar cenário sintético e critérios para a demonstração real.

## Primeiro marco · visualizar sinal real no navegador

- [x] F0.1 · Criar adaptador local e testar respostas completas, parciais, atrasadas e indisponíveis.
- [x] F0.2 · Implementar o cenário determinístico de 480 s em [VALIDACAO.md](VALIDACAO.md) e testes de tempo.
- [x] F1.1 · Criar cena 3D esquemática, relevo temporal e gráfico sincronizado.
- [x] F1.2 · Implementar pausa, cursor, câmera, modo de movimento reduzido e gráfico alternativo.
- [x] F2.1 · Conectar o monitor, mostrar a origem, observar transições e separar anotações manuais.
- [x] F2.2 · Validar reconexão, dados antigos e ausência de referência.
- [x] F2.3 · Comparar dez amostras, medir desempenho em teste curto e documentar comandos de início e parada.
- [ ] F2.4 · Medir dez minutos de renderização contínua na GPU do PC e uso de memória após uma hora. Validar passagem física controlada.

## Evolução

- [x] F3 · CSV, comparação de períodos, controle de velocidade e mapa de calor de 24 h.
- [x] F4 parcial · Destacar minutos de variação incomum com limiar robusto e indicar o motivo.
- [ ] F4 · Comparar dias independentes com rede e posição controladas. Avaliar falsos alertas antes de inferir atividade.
- [ ] F5 · Estudo opcional de múltiplos enlaces ou CSI, condicionado à decisão de ampliar o hardware.

## 14/12/2026 · Aplicação local v0.1

- [Monitor](http://127.0.0.1:8767/) servido por wifi-ghost.service na sessão do usuário. Captura local em .data/ghost1440.png. O código usa as duas referências de design como inspiração visual, sem depender dos arquivos de imagem em execução.
- Compilação TypeScript e Vite, seis testes de dados e quatro testes do adaptador passaram. O teste em Chromium confirmou dez pares de timestamp e RSSI da API idênticos ao CSV do monitor.
- Verificados no navegador os três modos, pausa, retorno ao vivo, simulação com lacuna, repetição de intervalo, CSV do monitor e arquivo escolhido, comparação de períodos, bloqueio de requisições ao adaptador e recuperação. Testado também o início sem conexão e a alternativa sem WebGL. Larguras de 360, 390, 1366 e 1920 px sem transbordamento horizontal.
- O teste de 12 s em 1920 × 1080 com SwiftShader inicialmente apresentou 68 chamadas de animação no período. Após incluir atualização por leitura em renderização lenta, o navegador registrou 622 chamadas em 12 s e p95 de 20,5 ms para aplicar sete respostas à interface após decodificar o JSON. Essas chamadas não são quadros 3D renderizados. A meta de renderização contínua permanece sem validação.
- Experimento de F4 local, sem treinamento. A regra usa a mediana e o desvio absoluto mediano no próprio período em análise. Não atribuir causa física.

Ao retomar, verificar os serviços nas portas 8766 e 8767 e continuar pelos testes pendentes de F2.4 e F4. Usar [VALIDACAO.md](VALIDACAO.md) para o ensaio controlado.

## 14/12/2026 · Reação visual ao RSSI

- [x] Aplicar a escala de cores por desvio aos pontos, filamentos, halo e anéis do cérebro. Destacar picos curtos no brilho.
- [x] Centralizar o radar no anel laranja de referência. A variação de 1 dB junto à base desloca o traço em cerca de 14% do raio.
- [x] Desenhar o histórico com base tracejada, áreas coloridas acima e abaixo e destaque forte a partir de 3 dB. Preservar lacunas e identificar medianas estimadas.
- [x] Corrigir os valores numéricos do seletor de velocidade e testar o avanço da reprodução.
- [x] Build, dez testes de dados e quatro testes do servidor passaram. O teste visual em Chromium verifica o gráfico em pixels e os estados de 0, +6 e −6 dB. As capturas ficam em .data. Durante uma lacuna real, o painel identificou a mediana estimada enquanto o monitor formava uma nova base.

## 14/12/2026 · Ondas no enlace do holograma

- [x] Substituir as três linhas estáticas por ondas projetadas entre as âncoras da cena. Simular um caminho direto e dois refletidos com atraso e atenuação. Modular amplitude e brilho com os dados do monitor.
- [x] Oferecer 2,4 e 5 GHz em Preferências, com indicação de simulação, persistência local e explicação na ajuda.
- [x] Build, 14 testes de dados e ondas, quatro do adaptador e teste de navegador passaram. Verificados movimento, pausa, troca de banda, lacuna, desconexão e reconexão. Conferidas as âncoras com câmera girada em 1440 e 390 px.
- [x] Em uma janela de 4 s com Chromium e SwiftShader, a camada 2D das ondas recebeu 144 redesenhos e o WebGL recebeu dois. A contagem descreve chamadas de desenho nesse ensaio local. A taxa de apresentação na tela pode variar.

## 14/12/2026 · Relevo interativo

- [x] Compartilhar os controles de câmera com o Holograma. Preservar os ângulos independentes, permitir giro manual na pausa e interromper o giro suave com movimento reduzido.
- [x] Exibir até 60, 120 ou 300 ondas por minuto, com 300 como padrão e persistência local. Usar a leitura de maior desvio absoluto em cada intervalo sem preencher lacunas. Destacar um contorno por segundo.
- [x] Compilação, 16 testes de dados e ondas, quatro do adaptador, fluxo do navegador e testes visuais passaram. Em Chromium, tests/relief.mjs verificou rotação automática, pausa, arraste, teclado, roda, zoom, restauração, toque emulado, ampliação e persistência do limite. Na última execução ao vivo, a mesma janela pausada mostrou 280, 118 e 60 ondas nos três limites. Capturas locais em .data/relief.png, .data/relief-rotated.png e .data/relief-mobile.png.

## 15/12/2026 · Console de sinal

- [x] Reunir os indicadores em dois painéis com acabamento em grafite, manter o histórico e coordenar os controles de câmera, fonte, preferências, eventos e análise.
- [x] Substituir a aproximação procedural do cérebro por uma malha local com superfície, arestas e partículas. Criar três discos chanfrados, feixe de luz, anéis e campo de partículas. Manter as três ondas dependentes do RSSI.
- [x] Exibir conexão, intensidade e desvio na apresentação ampliada. Manter o radar como alternativa sem WebGL.
- [x] Registrar referências, origem CC0 da malha, capturas e decisões na [apresentação](../docs/CONSOLE.md).
- [x] Build, 16 testes de dados e ondas e quatro testes do servidor passaram. O teste visual conferiu a referência tracejada e os desvios de 0 e ±6 dB. O teste de relevo verificou câmera, toque emulado e os limites de 60, 120 e 300 ondas.
- [x] Em Chromium com SwiftShader, tests/design.mjs verificou nove larguras de 320 até 1920 px sem transbordamento horizontal, quatro janelas e o modo apresentação. Conteúdo carregado somente de 127.0.0.1. O ensaio foi em navegador de desktop com larguras emuladas. O celular forneceu os dados via USB.
- [x] npm run e2e passou com dez amostras USB idênticas ao CSV, reprodução, pausa, reconexão e alternativa sem WebGL. O teste de movimento reduzido agora compara quadros no trecho constante e verifica separadamente a resposta ao pico de 100 s. Antes, comparar durante a passagem pelo pico confundia a atualização do RSSI com a propagação.

## 15/12/2026 · Radar de 60 segundos

- [x] Aplicar as referências de relógio e anéis em camadas. Separar a varredura temporal da última leitura USB. Manter a referência tracejada, a escala de desvio e os quatro arcos de intensidade.
- [x] Fornecer [acesso direto](http://127.0.0.1:8767/#radar), consulta com cursor, toque e setas, e demonstração gravada localmente de 15 s, 1280 × 720, 25 quadros por segundo.
- [x] Build, 20 testes de dados e visualização e quatro do adaptador passaram. O fluxo de navegador verificou correspondência com o CSV, reconexão e modo sem WebGL. O teste dedicado tests/radar.mjs verificou atualização ao vivo, pausa, inspeção, toque emulado, apresentação, desconexão, reprodução com lacuna, movimento reduzido e larguras de 320 a 1440 px em Chromium.

## 15/12/2026 · Variação do sinal

- [x] Transformar a distribuição em um [relógio interativo](http://127.0.0.1:8767/#variacao) de 60 marcas. Manter as três proporções e mostrar o percentual de pares com RSSI diferente. Preservar altas e quedas dentro do mesmo segundo e descartar comparações separadas por 5 s ou mais.
- [x] Sincronizar o aro, as três faixas e os botões de pico. Oferecer pausa, retorno ao vivo, inspeção por mouse, toque e teclado, movimento reduzido e reprodução de arquivo. Documentar a [leitura](../docs/CONSOLE.md#variação-do-sinal) e registrar uma demonstração USB local.
- [x] Build, 24 testes de dados e visualização e quatro do servidor passaram. O fluxo de navegador conferiu dez amostras com o CSV e a alternativa sem WebGL. Os testes de design e Radar também passaram.
- [x] Em Chromium, tests/variation.mjs conferiu as contagens com dados do monitor USB, pausa, inspeção, desconexão, retomada, simulação com picos de ±7 dB e movimento reduzido. O ensaio verificou nove larguras de 320 a 1920 px com a camada giratória a 45°. As larguras e o toque foram emulados no computador.
