# Inventário de Imobilizado

Sistema para fazer o inventário da loja pelo celular: uma ficha por item, com foto, valores, situação por ano e relatório automático em PDF e Excel.

---

## 1. Criar o projeto no Supabase (uma vez só)

1. Acesse **https://supabase.com** e crie uma conta gratuita.
2. Clique em **New project**. Dê um nome (ex.: `inventario-loja`), crie uma senha forte para o banco (guarde-a) e escolha a região **South America (São Paulo)**. Clique em **Create new project** e espere uns 2 minutos.
3. No menu da esquerda, abra **SQL Editor** → **New query**.
4. Abra o arquivo `supabase/schema.sql` deste projeto, copie **todo** o conteúdo, cole no editor e clique em **Run**. Isso:
   - cria as tabelas (itens, fotos, setores, categorias, inventários, conferências e perfis de usuário);
   - liga as **regras de acesso (RLS)**: só contas **aprovadas** veem e alteram dados;
   - cria o bucket de fotos **privado**, também só para contas aprovadas;
   - cadastra as listas iniciais e os inventários 2023 e 2026.
   (Se você já tinha rodado uma versão anterior, rode de novo: o script pode ser executado várias vezes.)
5. Em **Authentication → Sign In / Providers → Email**, deixe **Allow new users to sign up** **ligado**, para as pessoas poderem criar conta pelo app. Deixe **Confirm email** ligado: a pessoa recebe um e-mail e confirma antes de entrar.
6. Em **Authentication → URL Configuration**, coloque o endereço do site publicado em **Site URL** e também em **Redirect URLs**. É para lá que os links de confirmação e de "esqueci minha senha" levam.

### Como funcionam as contas
- Qualquer pessoa com o link pode **criar conta** (nome, e-mail e senha), mas **não vê nada** até ser liberada.
- **A primeira conta criada vira administradora** e já entra direto. Crie a sua primeiro.
- Quando alguém cria conta, a administradora vê no Início "N conta(s) aguardando liberação". Em **Configurações → Usuários** ela pode **Liberar acesso**, **Recusar**, **Bloquear acesso** ou **Tornar administrador**.
- Essa regra fica no próprio banco: mesmo quem tentar acessar o Supabase por fora não consegue ler nada sem estar aprovado.
- Esqueceu a senha? Na tela de entrada, toque em **Esqueci minha senha**.

> O Supabase gratuito envia poucos e-mails por hora. Se muita gente for criar conta no mesmo dia, configure um SMTP próprio em **Authentication → Emails → SMTP Settings**, ou desligue **Confirm email**.

## 2. Onde colocar as chaves

1. No Supabase, vá em **Project Settings → API** (ou **Data API / API Keys**).
2. Copie:
   - **Project URL** (ex.: `https://abcd1234.supabase.co`);
   - a chave **anon / public**.
3. Na pasta do projeto, copie o arquivo `.env.example` com o nome `.env.local` e cole os dois valores:
   ```
   VITE_SUPABASE_URL=https://abcd1234.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
   ```

⚠️ **Nunca use a chave `service_role` (secret) neste sistema**, nem coloque chaves dentro do código. A chave *anon* pode ficar no navegador porque o banco está protegido pelas regras de acesso (RLS). O arquivo `.env.local` já está no `.gitignore` e não vai para o GitHub.

> Sem as chaves, ao rodar no computador (`npm run dev`), o sistema abre em **modo de teste**, sem login e com os dados só naquele aparelho. O **site publicado sem as chaves não abre**: mostra um aviso de "Configuração pendente", porque o uso exige conta.

## 3. Rodar no computador (para testar)

