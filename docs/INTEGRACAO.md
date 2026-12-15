# Contrato de leitura do Wi-Fi Assinatura

## Evidência de 14/12/2026

Consulta local bem-sucedida a [GET /estado](http://127.0.0.1:8766/estado) com status “Ao vivo”, 1.449 pontos na janela recebida e perfil P01. O lote mudou com o tempo. A quantidade de pontos não é fixa. Referências de implementação em [monitor.py](../../wifi-assinatura/monitor.py), [coleta.py](../../wifi-assinatura/coleta.py) e [sinal.py](../../wifi-assinatura/sinal.py).

## Adaptador local

O navegador abre a aplicação local do Ghost e usa /api/estado, /api/leituras.csv e /api/observacoes.csv. O servidor do Ghost faz as requisições HTTP ao endereço fixo http://127.0.0.1:8766, com o Host esperado pelo monitor. O consumidor não precisa relaxar as regras de origem do painel. Permitir somente os três caminhos abaixo, sem destino arbitrário nem redirecionamentos. Não enviar POST, iniciar serviços automaticamente, abrir o banco SQLite ou acessar o Android.

| GET na origem | Uso no Ghost |
|---|---|
| /estado | Consulta a cada 2 s, uma por vez e compartilhada pelas abas. Prazo sugerido de 4 s |
| /leituras.csv | Importação histórica por solicitação. Leitura em blocos com cancelamento |
| /observacoes.csv | Importação opcional de rótulos e horários do observador |

## Campos relevantes

| Campo | Significado e tratamento |
|---|---|
| status | Usar “Ao vivo” somente se a origem confirmar e a leitura for recente. Outros estados permanecem visíveis |
| t, consulta | Última leitura e última consulta, em milissegundos Unix. Comparar com a hora do PC e exibir em America/Sao_Paulo |
| pontos | Pares [tempo, RSSI] dos últimos cinco minutos. Mesclar por timestamp, ordenar e substituir valores corrigidos na janela recebida |
| rssi | Último valor em dBm. Validar número finito entre −127 e 0, extremos excluídos |
| janela | Última janela encerrada, com t inicial, mediana, amplitude, estado, motivo, base e base_apos. Pode estar vazia |
| perfil, perfis | Perfil ativo ou nulo e lista limitada de perfis. O identificador pode mudar entre análises |
| eventos | Lista recente com t de confirmação, tipo, anterior, mediana, desvio e duracao_s. Identificar por tempo e tipo, conciliando correções |
| notas | Registros recentes no formato [tempo, estado da porta, resultado textual]. A mediana pode ainda estar pendente |

## Tempo e falhas

1. Aceitar respostas iniciais sem medições. Na falta de referência, manter o valor absoluto e indicar “Formando referência”. Nunca substituir um campo ausente por zero.
2. A consulta a cada 2 s pode trazer várias leituras antigas e novas. O desenho pode interpolar o movimento da câmera. O gráfico e o cursor devem consultar apenas amostras recebidas.
3. Para lacuna de 5 s ou mais, interromper a geometria. Se a última consulta tiver mais de 10 s ou o relógio do PC diferir da leitura em mais de 15 s, sinalizar dados antigos. Falhas HTTP suspendem a indicação ao vivo. Tentar novamente após 2, 4, 8 e depois 15 s até recuperar.
4. Se a interrupção superar o histórico recebido, deixar o trecho sem cobertura até uma importação explícita. Não repetir eventos nem afirmar que todo o dia foi observado.
5. No CSV, o cabeçalho esperado é `timestamp;comodo;rssi_dbm;link_mbps;indice;movimento`. A coluna movimento pertence ao Android. O arquivo de leituras não contém a sequência completa de perfis e transições do monitor. Na reprodução inicial mostrar RSSI e anotações disponíveis. Qualquer análise recalculada deve ser identificada como tal.

## Verificação da fonte existente

Com o monitor ativo, este comando imprime apenas um resumo e não grava o conteúdo recebido.

```bash
curl -fsS --max-time 4 http://127.0.0.1:8766/estado | python3 -c 'import json,sys; d=json.load(sys.stdin); print(d["status"], d.get("t"), len(d.get("pontos", [])))'
```
