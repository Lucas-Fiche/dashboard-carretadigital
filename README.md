# Carreta Digital — Painel de resultados

Dashboard público do projeto **Carreta Digital** (Ministério das Comunicações + RBCIP). Ele substitui o relatório do Looker Studio e funciona no computador e no celular.

**O que o painel mostra** — organizado em abas (*Visão geral*, *Mapa*, *Municípios e estados*, *Cursos e escolas*, *Certificados*, *Perfil* e *Sobre os dados*). A aba *Certificados* traz a tabela por localidade, escola e curso (com busca, ordenação e paginação), sem nomes de estudantes nem links dos certificados, já que a maioria é menor de idade e o painel é público. Dá para trocar de aba pelo teclado com as setas ← →, e o endereço da página guarda a aba e os filtros (`?aba=mapa&uf=MA`), então o botão *voltar* do navegador e links compartilhados funcionam.

- **Por onde a Carreta passou:** mapa do Brasil com os municípios atendidos no período escolhido. O botão **Ver a trajetória** anima a passagem de forma contínua (os círculos crescem e os estados ganham cor à medida que os certificados se acumulam; o nome de cada local aparece no canto do mapa no momento da chegada e some em seguida; a cada estado novo, uma linha tracejada sai de Brasília e a imagem da Carreta viaja até o primeiro local atendido, como se todas as viagens partissem do DF; pode pausar e continuar), e a linha do tempo abaixo do mapa permite ir a qualquer mês. Com a opção do sistema "reduzir movimento", a animação avança mês a mês, sem transições. Ao lado fica o **itinerário**, com os locais em ordem de chegada e o período das turmas.
- **Indicadores:** certificados, estados, municípios, Regiões Administrativas do DF, escolas e cursos.
- **Evolução mensal e acumulada**, dividida por ano de execução do projeto.
- **Municípios, estados, regiões e Distrito Federal por Região Administrativa.**
- **Cursos e perfil dos participantes:** sexo, faixa etária, PcD, cor/raça e série escolar.
- **Tabela de escolas** com busca.

Os filtros são período (com atalhos para o 1º, 2º e 3º ano de execução), região, estado, município, Região Administrativa e curso. Clicar em uma barra, em um estado ou em um ponto do mapa também filtra o painel. O endereço da página guarda os filtros, então dá para mandar o link de uma visão específica. Todos os gráficos têm a opção **Ver tabela**.

## Distrito Federal: municípios × Regiões Administrativas

Na base, a coluna `MUNICÍPIO` do DF traz bairros e RAs, como Asa Norte, Asa Sul, Setor Militar Urbano e Ceilândia. Contá-los como municípios gerava **34 "municípios"** em vez de **24**. O painel trata o DF assim:

- no total de municípios, o DF conta como **Brasília** (é assim no IBGE);
- as Regiões Administrativas ficam num **campo próprio**: um filtro, um indicador e um gráfico. O seletor **DF: Brasília | Regiões Administrativas** muda o mapa, o itinerário e o ranking;
- os bairros vão para a RA oficial. Por exemplo, Asa Norte, Asa Sul e Setor Militar Urbano entram em *RA I – Plano Piloto*, e Vila Estrutural entra em *RA XXV – SCIA/Estrutural*. A tabela de correspondência é [`scripts/referencias/regioes_administrativas_df.csv`](scripts/referencias/regioes_administrativas_df.csv). Se a planilha ganhar um bairro novo do DF, inclua uma linha nela.

## Conferência dos números

A cada atualização é gerado o arquivo [`docs/CONFERENCIA_DE_DADOS.md`](docs/CONFERENCIA_DE_DADOS.md). Ele traz os totais por ano de execução, estado, município/RA e curso, o acumulado em cada data (para comparar com relatórios anteriores) e os pontos de atenção da base: possíveis duplicados, campos não informados e nomes de escola repetidos em municípios diferentes.

## Privacidade (LGPD)

A planilha tem dados pessoais: nome, CPF, telefone, e-mail e data de nascimento. **Este repositório é público**, então:

- o site lê apenas `data/dados.json`, que tem **somente contagens agregadas** (por mês, local, curso e ano de execução), sem nenhum campo pessoal;
- o `.gitignore` bloqueia arquivos `.xlsx` e `.csv` para que a base nunca seja enviada por engano;
- **não publique a planilha na web** ("Arquivo → Compartilhar → Publicar na web"): isso exporia todos os dados pessoais.

### Lista nominal de certificados (nome e link), desligada por padrão

A aba **Certificados** pode mostrar uma linha por certificado, com o nome do estudante e o link do certificado no Drive, como no relatório antigo do Looker Studio. Como a maioria dos estudantes é menor de idade, essa lista **só é gerada quando o acesso ao painel estiver restrito**:

