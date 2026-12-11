/*
 * AluraFlix: lógica do site.
 *
 * - Mostra o destaque e as categorias em fileiras de cartões (miniatura do YouTube).
 * - O vídeo só carrega quando a aula é aberta, por isso a página fica leve.
 * - Busca por título.
 * - Campo "Adicionar vídeo" sempre visível: colar link do YouTube e escolher a categoria
 *   (pede a senha na hora de adicionar).
 * - Modo de edição (com senha): editar, mover, excluir, criar categorias e escolher o destaque.
 * - "Salvar" grava o data/videos.js no GitHub (token) ou, sem token, só neste navegador.
 */
(function () {
  "use strict";

  const CONFIG = window.CONFIG || {};
  const GitHub = window.GitHub || { temToken: () => false };
  const CHAVE_RASCUNHO = "aluraflix.rascunho";
  const CHAVE_SESSAO = "aluraflix.editando";
  const CHAVE_TITULOS = "aluraflix.titulos";

  // ---------- Estado ----------
  const original = window.DADOS || { destaque: null, categorias: [] };
  let dados = copiar(original);
  let editando = false;
  let alterado = false;
  let busca = "";
  let tocando = null; // { cat, idx }

  function copiar(obj) { return JSON.parse(JSON.stringify(obj)); }

  function ler(chave, armazenamento) {
    try { return (armazenamento || localStorage).getItem(chave); } catch (e) { return null; }
  }
  function gravar(chave, valor, armazenamento) {
    try { (armazenamento || localStorage).setItem(chave, valor); } catch (e) { /* sem armazenamento */ }
  }
  function apagar(chave, armazenamento) {
    try { (armazenamento || localStorage).removeItem(chave); } catch (e) { /* sem armazenamento */ }
  }

  // Rascunho salvo só neste navegador (quando o GitHub não estava conectado)
  const rascunho = ler(CHAVE_RASCUNHO);
  if (rascunho) {
    try {
      dados = JSON.parse(rascunho);
      alterado = true;
    } catch (e) { apagar(CHAVE_RASCUNHO); }
  }

  // ---------- YouTube ----------
  function idDoYoutube(texto) {
    const valor = String(texto || "").trim();
    if (/^[A-Za-z0-9_-]{11}$/.test(valor)) return valor;
    const padroes = [
      /youtu\.be\/([A-Za-z0-9_-]{11})/,
      /[?&]v=([A-Za-z0-9_-]{11})/,
      /youtube(?:-nocookie)?\.com\/(?:embed|shorts|live|v)\/([A-Za-z0-9_-]{11})/
    ];
    for (const p of padroes) {
      const m = p.exec(valor);
      if (m) return m[1];
    }
    return null;
  }

  const miniatura = (id) => "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg";
  const linkVideo = (id) => "https://www.youtube.com/watch?v=" + id;

  function iframe(id, autoplay) {
    const f = document.createElement("iframe");
    f.src = "https://www.youtube.com/embed/" + id + "?rel=0" + (autoplay ? "&autoplay=1" : "");
    f.title = "Vídeo do YouTube";
    f.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    f.referrerPolicy = "strict-origin-when-cross-origin";
    f.allowFullscreen = true;
    return f;
  }

  // Título do vídeo pelo oEmbed
  const cacheTitulos = (() => { try { return JSON.parse(ler(CHAVE_TITULOS) || "{}"); } catch (e) { return {}; } })();
  async function buscarTitulo(id) {
    if (cacheTitulos[id]) return cacheTitulos[id];
    // Primeiro o oEmbed do próprio YouTube; se falhar, o noembed.com
    const fontes = [
      "https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent(linkVideo(id)),
      "https://noembed.com/embed?url=" + encodeURIComponent(linkVideo(id))
    ];
    for (const url of fontes) {
      try {
        const r = await fetch(url);
        if (!r.ok) continue;
        const j = await r.json();
        if (j && j.title) {
          cacheTitulos[id] = j.title;
          gravar(CHAVE_TITULOS, JSON.stringify(cacheTitulos));
          return j.title;
        }
      } catch (e) { /* tenta a próxima fonte */ }
    }
    return "";
  }

  // Preenche os vídeos que estão sem título
  async function completarTitulos() {
    let mudou = false;
    for (const cat of dados.categorias) {
      for (const v of cat.videos) {
        if (!v.titulo) {
          const t = await buscarTitulo(v.id);
          if (t) { v.titulo = t; mudou = true; }
        }
      }
    }
    if (mudou) desenhar();
  }

  // ---------- Utilidades de tela ----------
  function el(tag, attrs, filhos) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === "classe") e.className = v;
      else if (k === "texto") e.textContent = v;
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v);
    }
    for (const f of [].concat(filhos || [])) if (f) e.append(f);
    return e;
  }

  const $ = (id) => document.getElementById(id);

  function aviso(texto, ok) {
    const caixa = $("aviso");
    if (!texto) { caixa.hidden = true; return; }
    caixa.textContent = texto;
    caixa.classList.toggle("ok", !!ok);
    caixa.hidden = false;
  }

  function semAcento(t) {
    return String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  }

  // ---------- Desenho ----------
  function desenharDestaque() {
    const area = $("destaque");
    area.replaceChildren();
    const d = dados.destaque;
    if (!d || !d.id) { area.hidden = true; return; }
    area.hidden = false;
    area.append(
      el("div", { classe: "destaque-texto" }, [
        d.subtitulo ? el("span", { classe: "rotulo", texto: d.subtitulo }) : null,
        el("h1", { texto: d.titulo || "Vídeo em destaque" }),
        el("p", { texto: "Escolha uma aula nas categorias abaixo para assistir." })
      ]),
      el("div", { classe: "video-16x9" }, iframe(d.id, false))
    );
  }

  function cartao(cat, idx) {
    const v = dados.categorias[cat].videos[idx];
    const titulo = v.titulo || "Carregando título...";
    const abrir = () => abrirPlayer(cat, idx);
    const parar = (fn) => (ev) => { ev.stopPropagation(); fn(); };

    return el("article", {
      classe: "cartao",
      tabindex: "0",
      role: "button",
      "aria-label": "Assistir: " + titulo,
      onclick: abrir,
      onkeydown: (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); abrir(); } }
    }, [
      el("img", { src: miniatura(v.id), alt: "", loading: "lazy" }),
      el("span", { classe: "play", "aria-hidden": "true", texto: "▶" }),
      el("div", { classe: "info" }, [
        el("span", { classe: "numero", texto: "Aula " + (idx + 1) }),
        el("h3", { texto: titulo })
      ]),
      el("div", { classe: "cartao-acoes" }, [
        el("button", { type: "button", title: "Mover para a esquerda", texto: "←", onclick: parar(() => moverVideo(cat, idx, -1)) }),
        el("button", { type: "button", title: "Mover para a direita", texto: "→", onclick: parar(() => moverVideo(cat, idx, 1)) }),
        el("button", { type: "button", title: "Colocar em destaque", texto: "★", onclick: parar(() => destacar(cat, idx)) }),
        el("button", { type: "button", title: "Editar", texto: "✎", onclick: parar(() => abrirEdicaoVideo(cat, idx)) })
      ])
    ]);
  }

  function desenharCategorias() {
    const area = $("categorias");
    area.replaceChildren();
    const termo = semAcento(busca);
    let total = 0;

    dados.categorias.forEach((cat, c) => {
      const indices = cat.videos
        .map((v, i) => i)
        .filter((i) => !termo || semAcento(cat.videos[i].titulo).includes(termo) || semAcento(cat.nome).includes(termo));
      if (termo && !indices.length) return;
      total += indices.length;

      const acoes = editando ? el("div", { classe: "categoria-acoes" }, [
        el("button", { type: "button", classe: "btn", title: "Subir categoria", texto: "↑", onclick: () => moverCategoria(c, -1) }),
        el("button", { type: "button", classe: "btn", title: "Descer categoria", texto: "↓", onclick: () => moverCategoria(c, 1) }),
        el("button", { type: "button", classe: "btn", texto: "Renomear", onclick: () => renomearCategoria(c) }),
        el("button", { type: "button", classe: "btn btn-perigo", texto: "Excluir", onclick: () => excluirCategoria(c) })
      ]) : null;

      area.append(el("section", { classe: "categoria" }, [
        el("div", { classe: "categoria-topo" }, [
          el("h2", { texto: cat.nome }),
          el("span", { classe: "contagem", texto: cat.videos.length + (cat.videos.length === 1 ? " aula" : " aulas") }),
          acoes
        ]),
        indices.length
          ? el("div", { classe: "fileira" }, indices.map((i) => cartao(c, i)))
          : el("p", { classe: "vazio", texto: "Nenhum vídeo nesta categoria ainda." })
      ]));
    });

    $("sem-resultado").hidden = !(termo && total === 0);
  }

  function preencherSelect(select, selecionada, comNova) {
    select.replaceChildren();
    dados.categorias.forEach((cat, i) => select.append(el("option", { value: String(i), texto: cat.nome })));
    if (comNova) select.append(el("option", { value: "nova", texto: "+ Nova categoria..." }));
    if (selecionada != null) select.value = String(selecionada);
  }

  function desenhar() {
    document.body.classList.toggle("editando", editando);
    $("barra-edicao").hidden = !editando;
    $("btn-editar").hidden = editando;
    $("btn-github").textContent = GitHub.temToken() ? "🔑 GitHub conectado" : "🔑 Conectar GitHub";
    desenharDestaque();
    desenharCategorias();
    const valor = $("categoria-nova").value;
    preencherSelect($("categoria-nova"), valor && valor !== "nova" ? valor : 0, true);
    if (alterado && !editando) aviso("Este navegador tem alterações que ainda não foram publicadas no GitHub. Entre no modo de edição e clique em Salvar.");
  }

  function mudou() {
    alterado = true;
    gravar(CHAVE_RASCUNHO, JSON.stringify(dados));
    desenhar();
  }

  // ---------- Player ----------
  function abrirPlayer(cat, idx) {
    tocando = { cat, idx };
    const lista = dados.categorias[cat].videos;
    const v = lista[idx];
    $("player-titulo").textContent = v.titulo || "Vídeo";
    $("player-video").replaceChildren(iframe(v.id, true));
    $("player-posicao").textContent = dados.categorias[cat].nome + " · aula " + (idx + 1) + " de " + lista.length;
    $("player-anterior").disabled = idx === 0;
    $("player-proximo").disabled = idx === lista.length - 1;
    if (!$("player").open) $("player").showModal();
  }
  function fecharPlayer() {
    $("player-video").replaceChildren(); // para o vídeo
    tocando = null;
    if ($("player").open) $("player").close();
  }
  $("player-fechar").addEventListener("click", fecharPlayer);
  $("player").addEventListener("close", () => $("player-video").replaceChildren());
  $("player").addEventListener("click", (ev) => { if (ev.target === $("player")) fecharPlayer(); });
  $("player-anterior").addEventListener("click", () => tocando && abrirPlayer(tocando.cat, tocando.idx - 1));
  $("player-proximo").addEventListener("click", () => tocando && abrirPlayer(tocando.cat, tocando.idx + 1));

  // ---------- Busca ----------
  $("busca").addEventListener("input", (ev) => { busca = ev.target.value; desenharCategorias(); });

  // ---------- Senha de edição ----------
  async function hashTexto(texto) {
    const bytes = new TextEncoder().encode(texto);
    const resumo = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(resumo)).map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  window.gerarHashSenha = async function (senha) {
    const hash = await hashTexto(String(senha));
    console.log("Cole em js/config.js, no campo SENHA_HASH:\n" + hash);
    return hash;
  };

  function entrarEdicao() {
    editando = true;
    gravar(CHAVE_SESSAO, "1", sessionStorage);
    aviso(alterado ? "Há alterações só neste navegador. Clique em Salvar para publicar." : "");
    desenhar();
  }

  $("btn-editar").addEventListener("click", () => {
    $("senha").value = "";
    $("erro-login").hidden = true;
    $("login").showModal();
  });
  $("form-login").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    let ok = false;
    // Aceita espaço sobrando e letra maiúscula colocada pelo teclado do celular
    const digitada = $("senha").value.trim();
    try {
      for (const tentativa of [digitada, digitada.toLowerCase()]) {
        if ((await hashTexto(tentativa)) === CONFIG.SENHA_HASH) { ok = true; break; }
      }
    } catch (e) { ok = false; }
    if (!ok) { $("erro-login").hidden = false; return; }
    $("login").close();
    entrarEdicao();
    if (adicionarDepoisDoLogin) { adicionarDepoisDoLogin = false; $("form-adicionar").requestSubmit(); }
  });
  $("login").addEventListener("close", () => { if (!editando) adicionarDepoisDoLogin = false; });

  $("btn-sair").addEventListener("click", () => {
    if (alterado && !confirm("Há alterações que não foram publicadas no GitHub. Elas continuam guardadas neste navegador. Sair mesmo assim?")) return;
    editando = false;
    apagar(CHAVE_SESSAO, sessionStorage);
    aviso("");
    desenhar();
  });

  document.querySelectorAll("[data-fechar]").forEach((b) => b.addEventListener("click", () => b.closest("dialog").close()));

  // ---------- Adicionar vídeo pelo link ----------
  let idNovo = null;

  async function lerLink() {
    const id = idDoYoutube($("link").value);
    const vazio = !$("link").value.trim();
    $("erro-link").hidden = vazio || !!id;
    if (!id) { idNovo = null; $("previa").hidden = true; return; }
    if (id === idNovo) return;
    idNovo = id;
    $("previa-video").replaceChildren(el("div", { classe: "video-16x9" }, iframe(id, false)));
    $("previa").hidden = false;
    const jaExiste = onde(id);
    $("erro-link").textContent = jaExiste ? "Este vídeo já está em \"" + dados.categorias[jaExiste.cat].nome + "\" (aula " + (jaExiste.idx + 1) + ")." : "Link do YouTube inválido.";
    $("erro-link").hidden = !jaExiste;
    $("titulo-novo").value = "";
    $("titulo-novo").placeholder = "Buscando o título...";
    const t = await buscarTitulo(id);
    if (idNovo === id && !$("titulo-novo").value) $("titulo-novo").value = t;
    $("titulo-novo").placeholder = "Digite o título da aula";
  }
  $("link").addEventListener("input", lerLink);
  $("link").addEventListener("paste", () => setTimeout(lerLink, 0));

  $("categoria-nova").addEventListener("change", () => {
    const nova = $("categoria-nova").value === "nova";
    $("nome-categoria-nova").hidden = !nova;
    if (nova) $("nome-categoria-nova").focus();
  });

  let adicionarDepoisDoLogin = false;
  $("form-adicionar").addEventListener("submit", (ev) => {
    ev.preventDefault();
    if (!idNovo) return;
    // Sem estar no modo de edição, pede a senha e depois adiciona
    if (!editando) {
      adicionarDepoisDoLogin = true;
      $("senha").value = "";
      $("erro-login").hidden = true;
      $("login").showModal();
      return;
    }
    const titulo = $("titulo-novo").value.trim();
    if (!titulo) { $("titulo-novo").focus(); return; }
    let cat = $("categoria-nova").value;
    if (cat === "nova") {
      const nome = $("nome-categoria-nova").value.trim();
      if (!nome) { $("nome-categoria-nova").focus(); return; }
      dados.categorias.push({ nome, videos: [] });
      cat = dados.categorias.length - 1;
    }
    cat = Number(cat);
    dados.categorias[cat].videos.push({ id: idNovo, titulo });
    $("link").value = "";
    $("titulo-novo").value = "";
    $("nome-categoria-nova").value = "";
    $("nome-categoria-nova").hidden = true;
    $("previa").hidden = true;
    $("previa-video").replaceChildren();
    idNovo = null;
    mudou();
    $("categoria-nova").value = String(cat);
    aviso("Vídeo adicionado em \"" + dados.categorias[cat].nome + "\". Clique em Salvar para publicar.", true);
  });

  function onde(id) {
    for (let c = 0; c < dados.categorias.length; c++) {
      const i = dados.categorias[c].videos.findIndex((v) => v.id === id);
      if (i >= 0) return { cat: c, idx: i };
    }
    return null;
  }

  // ---------- Editar vídeos e categorias ----------
  let editandoVideo = null;

  function abrirEdicaoVideo(cat, idx) {
    editandoVideo = { cat, idx };
    const v = dados.categorias[cat].videos[idx];
    $("edit-titulo").value = v.titulo;
    $("edit-link").value = linkVideo(v.id);
    preencherSelect($("edit-categoria"), cat, false);
    $("janela-video").showModal();
  }

  $("form-video").addEventListener("submit", (ev) => {
    ev.preventDefault();
    if (!editandoVideo) return;
    const id = idDoYoutube($("edit-link").value);
    if (!id) { alert("Link do YouTube inválido."); return; }
    const { cat, idx } = editandoVideo;
    const v = dados.categorias[cat].videos[idx];
    v.titulo = $("edit-titulo").value.trim() || v.titulo;
    v.id = id;
    const destino = Number($("edit-categoria").value);
    if (destino !== cat) {
      dados.categorias[cat].videos.splice(idx, 1);
      dados.categorias[destino].videos.push(v);
    }
    $("janela-video").close();
    mudou();
  });

  $("btn-excluir-video").addEventListener("click", () => {
    if (!editandoVideo) return;
    const { cat, idx } = editandoVideo;
    const v = dados.categorias[cat].videos[idx];
    if (!confirm("Excluir o vídeo \"" + (v.titulo || v.id) + "\"?")) return;
    dados.categorias[cat].videos.splice(idx, 1);
    $("janela-video").close();
    mudou();
  });

  function moverVideo(cat, idx, passo) {
    const lista = dados.categorias[cat].videos;
    const novo = idx + passo;
    if (novo < 0 || novo >= lista.length) return;
    [lista[idx], lista[novo]] = [lista[novo], lista[idx]];
    mudou();
  }

  function destacar(cat, idx) {
    const v = dados.categorias[cat].videos[idx];
    dados.destaque = { id: v.id, titulo: v.titulo, subtitulo: dados.categorias[cat].nome };
    mudou();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function moverCategoria(c, passo) {
    const novo = c + passo;
    if (novo < 0 || novo >= dados.categorias.length) return;
    const l = dados.categorias;
    [l[c], l[novo]] = [l[novo], l[c]];
    mudou();
  }

  function renomearCategoria(c) {
    const nome = prompt("Novo nome da categoria:", dados.categorias[c].nome);
    if (nome && nome.trim()) { dados.categorias[c].nome = nome.trim(); mudou(); }
  }

  function excluirCategoria(c) {
    const cat = dados.categorias[c];
    const msg = cat.videos.length
      ? "Excluir a categoria \"" + cat.nome + "\" e os " + cat.videos.length + " vídeos dela?"
      : "Excluir a categoria \"" + cat.nome + "\"?";
    if (!confirm(msg)) return;
    dados.categorias.splice(c, 1);
    mudou();
  }

  $("btn-nova-categoria").addEventListener("click", () => {
    const nome = prompt("Nome da nova categoria:");
    if (nome && nome.trim()) { dados.categorias.push({ nome: nome.trim(), videos: [] }); mudou(); }
  });

  // ---------- GitHub ----------
  function abrirGithub() {
    $("token-github").value = "";
    $("erro-github").hidden = true;
    $("btn-desconectar").hidden = !GitHub.temToken();
    $("janela-github").showModal();
  }
  $("btn-github").addEventListener("click", abrirGithub);

  $("btn-desconectar").addEventListener("click", () => {
    GitHub.esquecerToken && GitHub.esquecerToken();
    $("janela-github").close();
    desenhar();
  });

  let salvarDepoisDeConectar = false;
  $("form-github").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const valor = $("token-github").value.trim();
    if (!valor) return;
    GitHub.salvarToken(valor);
    $("erro-github").hidden = true;
    try {
      await GitHub.testar();
    } catch (e) {
      GitHub.esquecerToken();
      $("erro-github").textContent = "O token não conseguiu gravar no repositório (" + (e.detalhe || e.message) + "). Confira se ele tem acesso a este repositório com Contents: Read and write.";
      $("erro-github").hidden = false;
      return;
    }
    $("janela-github").close();
    desenhar();
    if (salvarDepoisDeConectar) { salvarDepoisDeConectar = false; salvar(); }
  });
  $("janela-github").addEventListener("close", () => {
    if (salvarDepoisDeConectar && !GitHub.temToken()) {
      salvarDepoisDeConectar = false;
      aviso("Sem o GitHub conectado, as alterações ficaram guardadas só neste navegador.");
    }
  });

  function gerarArquivo() {
    const limpo = {
      destaque: dados.destaque,
      categorias: dados.categorias.map((c) => ({ nome: c.nome, videos: c.videos.map((v) => ({ id: v.id, titulo: v.titulo })) }))
    };
    return "/*\n" +
      " * Conteúdo do site: destaque, categorias e vídeos.\n" +
      " * Este arquivo é regravado pelo botão \"Salvar\" do modo de edição.\n" +
      " * Pode ser editado à mão também: cada vídeo tem o \"id\" do YouTube (11 caracteres) e o \"titulo\".\n" +
      " * Título vazio (\"\") faz o site buscar o título no YouTube sozinho.\n" +
      " */\n" +
      "window.DADOS = " + JSON.stringify(limpo, null, 2) + ";\n";
  }

  async function salvar() {
    gravar(CHAVE_RASCUNHO, JSON.stringify(dados));
    if (!GitHub.temToken()) {
      salvarDepoisDeConectar = true;
      abrirGithub();
      return;
    }
    const botao = $("btn-salvar");
    botao.disabled = true;
    botao.textContent = "Salvando...";
    try {
      await GitHub.publicar([{ caminho: "data/videos.js", texto: gerarArquivo() }], "Atualização dos vídeos pelo site");
      apagar(CHAVE_RASCUNHO);
      alterado = false;
      aviso("Salvo no GitHub. A Vercel publica as mudanças em cerca de 1 minuto.", true);
    } catch (e) {
      aviso("Não foi possível salvar no GitHub (" + (e.detalhe || e.message) + "). As alterações continuam guardadas neste navegador.");
    } finally {
      botao.disabled = false;
      botao.textContent = "Salvar";
    }
  }
  $("btn-salvar").addEventListener("click", salvar);

  window.addEventListener("beforeunload", (ev) => {
    if (editando && alterado) { ev.preventDefault(); ev.returnValue = ""; }
  });

  // ---------- Início ----------
  if (ler(CHAVE_SESSAO, sessionStorage) === "1") editando = true;
  desenhar();
  completarTitulos();
})();
