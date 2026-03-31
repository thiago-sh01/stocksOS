let editandoId = null;
let filtro = "";
let acaoPendente = null;
let deletandoId = null;
let toastTimer = null;

function renderTabela() {
  const lista = readProdutos(filtro);
  const todos = carregarDados();
  const tbody = document.getElementById("tabela-body");
  const emptyEl = document.getElementById("empty-state");

  if (lista.length === 0) {
    tbody.innerHTML = "";
    emptyEl.style.display = "";
  } else {
    emptyEl.style.display = "none";
    tbody.innerHTML = lista
      .map(
        (p) => `
      <tr>
        <td>
          <div class="produto-name">${esc(p.nome)}</div>
          <div class="produto-id">#${String(p.id).padStart(4, "0")} · ${p.criadoEm}</div>
        </td>
        <td><span class="badge cat-${p.categoria}">${catLabel(p.categoria)}</span></td>
        <td class="mono">R$ ${parseFloat(p.preco).toFixed(2)}</td>
        <td class="mono ${p.quantidade <= 5 ? "stock-low" : "stock-ok"}">
          ${p.quantidade <= 5 ? "⚠ " : ""}${p.quantidade} un
        </td>
        <td>
          <div class="actions">
            <button class="btn-action btn-edit" onclick="editarProduto(${p.id})" title="Editar">✏️</button>
            <button class="btn-action btn-del"  onclick="abrirDialogDelete(${p.id})" title="Excluir">🗑️</button>
          </div>
        </td>
      </tr>
    `,
      )
      .join("");
  }

  atualizarStats(todos);
  atualizarStorageInfo(todos.length);
}

function atualizarStats(lista) {
  document.getElementById("stat-total").textContent = lista.length;
  document.getElementById("stat-estoque").textContent = lista.reduce(
    (s, p) => s + p.quantidade,
    0,
  );
  document.getElementById("stat-baixo").textContent = lista.filter(
    (p) => p.quantidade <= 5,
  ).length;
}

function catLabel(cat) {
  const labels = {
    eletronicos: "Eletrônicos",
    alimenticio: "Alimentício",
    vestuario: "Vestuário",
    limpeza: "Limpeza",
    outros: "Outros",
  };
  return labels[cat] || cat;
}

function esc(str) {
  return String(str).replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function salvar() {
  const nome = document.getElementById("f-nome").value.trim();
  const cat = document.getElementById("f-cat").value;
  const preco = document.getElementById("f-preco").value;
  const qtd = document.getElementById("f-qtd").value;
  const desc = document.getElementById("f-desc").value.trim();

  if (!nome || !cat || preco === "" || qtd === "") {
    showToast("⚠️ Preencha todos os campos obrigatórios", "error");
    return;
  }
  if (parseFloat(preco) < 0 || parseInt(qtd) < 0) {
    showToast("⚠️ Preço e quantidade não podem ser negativos", "error");
    return;
  }

  if (editandoId !== null) {
    updateProduto(editandoId, {
      nome,
      categoria: cat,
      preco: parseFloat(preco),
      quantidade: parseInt(qtd),
      descricao: desc,
    });
    showToast("✅ Produto atualizado e salvo!", "success");
    cancelarEdicao();
  } else {
    const p = createProduto(nome, cat, preco, qtd, desc);
    showToast(`✅ "${p.nome}" salvo no localStorage!`, "success");
    limparForm();
  }

  renderTabela();
}

function editarProduto(id) {
  const p = readProdutoById(id);
  if (!p) return;

  editandoId = id;

  document.getElementById("f-nome").value = p.nome;
  document.getElementById("f-cat").value = p.categoria;
  document.getElementById("f-preco").value = p.preco;
  document.getElementById("f-qtd").value = p.quantidade;
  document.getElementById("f-desc").value = p.descricao || "";

  document.getElementById("btn-salvar").textContent = "💾 Salvar Alterações";
  document.getElementById("btn-cancelar").style.display = "";
  document.getElementById("mode-badge").className = "mode-badge mode-edit";
  document.getElementById("mode-text").textContent =
    `Editando #${String(id).padStart(4, "0")}`;

  document.querySelector(".panel").scrollTo({ top: 0, behavior: "smooth" });
}

function cancelarEdicao() {
  editandoId = null;
  limparForm();
  document.getElementById("btn-salvar").textContent = "➕ Adicionar";
  document.getElementById("btn-cancelar").style.display = "none";
  document.getElementById("mode-badge").className = "mode-badge mode-create";
  document.getElementById("mode-text").textContent = "Novo Produto";
}

function limparForm() {
  ["f-nome", "f-cat", "f-preco", "f-qtd", "f-desc"].forEach((id) => {
    document.getElementById(id).value = "";
  });
}

function buscar(query) {
  filtro = query;
  renderTabela();
}

function abrirDialogDelete(id) {
  const p = readProdutoById(id);
  if (!p) return;

  deletandoId = id;
  acaoPendente = "delete-one";

  document.getElementById("dialog-icon").textContent = "🗑️";
  document.getElementById("dialog-title").textContent = "Excluir Produto?";
  document.getElementById("dialog-text").textContent =
    `Remover "${p.nome}" do estoque? Os dados serão apagados do localStorage.`;
  document.getElementById("dialog-confirm-btn").textContent = "Excluir";
  document.getElementById("overlay").classList.add("show");
}

function abrirDialogLimpar() {
  const lista = carregarDados();
  if (lista.length === 0) {
    showToast("ℹ️ Estoque já está vazio", "info");
    return;
  }

  acaoPendente = "delete-all";

  document.getElementById("dialog-icon").textContent = "⚠️";
  document.getElementById("dialog-title").textContent =
    "Limpar Todo o Estoque?";
  document.getElementById("dialog-text").textContent =
    `Isso vai remover todos os ${lista.length} produto(s) do localStorage permanentemente.`;
  document.getElementById("dialog-confirm-btn").textContent = "Limpar Tudo";
  document.getElementById("overlay").classList.add("show");
}

function fecharDialog() {
  acaoPendente = null;
  deletandoId = null;
  document.getElementById("overlay").classList.remove("show");
}

function confirmarAcao() {
  if (acaoPendente === "delete-one" && deletandoId !== null) {
    const p = readProdutoById(deletandoId);
    const nome = p?.nome || "Produto";
    deleteProduto(deletandoId);
    if (editandoId === deletandoId) cancelarEdicao();
    showToast(`🗑️ "${nome}" removido do localStorage`, "info");
  } else if (acaoPendente === "delete-all") {
    deleteAllProdutos();
    if (editandoId !== null) cancelarEdicao();
    showToast("🗑️ Estoque limpo — localStorage zerado", "info");
  }

  fecharDialog();
  renderTabela();
}

function showToast(msg, type = "success") {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.className = `toast toast-${type} show`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 3500);
}

renderTabela();
