# Roteiro de validação

## Cenário sintético obrigatório

Gerar uma leitura por segundo. Usar um relógio controlado, lotes sobrepostos e referência inicial de −42 dBm. Informar “Simulação” no topo da cena. Incluir no cenário os eventos e estados esperados da origem, sem construir outro detector no navegador.

| Tempo desde o início | Entrada | Resultado visual esperado |
|---|---|---|
| 0 a 89 s | −42 dBm | Gráfico absoluto enquanto a referência se forma |
| 90 a 119 s | −42 dBm, pico de −35 dBm aos 100 s | Pico de +7 dB e nenhum evento persistente |
| 120 a 209 s | −36 dBm | Relevo sobe 6 dB, sem antecipar confirmação |
| 210 a 299 s | −42 dBm | Marcar a mudança confirmada aos 210 s e mostrar retorno em avaliação |
| 300 a 329 s | −42 dBm | Marcar retorno confirmado aos 300 s |
| 330 a 344 s | Sem amostras | Interrupção visível. Sem sinal inventado |
| 345 a 479 s | −42 dBm | Retomar sem repetir eventos. Aguardar a nova referência informada |

Repetir a reprodução com uma marcação manual aos 100 s e confirmar que ela não altera a geometria nem cria alertas. Testar também um arquivo com virada do dia, registros duplicados, tempos fora de ordem, um campo inválido e duas linhas conflitantes para o mesmo instante.

## Demonstração real prevista para F2

1. Com o monitor do Assinatura ativo, abrir o Ghost em modo ao vivo. Verificar a fonte e o horário. Comparar dez amostras pelo timestamp com o CSV exportado pelo monitor.
2. Manter roteador e celular imóveis. Observar dois minutos de referência e atravessar o escritório uma vez. Registrar o horário aproximado em papel. Se o sinal não mudar, a visualização também deve permanecer estável.
3. Pausar, selecionar o instante e conferir RSSI, referência disponível e desvio. Voltar ao vivo. Conferir que a página não enviou comandos ao telefone ou ao monitor.
4. Simular falha de rede só no adaptador de teste. Conferir o aviso, congelamento, retomada e ausência de duplicatas. Executar a cena também com o monitor indisponível desde o início.
5. Medir desempenho, movimento reduzido, resolução 1366 × 768 e 1920 × 1080, operação por teclado e alternativa 2D. Registrar navegador, GPU, resolução, duração, tempo p95, taxa de quadros e falhas no checklist.

## Critério para encerrar o primeiro marco

Dez de dez amostras reais conferidas, dois eventos sintéticos nos instantes previstos, nenhuma duplicação ao reconectar, lacuna preservada e nenhuma mudança na origem. Registrar as metas de desempenho separadamente. A demonstração valida fidelidade ao sinal recebido. Identificar pessoas, estados da porta ou localizações exige experimentos independentes.
