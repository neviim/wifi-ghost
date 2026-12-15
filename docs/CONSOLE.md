# Wi-Fi Ghost · Console de sinal

[Monitor local](http://127.0.0.1:8767/) · 15 de dezembro de 2026

![Monitor em simulação](console/holograma-demo.png)

## A leitura começa no holograma

O cérebro fica suspenso sobre três discos metálicos com marcas radiais de luz. As duas extremidades do enlace delimitam a cena. O disco central projeta luz sobre a malha e um campo de partículas envolve os hemisférios. As mesmas cores ligam o cérebro, o número em dBm, o desvio e o histórico.

Arraste para girar. Para examinar uma oscilação, clique no histórico e avance com as setas. Use **Ao vivo** para voltar ao sinal USB. O botão de ampliar, ao lado de restaurar a câmera, abre o modo apresentação com a situação da conexão, a intensidade e o desvio. A tecla Esc retorna ao monitor.

As visualizações Radar e Relevo estão disponíveis no monitor.

## Radar de 60 segundos

[Abrir diretamente o Radar](http://127.0.0.1:8767/#radar)



Os números no aro indicam os segundos do relógio. A posição de cada medição corresponde ao instante da coleta. O ponteiro percorre uma volta por minuto em sentido horário. O ponto pulsante acompanha a última leitura recebida. O horário no centro corresponde a essa leitura. Entre as consultas ao monitor, o ponteiro avança por até quatro segundos. O intervalo sem medições novas mantém o histórico anterior. A pausa congela a visualização e a desconexão interrompe a varredura.

O tracejado laranja é a referência. A curva sai do centro quando o sinal aumenta e se aproxima dele quando o sinal diminui. A escala radial amplia pequenas mudanças. Os pontos luminosos menores destacam desvios de pelo menos 3 dB, agrupando picos próximos. O centro passa a mostrar o RSSI em dBm quando falta referência. O ângulo indica tempo, sem inferir a localização de pessoas.

| Cor do arco externo | Leitura |
|---|---|
| Ciano | Intensidade atual |
| Laranja | Base do monitor ou mediana estimada |
| Lilás | Sinal mínimo no minuto |
| Verde | Sinal máximo no minuto |

Os arcos externos usam a mesma escala visual, de −90 a −30 dBm. Os valores numéricos preservam as medições fora dessa escala. Para consultar a leitura mais próxima de um segundo, passe o cursor sobre o mostrador ou toque no traço. A legenda mostra o horário e o RSSI. Com o radar em foco, as setas esquerda e direita percorrem os segundos. Esc encerra a consulta.

As referências locais `19db511eb3e22971f0fee4fd87647096.jpg` e `5c26040becec234515133fd7958010b8.jpg` inspiraram as marcações de relógio, os arcos com ponteiros, a profundidade dos anéis e as linhas de ligação. A renderização em Canvas 2D permite usar o radar mesmo quando o navegador não dispõe de WebGL.

## Variação do sinal

[Abrir o relógio](http://127.0.0.1:8767/#variacao)



Clique em **Variação do sinal** na coluna esquerda. O centro do relógio mostra a fração de comparações em que o RSSI mudou. Por exemplo, se 11 de 289 pares mudarem, o visor indica **3,8%**. Essa porcentagem descreve o sinal. Por si só, uma oscilação não confirma movimento.

O relógio usa os últimos 60 segundos, mesmo quando o gráfico de RSSI mostra outro intervalo. Cada par de leituras consecutivas entra no segundo da leitura mais recente do par. A comparação exige as duas leituras dentro da janela e menos de 5 s entre elas. Uma marca escura indica um segundo sem comparação válida. Uma janela sem pares mostra um traço, enquanto um sinal constante com pares válidos mostra 0,0%.

| Marca | O que aconteceu naquele segundo |
|---|---|
| Ciano no anel central | Pelo menos um par manteve o mesmo RSSI. |
| Laranja para fora | O sinal subiu. A extensão indica o maior aumento. |
| Lilás para dentro | O sinal caiu. A extensão indica a maior queda. |

As três marcas podem coexistir no mesmo segundo. A escala do comprimento comprime valores maiores. Para consultar os valores em dB, passe o cursor ou toque no aro. As faixas mostram a contagem por segundo da esquerda para a direita, com o segundo mais recente à direita. Cada faixa ajusta sua escala à maior contagem daquela categoria. A seleção destaca o mesmo intervalo no aro e nas três faixas.

**Maior alta** e **Maior queda** selecionam a comparação mais intensa em cada sentido e mostram seu horário. Se houver empate, vale a primeira ocorrência na janela. Ao vivo, a seleção acompanha o pico enquanto o minuto avança. Use a pausa para fixar a janela. A coleta USB continua.

Com o relógio em foco, use as setas para percorrer os segundos e Home ou End para ir ao primeiro ou último intervalo. Enter, espaço ou toque no centro restauram o resumo. Esc fecha a janela. O ponto branco acompanha o tempo entre as consultas ao monitor por até quatro segundos. A pausa, a desconexão e o modo de movimento reduzido interrompem esse avanço intermediário.

## O que cada referência trouxe

Os seis estudos iniciais de imagem foram fornecidos como referências visuais. A aplicação funciona sem esses arquivos.

| Arquivo | Decisão de desenho |
|---|---|
| dd51b8d530f73e014192b2905757dfca.jpg | Composição de produto com objeto central, fundo escuro e luz quente nas ações. A fonte, as preferências, os eventos e a análise abrem em janelas com a mesma estrutura. |
| 06d122c8fb36fe2cbdce710f6e726887.jpg | Discos com chanfros, frestas e brilhos distintos. A janela central ganha um aro escuro com reflexo interno e o gráfico parece encaixado no painel. |
| c27b66e877bd7cd0ac68458d6177560e.jpg | O mostrador de variação usa um aro graduado e miolo rebaixado. Os botões da câmera usam sombra curta e um filete de luz. |
| f4240515269ab375b7d0d96e00057cd6.jpg | Separação de 8 px entre ícones e rótulos, intervalos de 12 e 16 px entre áreas, recuos maiores em telas largas. |
| 100aa0057eaf5aecb050a324de936ce2.jpg | Três ondas formam faixas de luz entre os terminais. A luminosidade diminui no centro para preservar a leitura da malha. |
| 2805d1bfc5e0dcc4e08bc022cd5c559a.jpg | Órbitas, escala radial e orientação espacial entre a base e o cérebro. A geometria serve para apresentar a intensidade do sinal. |

O [TP–7 da Teenage Engineering](https://teenage.engineering/products/tp-7) inspirou a separação visual entre mostradores e controles físicos. A [escala de espaçamento do Carbon](https://carbondesignsystem.com/elements/spacing/overview/) orientou a relação entre os intervalos da grade. O exemplo de [ondas de partículas do Three.js](https://threejs.org/examples/webgl_points_waves.html) foi uma referência para o uso de pontos luminosos.

## Telas e janelas

Nas telas grandes, a coluna esquerda mostra intensidade, variação e leituras recentes. À direita ficam referência, eventos e fonte. A área central conserva as três visualizações. Abaixo de 1001 px, a cena ocupa a largura disponível. Até 600 px, a intensidade e o perfil ficam imediatamente abaixo dela e o histórico vem em seguida.



A janela de análise abre mais larga para comparar dois trechos. O mapa inclui o valor em dB quando a célula tem espaço. A célula cinza indica cobertura insuficiente.



## Limites e implementação

- O RSSI, em dBm, vem do monitor, de um CSV ou da simulação selecionada. As barras junto ao valor resumem visualmente uma escala de −90 a −30 dBm. O número é o valor da amostra.
- A cor representa a diferença entre a leitura e a referência. A linha laranja tracejada acompanha a referência ou a estimativa indicada na legenda. Vermelho e violeta destacam desvios de pelo menos 3 dB.
- A anatomia, o feixe, os caminhos e a banda das ondas são ilustrativos. A animação não identifica uma posição no cômodo nem mede a fase de rádio.
- `src/projector.ts` desenha os discos e a superfície do cérebro em WebGL. `src/scene.ts` controla câmera, partículas e iluminação. `src/waves.ts` desenha as ondas em uma camada independente. Em máquinas lentas, a rotação automática do cérebro pode parar enquanto as leituras continuam a atualizar a cena.
- A malha foi adaptada de [Anatomical Human Brain, Mint](https://mint.gg/free-3d-models/anatomical-human-brain), publicada sob [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). A versão local conserva posições, normais e 19.450 triângulos. As cores e o material originais foram removidos. O arquivo `public/cortex.bin` tem 283.100 bytes e já está pronto para uso. Não há carregamento externo em tempo de execução.

Para reproduzir o arquivo local a partir da versão GLB original, execute na raiz do projeto:

```bash
python3 tools/prepare_cortex.py caminho/anatomical-human-brain.glb
sha256sum public/cortex.bin
```

SHA-256 esperado para a geometria convertida `e2e1eb7d831a5bd59cf813d3453681e328d796a1acc0b29825773a7a1f1dfde1`.

As capturas deste documento mostram uma sessão de teste e podem apresentar horários ou valores diferentes dos exibidos agora.
