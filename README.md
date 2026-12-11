# AluraFlix: aulas em vídeo

Site de aulas em vídeo do YouTube, organizado por categoria, no estilo de uma plataforma de streaming. Publicado na Vercel a partir deste repositório.

Endereço: https://aulas-em-vidios-y5hp.vercel.app

## Estrutura

```
index.html        estrutura da página
css/style.css     visual
js/config.js      senha de edição e repositório do GitHub
data/videos.js    conteúdo: destaque, categorias e vídeos
js/github.js      gravação do data/videos.js direto no GitHub
js/app.js         lógica (exibição, busca, player, modo de edição)
package.json      só informa à Vercel a versão do Node (o site não tem build)
```

## Como o site funciona

- Cada categoria aparece numa fileira de cartões com a miniatura do vídeo, o número e o título da aula.
- O vídeo só carrega quando a aula é aberta. Ele abre numa janela com os botões **Anterior** e **Próxima**, que seguem a ordem da categoria.
- O campo **Buscar aula** filtra pelo título da aula ou pelo nome da categoria.
- Vídeo sem título no `data/videos.js` (`"titulo": ""`) recebe o título do YouTube automaticamente.

## Modo de edição

O quadro **Adicionar vídeo** fica no topo da página, logo abaixo do menu, e aparece sempre.

1. No quadro **Adicionar vídeo**, cole o link do YouTube. Funcionam os formatos `youtube.com/watch?v=`, `youtu.be/`, `shorts/`, `embed/` e `live/`.
2. O site mostra o vídeo para conferir e preenche o título sozinho. Ajuste o título se quiser, escolha a categoria (ou **+ Nova categoria...**) e clique em **Adicionar à categoria**.
3. Se você ainda não entrou no modo de edição, o site pede a senha nessa hora. Use a senha de edição definida pelo dono do site (ela não fica escrita no código, só o hash dela no `js/config.js`). Depois da senha, o vídeo é adicionado. O site aceita a senha mesmo com letra maiúscula ou espaço sobrando, que o teclado do celular às vezes coloca.
4. Se o vídeo já estiver no site, aparece um aviso dizendo em qual categoria ele está.

Para mudar a ordem, editar ou excluir vídeos, clique em **Editar** no topo e digite a mesma senha.

Em cada cartão, no modo de edição:

- **← →** mudam a ordem da aula na categoria;
- **★** coloca o vídeo no destaque do topo;
- **✎** abre a edição: título, link, troca de categoria e exclusão.

Em cada categoria: **↑ ↓** mudam a ordem das categorias, e há os botões **Renomear** e **Excluir**. O botão **+ Categoria** na barra roxa cria uma categoria vazia.

## Salvar no GitHub direto pelo site

1. Crie um token no GitHub: **Settings > Developer settings > Personal access tokens > Fine-grained tokens > Generate new token**. Em **Repository access** escolha só `aulas-em-vidios` e em **Permissions > Contents** marque **Read and write**.
2. No site, entre no modo de edição e clique em **🔑 Conectar GitHub**. Cole o token e clique em **Conectar**. O site testa se o token consegue gravar. Isso é feito uma vez por navegador.
3. Depois de fazer as alterações, clique em **Salvar**. O site grava o `data/videos.js` num commit, e em cerca de 1 minuto a Vercel publica para todo mundo.

Se clicar em **Salvar** sem o GitHub conectado, o site pede o token. Cancelando, as alterações ficam guardadas só naquele navegador e aparece um aviso no topo até serem salvas.

O token fica guardado só no navegador de quem colou e nunca vai para o código. Não compartilhe o token. Para tirar de um navegador, abra **Conectar GitHub** e clique em **Desconectar**.

## Como trocar a senha

Abra o site, aperte F12, vá em **Console** e digite `gerarHashSenha("novaSenha")`. Copie o código que aparecer para o campo `SENHA_HASH` do arquivo `js/config.js`.

A senha só libera o modo de edição no navegador. O site publicado só muda quando o `data/videos.js` é gravado no GitHub.

## Histórico

### Versão 2.0 (dezembro de 2026)

Reestruturação completa do site.

- Código separado em HTML, CSS, JavaScript e arquivo de dados. O CSS antigo não estava ligado à página.
- Visual novo em fileiras de cartões, com player em janela, busca e layout para celular.
- O site carregava cerca de 70 vídeos de uma vez. Agora cada vídeo só carrega ao ser aberto.
- Modo de edição com senha, campo para colar link do YouTube e gravação direto no GitHub.
- O quadro **Adicionar vídeo** passou a ficar sempre visível no topo da página e pede a senha na hora de adicionar.
- A senha passou a ser aceita com letra maiúscula ou espaço sobrando (teclado do celular).
- Senha de edição trocada a pedido do dono do site.
- `package.json` com Node 26.x, porque a Vercel deixou de aceitar o Node 20.x configurado no projeto.
- Conteúdo corrigido: 7 aulas de HTML/CSS que estavam em Algoritmos foram para HTML5 e CSS3; as aulas de HTML foram colocadas na ordem do curso; foram removidas as aulas repetidas ("Parágrafos e Quebras" e "Curso Completo de HTML", que tinha o mesmo vídeo da primeira aula) e o item "Link 7", que não tinha vídeo; os vídeos sem título receberam o título real do YouTube ("Link 14" a "Link 17" viraram SELECT parte 3, Modelo relacional, Chaves estrangeiras e JOIN e INNER JOIN com várias tabelas; o sem nome virou Citações e códigos); foram corrigidos "MQL" (MySQL), "TRUCATE" (TRUNCATE), "Inserido" (Inserindo) e "ALGORITIMO" (Algoritmos).