Precisa do **Node.js 20 ou mais novo** (https://nodejs.org).

```bash
npm install
npm run dev      # abre em http://localhost:5173
npm test         # testes automáticos
npm run build    # gera a versão final na pasta dist/
```

## 4. Publicar na internet

### Opção A: GitHub Pages (gratuito, já configurado)

1. Crie um repositório no GitHub (ex.: `inventario`) e envie este projeto para a branch `main`.
2. No repositório, vá em **Settings → Pages** e, em **Source**, escolha **GitHub Actions**.
3. Em **Settings → Secrets and variables → Actions → New repository secret**, crie:
   - `VITE_SUPABASE_URL` (a Project URL do Supabase);
   - `VITE_SUPABASE_ANON_KEY` (a chave anon / public).
4. Vá em **Actions → Publicar no GitHub Pages → Run workflow** (ele também roda sozinho a cada envio).
5. Em 2 ou 3 minutos o app estará em `https://SEU-USUARIO.github.io/inventario/`. Mande esse link para quem vai contar.
6. No Supabase, em **Authentication → URL Configuration**, coloque esse endereço em **Site URL** e em **Redirect URLs**.
7. Abra o link e **crie a sua conta primeiro**: ela será a administradora.

> Sem esses secrets o site publicado mostra "Configuração pendente" e não deixa ninguém usar.

### Opção B: Vercel (gratuito)

1. Coloque o projeto num repositório do **GitHub**.
2. Entre em **https://vercel.com** com sua conta do GitHub → **Add New → Project** → escolha o repositório.
3. Em **Environment Variables**, adicione `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`, com os mesmos valores do passo 2.
4. Clique em **Deploy**. Em 1 ou 2 minutos você recebe um endereço como `https://inventario-loja.vercel.app`.
5. No Supabase, em **Authentication → URL Configuration**, coloque esse endereço em **Site URL**.

*(Também funciona na Netlify: o arquivo `public/_redirects` já está pronto. Comando de build `npm run build`, pasta `dist`.)*

## 5. Instalar no celular

- **Android (Chrome):** abra o endereço → menu ⋮ → **Instalar app** (ou **Adicionar à tela inicial**).
- **iPhone (Safari):** abra o endereço → botão **Compartilhar** → **Adicionar à Tela de Início**.

Abra o app instalado **uma vez com internet**, crie a conta (ou entre) e espere a liberação. Depois disso, ele funciona mesmo sem sinal.

---

## Como usar

1. **Novo item** (botão azul no centro): preencha a ficha, toque em **Tirar foto** e depois em **Salvar** ou **Salvar e cadastrar outro**. Em "Salvar e cadastrar outro", o setor escolhido continua selecionado.
2. Na ficha, a **Situação no inventário** (Conferido / Pendente / Não encontrado) vale para o inventário em andamento. Para trocar o ano, use a engrenagem → **Inventários por ano**.
3. **Sem internet?** Pode continuar. O topo mostra "**N aguardando envio**", e tudo é enviado sozinho quando a conexão volta. Tocar nesse aviso força o envio.
4. Se o navegador fechar no meio da ficha, ao abrir **Novo item** de novo o rascunho é recuperado, com as fotos.
5. **Importar a planilha atual:** engrenagem → **Importar planilha (.xlsx)**. Confira a correspondência das colunas e as linhas com aviso, e só então confirme. A importação **adiciona** itens: importe a planilha só uma vez.
6. **Relatório:** escolha o ano e o setor, depois **Exportar PDF** (com fotos) ou **Exportar Excel** (mesmas colunas da planilha atual + CATEGORIA).

### Regras importantes
- **Valor total** = quantidade × valor de mercado unitário. É calculado e não pode ser editado.
- Valor em branco aparece como "**sem valor**" e é diferente de R$ 0,00. Itens sem valor não entram nas somas e aparecem nas pendências.
- Item sem foto pode ser salvo, mas fica marcado como "**sem foto**".
- Excluir pede confirmação. O item sai da lista e dos relatórios, mas o banco guarda o registro com a data da exclusão.
- Se duas pessoas alterarem o mesmo item, vale a última alteração enviada.
- As fotos são reduzidas no próprio celular (no máximo 1600 px) antes de serem enviadas.

## Estrutura

```
supabase/schema.sql   banco, regras de acesso (RLS) e bucket de fotos privado
src/lib/db.ts         banco local no aparelho (funciona sem internet)
src/lib/sync.ts       envio/recebimento com o Supabase
src/lib/importar.ts   leitura e validação da planilha
src/lib/relatorio.ts  cálculos do relatório
src/lib/exportar.ts   geração do PDF e do Excel
src/pages/            telas (Início, Ficha, Itens, Relatório, Configurações, Importar)
tests/                testes automáticos
```
