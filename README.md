# Wi-Fi Ghost — Visualizar o invisível

![Holograma do Wi-Fi Ghost com dados simulados](docs/console/holograma-demo.png)

Painel 3D local de intensidade do sinal Wi-Fi entre um celular Android e o roteador. O [Sensor Wi-Fi](../wifi-sensor/README.md) grava o RSSI, o [Wi-Fi Assinatura](../wifi-assinatura/README.md) acompanha o USB e o Ghost lê os dados do monitor por HTTP. A cena é uma interpretação artística. Um único enlace não localiza pessoas nem reconstrói a propagação espacial das ondas.

**[Abrir o Wi-Fi Ghost](http://127.0.0.1:8767/)** · [Monitor USB de origem](http://127.0.0.1:8766/)

[Apresentação do novo painel, referências e capturas](docs/CONSOLE.md)

## Iniciar no PC

Para recompilar, use Node.js 24, npm e Python 3.10 ou superior. O servidor usa a biblioteca padrão e o script de serviço requer Linux com systemd de usuário e curl.

```bash
cd wifi-ghost
npm ci
npm run build
./ghost.sh iniciar
```

O serviço é temporário. Com a compilação existente, basta executar `./ghost.sh iniciar` após reiniciar o PC. Use `./ghost.sh estado`, `./ghost.sh logs`, `./ghost.sh reiniciar` ou `./ghost.sh parar`. Fechar uma aba não para o serviço. Para executar no terminal com o serviço parado, use `python3 servidor.py --porta 8767`. O servidor escuta apenas no próprio PC.

Para dados ao vivo, mantenha o Android e o monitor em funcionamento. Se necessário, inicie o monitor separadamente com `../wifi-assinatura/monitor.sh iniciar`. O Ghost não muda configurações do celular. Quando a origem ficar indisponível, a interface avisa e tenta reconectar. Para testar sem o monitor, abra **Reprodução → Simulação de 8 minutos**. O cursor começa em 1 min 36 s para mostrar o primeiro pico. Arraste a barra para voltar ao início.

## O que explorar

- **Holograma** · O cérebro combina uma malha 3D local, contornos iluminados e partículas em Three.js. O botão de ampliar abre o modo apresentação com a leitura e o desvio atuais. Use Esc para sair. As cores do cérebro, filamentos e anéis respondem à direção e à intensidade do desvio. O halo destaca picos dos últimos 2,2 s. A dispersão das partículas acompanha a amplitude. Arraste para girar, use +/− e restaure a câmera. Se o navegador estiver lento, a rotação automática para e o cérebro passa a atualizar por leitura. Em Preferências é possível reduzir o movimento desde o início.
- **Ondas entre roteador e celular** · A linha central mostra o caminho direto e segue a cor do cérebro. As linhas azul e âmbar simulam reflexões com atraso e atenuação. O RSSI em relação à referência controla a altura das ondas. As variações recentes modulam a forma e o brilho. Compare **Preferências → Banda simulada → 2,4 GHz ou 5 GHz**. Em 5 GHz, as cristas ficam mais próximas. A banda, a fase e os caminhos são ilustrativos. A animação em câmera lenta continua no modo econômico, para ao pausar ou reduzir o movimento e desaparece nas lacunas de dados.
- [**Radar**](http://127.0.0.1:8767/#radar) · Cada volta mostra 60 segundos. O ponteiro marca a passagem do tempo, enquanto o ponto pulsante identifica a última amostra recebida. Os arcos mostram sinal, base ou mediana, mínimo e máximo. Consulte os valores pelo cursor, toque ou setas. O anel laranja marca a referência. Um aumento expande o raio e uma queda o contrai. A escala não linear amplia variações pequenas e comprime os extremos. O valor central é o desvio em dB e o ângulo indica o tempo. Sem base, a curva mostra RSSI absoluto. Este é o modo inicial quando WebGL 2 está indisponível.
- **Relevo** · Arraste com o mouse ou o dedo, ou use as setas com a cena selecionada. A roda e os botões +/− controlam o zoom. Restaurar a câmera retoma o giro suave durante a reprodução ou ao vivo, se o movimento estiver habilitado. Selecione até **60, 120 ou 300 ondas** nos últimos 60 s. O padrão é 300. O rodapé conta as ondas exibidas. Cada intervalo preserva a maior variação absoluta em relação à referência. A altura no centro indica esse desvio, limitado a ±10 dB. As ondulações laterais são ilustrativas. Sem referência no trecho inteiro, a cena usa a média do trecho e informa isso na tela.
- [**Variação do sinal**](http://127.0.0.1:8767/#variacao) · O relógio mostra o último minuto. No centro, **Mudou** indica a porcentagem de pares de leituras consecutivas com valores diferentes. O aro exibe segundos com leituras iguais em ciano, altas em laranja e quedas em lilás. Clique no cartão para ampliar e selecione **Maior alta** ou **Maior queda** para encontrar o pico nas três faixas.
- **Histórico de RSSI** · Clique para pausar, use as setas para percorrer leituras e volte ao vivo. Os eventos são confirmações recebidas do monitor, separadas das anotações da porta.
- **Reprodução** · Use o CSV local ou o histórico do monitor. Marque o início, mova o cursor e marque o fim para repetir um intervalo. Há velocidades de 0,5× a 60×. O histórico do monitor inclui as observações disponíveis. O CSV bruto não contém os perfis ou eventos confirmados. Limite de um milhão de leituras por importação, processadas no navegador.
- **Análise** · Compare dois períodos de 60 s e consulte a variação minuto a minuto nas últimas 24 h disponíveis. Para analisar mais de cinco minutos, carregue o histórico em Reprodução. O painel destaca até cinco minutos de maior variação acima do limiar robusto. A regra é exploratória e não determina a causa da variação.

## Cores e desvios

A linha laranja tracejada mostra a referência em dBm. A curva e o preenchimento mostram a distância do sinal em relação a ela. Passe o cursor para consultar o desvio em dB.

| Desvio | Cor |
|---|---|
| Zero | Ciano |
| Acima da base | Tons quentes, vermelho a partir de +3 dB |
| Abaixo da base | Tons frios, violeta a partir de −3 dB |

O limiar visual de 3 dB acompanha o do monitor. Uma leitura destacada isoladamente pode ser uma flutuação normal. As transições de 90 s continuam vindo do Wi-Fi Assinatura. A representação não cria eventos.

No histórico anterior à abertura do Ghost e em arquivos CSV sem base, a comparação visual usa a mediana dos primeiros 30 s de cada trecho contínuo com pelo menos 10 s de dados. A legenda sinaliza a estimativa. Uma lacuna de 5 s interrompe o trecho. Quando o monitor perde a referência, o Ghost usa uma mediana móvel de até 30 s após dez segundos contínuos. A base real volta a prevalecer assim que estiver disponível.

## Validação local

```bash
npm test
python3 -m unittest discover -s tests
npm run e2e
node tests/design.mjs
node tests/visual.mjs
node tests/relief.mjs
node tests/radar.mjs
node tests/variation.mjs
node tests/perf.mjs
```

Os sete últimos comandos requerem o Ghost em 8767, o monitor ao vivo e Chromium disponível. Use a variável CHROME para indicar o executável se necessário. O ensaio curto de desempenho mede chamadas do navegador e tempo até atualizar o DOM. Não mede a frequência de renderizações 3D quando o modo por leitura está ativo.

Os dados de uso ficam no navegador e na memória do servidor local. A banda simulada, a densidade do Relevo e a preferência de movimento reduzido ficam no armazenamento local do navegador. O adaptador só consulta os três caminhos previstos e não mantém outra cópia permanente dos CSV.

## Por onde começar

| Documento | Uso |
|---|---|
| [Plano de produto e arquitetura](plan/PLANO.md) | Escopo, fluxo de dados, fases e decisões em aberto |
| [Direção visual](docs/EXPERIENCIA.md) | Cena, controles, cores, formas e limites de interpretação |
| [Integração com o monitor](docs/INTEGRACAO.md) | Fontes de dados, tempos, falhas e testes |
| [Roteiro de validação](plan/VALIDACAO.md) | Como verificar a primeira demonstração |
| [Checklist](plan/CHECKLIST.md) | Próximas tarefas e evidências |


[Estudo visual inicial](docs/conceito.svg) · A implementação usa o holograma central e os painéis laterais definidos pelas referências de design de 14/12/2026.
