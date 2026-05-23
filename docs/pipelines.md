# Pipelines

No Runner, `pipelineMode` define qual fluxo do CNPJ DB Loader será executado.

A arquitetura atual executa **uma pipeline por vez por instância do Runner**. Isso evita conflitos em arquivos locais, manifesto, locks e importação no PostgreSQL.

## Modos disponíveis

| Modo                                 | O que faz                                      | Uso recomendado                                         |
| ------------------------------------ | ---------------------------------------------- | ------------------------------------------------------- |
| `check_only`                         | Executa apenas `federal-revenue check`.        | Testes, verificação de referência e health operacional. |
| `download_only`                      | Executa download da referência.                | Preparar ZIPs sem importar.                             |
| `download_extract`                   | Download + extração.                           | Preparação parcial.                                     |
| `download_extract_validate`          | Download + extração + validação.               | Conferência de dataset.                                 |
| `download_extract_validate_sanitize` | Download + extração + validação + sanitização. | Preparar pasta sanitizada.                              |
| `load_only`                          | Executa preparação e `import load`.            | Carga parcial sem materialização final completa.        |
| `materialize_only`                   | Executa `import materialize`.                  | Retomar materialização a partir de dados carregados.    |
| `full_import`                        | Executa `import` a partir de pasta preparada.  | Importar dataset já sanitizado.                         |
| `full_sync`                          | Executa `federal-revenue sync`.                | Produção e rotina completa.                             |

## Configurar pipeline padrão

```bash
npm run cli -- config set pipelineMode full_sync
```

## Executar pipeline pontual sem alterar config

```bash
npm run cli -- once --pipeline-mode check_only
```

## Estratégias de sincronização

| Estratégia         | Descrição                                                                      |
| ------------------ | ------------------------------------------------------------------------------ |
| `on_new_reference` | Executa pipeline somente se a referência ainda não foi processada com sucesso. |
| `always`           | Executa pipeline em toda rodada, mesmo com referência já processada.           |

Configurar:

```bash
npm run cli -- config set syncStrategy on_new_reference
npm run cli -- config set syncStrategy always
```

## Paralelismo

O Runner bloqueia uma segunda execução enquanto já existe job em andamento na mesma instância.

Para cenários avançados com múltiplas instâncias, use diretórios e configurações separados:

```txt
CNPJ_DB_RUNNER_HOME diferente
federalRevenue.outputDir diferente
stateDir diferente
```

Não é recomendado rodar dois `full_sync` simultâneos no mesmo output/banco.
