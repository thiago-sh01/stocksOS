const STORAGE_KEY = 'stockos_produtos';
const COUNTER_KEY = 'stockos_counter';

function carregarDados() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function salvarDados(lista) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lista));
    atualizarStorageInfo(lista.length);
  } catch {
    showToast('⚠️ Erro ao salvar no localStorage', 'error');
  }
}

function getCounter() {
  return parseInt(localStorage.getItem(COUNTER_KEY) || '1', 10);
}

function atualizarStorageInfo(total) {
  try {
    const bytes = new Blob([localStorage.getItem(STORAGE_KEY) || '']).size;
    const kb = (bytes / 1024).toFixed(1);
    document.getElementById('storage-info').textContent =
      `localStorage · ${total} registro${total !== 1 ? 's' : ''} · ${kb} KB`;
  } catch {
    document.getElementById('storage-info').textContent = `localStorage · ${total} registros`;
  }
}

function createProduto(nome, categoria, preco, quantidade, descricao) {
  const lista = carregarDados();
  const id    = getCounter();

  localStorage.setItem(COUNTER_KEY, String(id + 1));

  const produto = {
    id,
    nome,
    categoria,
    preco:      parseFloat(preco),
    quantidade: parseInt(quantidade),
    descricao,
    criadoEm: new Date().toLocaleDateString('pt-BR')
  };

  lista.push(produto);
  salvarDados(lista);
  return produto;
}

function readProdutos(query = '') {
  const lista = carregarDados();
  if (!query) return lista;
  const q = query.toLowerCase();
  return lista.filter(p =>
    p.nome.toLowerCase().includes(q) ||
    p.categoria.toLowerCase().includes(q) ||
    (p.descricao || '').toLowerCase().includes(q)
  );
}

function readProdutoById(id) {
  return carregarDados().find(p => p.id === id) || null;
}

function updateProduto(id, dados) {
  const lista = carregarDados();
  const idx   = lista.findIndex(p => p.id === id);
  if (idx === -1) return null;
  lista[idx] = { ...lista[idx], ...dados };
  salvarDados(lista);
  return lista[idx];
}

function deleteProduto(id) {
  const lista = carregarDados();
  const idx   = lista.findIndex(p => p.id === id);
  if (idx === -1) return false;
  lista.splice(idx, 1);
  salvarDados(lista);
  return true;
}

function deleteAllProdutos() {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(COUNTER_KEY);
  atualizarStorageInfo(0);
}
