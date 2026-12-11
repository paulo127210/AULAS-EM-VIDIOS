/*
 * Configurações do AluraFlix.
 *
 * SENHA DE EDIÇÃO
 * A senha foi definida pelo dono do site e não fica escrita no código, só o hash dela.
 * Para trocar, abra o site, aperte F12, vá em "Console" e digite:
 *   gerarHashSenha("minhaNovaSenha")
 * Copie o resultado para SENHA_HASH.
 *
 * A senha só libera o modo de edição no navegador. O site publicado só muda
 * quando o data/videos.js é gravado no GitHub (botão "Salvar" com o token conectado).
 */
window.CONFIG = {
  SENHA_HASH: "d22f81ddd50a02896bdcc6e1000826040c453f54687d967d97894138f1952840",
  // Repositório onde o botão "Salvar" grava o data/videos.js
  GITHUB_REPO: "paulo127210/aulas-em-vidios",
  GITHUB_BRANCH: "main"
};