1. Torne o repositório **privado** (Settings → General → Danger Zone → Change visibility).
2. Restrinja também o **site**. Tornar o repositório privado não fecha o GitHub Pages: no plano gratuito, o Pages de repositório privado não é oferecido, e no plano Enterprise é preciso marcar a visibilidade *Private*. Uma alternativa sem custo é publicar no Cloudflare Pages com Cloudflare Access, liberando só os e-mails do MCom e da equipe.
3. Crie a variável `DADOS_PESSOAIS` com o valor `sim` em Settings → Secrets and variables → Actions → aba **Variables**.
4. Rode o workflow **Atualizar dados** (Actions → Run workflow).

Com isso, o script gera `data/certificados.json` e o site mostra automaticamente as colunas **Nome**, **Conclusão** e **Certificado**. Sem esse arquivo, a aba mostra a tabela agregada (localidade, escola, curso e quantidade).

Proteções:

- se a variável estiver ligada mas o repositório continuar público, o workflow **não gera** a lista e mostra um aviso;
- se a variável for desligada, o arquivo é apagado na atualização seguinte;
- só aparecem links do Google Drive/Docs;
- o site tem `noindex` para não ser listado em buscadores.

## Como os dados são atualizados

```
Google Sheets (privado) ──► scripts/atualizar_dados.py ──► data/dados.json (agregado) ──► GitHub Pages
```

### Atualização automática (recomendada)

O workflow [`atualizar-dados.yml`](.github/workflows/atualizar-dados.yml) roda todo dia às 06h17 e também pode ser disparado manualmente em **Actions → Atualizar dados da planilha → Run workflow**. Na primeira vez, é preciso configurar:

1. No [Google Cloud Console](https://console.cloud.google.com/), crie (ou escolha) um projeto, ative a **Google Sheets API** e crie uma **conta de serviço**. Em *Chaves → Adicionar chave → JSON*, baixe a chave.
2. Na planilha, clique em **Compartilhar** e adicione o e-mail da conta de serviço (`...@...iam.gserviceaccount.com`) como **Leitor**.
3. No GitHub, em **Settings → Secrets and variables → Actions → New repository secret**, crie `GOOGLE_SERVICE_ACCOUNT_JSON` e cole o conteúdo inteiro do arquivo JSON.
4. (Opcional) Se a planilha mudar de endereço, crie a variável `PLANILHA_ID` na mesma tela, na aba *Variables*.

### Atualização manual

```bash
pip install -r scripts/requirements.txt
```

```bash
python scripts/atualizar_dados.py --arquivo "BASE DE DADOS - CARRETA DIGITAL.xlsx"
```

Exporte a planilha em *Arquivo → Fazer download → Microsoft Excel*, rode o script, faça commit de `data/dados.json` e `docs/CONFERENCIA_DE_DADOS.md` e **apague o .xlsx** depois.

## Publicação (GitHub Pages)

O workflow [`publicar.yml`](.github/workflows/publicar.yml) publica o site a cada push na `main` e depois de cada atualização de dados. Para ativar, vá em **Settings → Pages → Build and deployment → Source: GitHub Actions**. O endereço fica assim: `https://lucas-fiche.github.io/dashboard-carretadigital/`.

Para ver localmente:

```bash
python -m http.server 8000
```

Depois, abra <http://localhost:8000>.

## Estrutura

| Caminho | Conteúdo |
|---|---|
| `index.html`, `assets/css`, `assets/js/app.js` | Página e lógica do painel (HTML/CSS/JS puro, sem build) |
| `assets/vendor/echarts.min.js` | [Apache ECharts](https://echarts.apache.org/) 5.6 (gráficos e mapa) |
| `assets/geo/br-uf.json` | Contorno dos estados (simplificado de [click_that_hood](https://github.com/codeforgermany/click_that_hood)) |
| `assets/fonts` | Montserrat (fonte do site da RBCIP, licença OFL) |
| `data/dados.json` | Dados agregados que o painel lê |
| `scripts/atualizar_dados.py` | Leitura da planilha, padronização e agregação |
| `scripts/referencias/` | Coordenadas dos municípios ([kelvins/municipios-brasileiros](https://github.com/kelvins/municipios-brasileiros)) e RAs do DF |
| `docs/CONFERENCIA_DE_DADOS.md` | Conferência dos números (gerada automaticamente) |

## Identidade visual

As cores e a tipografia foram tiradas de [rbcip.org/carreta-digital](https://www.rbcip.org/carreta-digital):

| Uso | Cor |
|---|---|
| Roxo principal (fundo das seções do site) | `#5738E8` |
| Roxo escuro | `#322575` |
| Amarelo do logo ("digital") | `#FEFC01` |
| Ciano das artes | `#79EAE0` |

Para os gráficos, os anos de execução usam roxo `#5738E8`, verde-água `#00A0A0` e laranja `#D9650B`. A paleta foi validada para contraste e para daltonismo.
