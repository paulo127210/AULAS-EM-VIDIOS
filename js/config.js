/*
 * Configurações do AluraFlix.
 *
 * SENHA DE EDIÇÃO
 * A senha padrão é: aulas2026
 * Para trocar, abra o site, aperte F12, vá em "Console" e digite:
 *   gerarHashSenha("minhaNovaSenha")
 * Copie o resultado para SENHA_HASH.
 *
 * A senha só libera o modo de edição no navegador. O site publicado só muda
 * quando o data/videos.js é gravado no GitHub (botão "Salvar" com o token conectado).
 */
window.CONFIG = {
  SENHA_HASH: "28bfd51961232a107dbcc3c595b39ff5395479d7c089c76bb4ca7f8f95d22bc4",
  // Repositório onde o botão "Salvar" grava o data/videos.js
  GITHUB_REPO: "paulo127210/aulas-em-vidios",
  GITHUB_BRANCH: "main"
};
