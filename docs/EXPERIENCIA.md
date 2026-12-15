# Direção visual e interação

## Interface atual de 15/12/2026

Consulte a [apresentação do console](CONSOLE.md) para as capturas, decisões de desenho, controles, licenciamento da malha e limites da visualização. Abaixo estão o histórico do desenho e as regras de visualização.

## Interface implementada em 14/12/2026

A primeira versão combina um holograma de cérebro acima da plataforma com duas colunas de indicadores. Os dados de intensidade, variação e amplitude ficam à esquerda. Perfil, eventos e fonte ficam à direita. A linha do tempo ocupa a faixa inferior. No celular, o histórico vem logo após a cena. As referências visuais fornecidas orientaram a composição. O desenho do holograma é procedural.

O relevo e o radar são modos alternativos da cena, sempre sincronizados com o cursor. A versão abaixo descreve o estudo original. Para a operação atual, consulte o [guia do projeto](../README.md).

## Ondas no holograma

O painel exibe três ondas em câmera lenta. A central percorre o enlace direto e usa a cor do desvio. As laterais seguem trajetos mais longos, com amplitudes menores e fases diferentes para ilustrar reflexões. Pontos luminosos se deslocam em direção ao celular. Os trajetos usam a mesma projeção da câmera 3D. A camada de ondas é independente para manter a fluidez quando o navegador limita o desenho do cérebro.

A amplitude visual de referência é multiplicada por `10^(desvio_dB / 20)`, limitada ao intervalo de 0,45 a 1,95. A dispersão P90–P10 dos últimos 30 s e picos dos últimos 2,2 s modulam a envoltória e o brilho. Na ausência de referência, a escala de amplitude usa fator 1. Na ausência de amostra válida, as ondas somem.

O seletor de banda muda a densidade de cristas na proporção 5/2,4 e preserva a velocidade de propagação na cena. O valor inicial é 2,4 GHz. A escolha altera apenas a visualização. Os dados do monitor não incluem a banda, a fase ou as reflexões do ambiente.

## Relevo interativo

O Relevo e o Holograma compartilham os controles de arraste, setas, roda, zoom e restauração. Cada modo mantém o próprio ângulo. O giro suave do Relevo para com a primeira interação com a câmera. Para retomar, use Restaurar câmera com a reprodução ou o sinal ao vivo ativos e a preferência Reduzir movimento desativada. É possível mudar o ângulo com o tempo pausado.

O seletor divide o último minuto em 60, 120 ou 300 intervalos de 1 s, 500 ms ou 200 ms. O padrão é 300. Cada intervalo com dados contribui com a leitura de maior desvio absoluto, preservando o sinal e o instante da leitura. Em caso de empate, vale a mais recente. Lacunas permanecem em branco. O rodapé mostra a quantidade efetiva de ondas e um contorno mais brilhante destaca cada segundo com dados.

A altura central representa o desvio em dB, limitado a ±10 dB. As curvas laterais dão forma ao relevo. Cada linha representa uma leitura de intensidade. A banda simulada do Holograma é independente do limite de linhas do Relevo.

## Estudo inicial da cena

No centro, uma maquete escura do escritório vista de cima, em perspectiva oblíqua. Dois objetos identificados representam o roteador e o celular. Um feixe entre eles pulsa conforme a variação medida. Abaixo da maquete, uma superfície de linhas luminosas guarda os últimos 60 segundos. As duas partes dividem o mesmo cursor de tempo.

A maquete é uma referência visual. Exibir **Cena ilustrativa · 1 enlace** junto dela. Inserir eixos e unidades no relevo. Nunca desenhar uma silhueta humana, uma localização ou um trajeto inferido pelo RSSI.

## O que move cada elemento

| Elemento | Informação | Regra proposta |
|---|---|---|
| Faixa de ligação | Desvio absoluto da referência | Aumentar o brilho por igual em toda a faixa, sem indicar em que ponto ocorreu a alteração |
| Relevo temporal | RSSI menos referência, em dB | Profundidade indica idade. Altura com sinal mostra se o nível subiu ou desceu. A largura é decorativa |
| Partículas | Amplitude P90–P10 da última janela completa | Dispersão limitada, semente fixa na reprodução. Não usar contagem como número de pessoas |
| Gráfico inferior | Leituras originais em dBm | Pontos, referência tracejada, lacunas e cursor compartilhado |
| Marcador de evento | Transição confirmada pelo monitor | Losango, hora da confirmação e níveis antes/depois. Não antecipar a confirmação |
| Observação manual | Porta aberta ou fechada | Marcador vertical com legenda “anotação”, independente do detector |

Ao trocar a referência, separar os trechos do relevo. Se só houver uma referência atual, aplicar a comparação a partir da primeira referência observada. Não projetá-la retroativamente sobre a janela inteira. Onde não há referência, exibir apenas RSSI absoluto.

## Linguagem visual

Fundo grafite #08131F, linhas finas em azul profundo, sinal estável em ciano #64DBFF, perturbação em âmbar #FFB56C e retorno em verde #82E6BC. Usar texto e forma além da cor. Manter números de alto contraste e reservar o brilho para a cena. Evitar flashes. No modo de movimento reduzido, congelar partículas e câmera e atualizar só as leituras e curvas.

## Controles

- **Ao vivo** acompanha a leitura mais recente. **Pausar** congela o tempo exibido e preserva a coleta no monitor. **Voltar ao vivo** salta para a última amostra e sinaliza qualquer trecho perdido.
- **Explorar** permite girar, aproximar e voltar à câmera inicial. Teclado e botões visíveis devem oferecer as mesmas funções de tempo que o mouse.
- **Reproduzir** permite selecionar dois instantes, repetir o intervalo e usar 0,5×, 1×, 4× ou 60×. Manter data e hora da gravação visíveis.
- **Comparar** alinha duas curvas pelo começo dos trechos, com a mesma escala e eixos. Informar duração e cobertura antes de comparar.
- **Dados indisponíveis** apaga os efeitos ativos, preserva a hora do último dado e permite repetir a conexão. Exibir sempre a fonte real, CSV ou simulação.
