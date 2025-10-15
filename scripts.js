// Chave para identificar os dados salvos pela aplicação no navegador
const STORAGE_KEY = 'prompt-storage';

// estado para carregar os prompts salvos e exibir
const state = {
  prompts: [],
  selectedId: null,
};

// Seletor centralizado de elementos usados pelo script
const elements = {
  promptTitle: document.getElementById('prompt-title'),
  promptContent: document.getElementById('prompt-content'),
  titleWrapper: document.getElementById('title-wrapper'),
  contentWrapper: document.getElementById('content-wrapper'),
  btnOpen: document.getElementById('btn-open'),
  btnCollapse: document.getElementById('btn-collapse'),
  app: document.querySelector('.app'),
  sidebar: document.querySelector('.sidebar'),
  btnSave: document.getElementById('btn-save'),
  btnCopy: document.getElementById('btn-copy'),
  list: document.getElementById('prompt-list'),
  searchInput: document.getElementById('search'),
  btnNew: document.getElementById('btn-new-prompt'),
};

function escapeHtml(str){
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function updateEditableWrapperState(element, wrapper) {
  if (!element || !wrapper) return;
  const hasText = String(element.textContent || '').trim().length > 0;
  wrapper.classList.toggle('is-empty', !hasText);
}

function updateAllEditableStates() {
  updateEditableWrapperState(elements.promptTitle, elements.titleWrapper);
  updateEditableWrapperState(elements.promptContent, elements.contentWrapper);
}

function attachAllEditableHandlers() {
  if (elements.promptTitle) elements.promptTitle.addEventListener('input', () => updateEditableWrapperState(elements.promptTitle, elements.titleWrapper));
  if (elements.promptContent) elements.promptContent.addEventListener('input', () => updateEditableWrapperState(elements.promptContent, elements.contentWrapper));
}

function openSidebar() {
  if (!elements.app) return;
  elements.app.classList.remove('sidebar-collapsed');
  // Em telas pequenas, sidebar pode usar a classe .open para transições
  if (elements.sidebar) elements.sidebar.classList.add('open');
}

function closeSidebar(){
  if (!elements.app) return;
  elements.app.classList.add('sidebar-collapsed');
  if (elements.sidebar) elements.sidebar.classList.remove('open');
}

function toggleSidebar(){
  if (!elements.app) return;
  const collapsed = elements.app.classList.contains('sidebar-collapsed');
  if (collapsed) openSidebar(); else closeSidebar();
}

function attachSidebarHandlers(){
  if (elements.btnOpen) elements.btnOpen.addEventListener('click', toggleSidebar);
  if (elements.btnCollapse) elements.btnCollapse.addEventListener('click', closeSidebar);
  // Nota: removido o comportamento de fechar ao clicar fora para manter a sidebar aberta.
}

function disableSearchAutocomplete(){
  const search = document.querySelector('.search-input');
  if(!search) return;
  search.setAttribute('autocomplete','off');
  search.setAttribute('spellcheck','false');
  search.setAttribute('autocorrect','off');
  search.setAttribute('autocapitalize','off');
  const dummy = document.createElement('input');
  dummy.type = 'text'; dummy.name = 'fake-autofill-input'; dummy.autocomplete = 'username'; dummy.tabIndex = -1;
  dummy.style.position = 'absolute'; dummy.style.left = '-9999px'; dummy.style.width = '1px'; dummy.style.height = '1px'; dummy.style.opacity = '0'; dummy.style.pointerEvents = 'none';
  const searchBox = document.querySelector('.search-box');
  if(searchBox && searchBox.parentNode) searchBox.parentNode.insertBefore(dummy, searchBox); else document.body.appendChild(dummy);
  search.addEventListener('focus', () => setTimeout(() => { try{ search.value = search.value;}catch(e){} search.style.background = 'transparent'; }, 10));
}

function persist(){
  try{ localStorage.setItem(STORAGE_KEY, JSON.stringify(state.prompts)); } catch(e){ console.error('Erro ao salvar no localStorage', e); }
}

function load(){
  try{ const storage = localStorage.getItem(STORAGE_KEY); state.prompts = storage ? JSON.parse(storage) : []; state.selectedId = null; } catch(e){ console.error('Erro ao carregar do localStorage', e); }
}

function createPromptListItem(prompt){
  const plain = String(prompt.content || '').replace(/<[^>]+>/g, '');
  const description = plain.length > 60 ? plain.slice(0,60) + '…' : plain;
  return `
    <li class="prompt-item" data-id="${prompt.id}">
      <div class="prompt-item-content">
        <div class="prompt-item-title">${escapeHtml(prompt.title || 'Sem título')}</div>
        <div class="prompt-item-description">${escapeHtml(description)}</div>
      </div>
      <button class="btn-icon" aria-label="Remover prompt" title="Remover">
        <img src="assets/remove.svg" alt="Remover" class="icon icon-trash">
      </button>
    </li>
  `;
}

function renderList(filterText = ''){
  const normalized = String(filterText || '').toLowerCase().trim();
  const items = state.prompts
    .filter(p => (p.title || '').toLowerCase().includes(normalized))
    .map(createPromptListItem)
    .join('');
  if (elements.list) elements.list.innerHTML = items || '<li style="opacity:.6;padding:8px 12px">Nenhum prompt encontrado</li>';
}

function attachListHandlers(){
  if (!elements.list) return;
  elements.list.addEventListener('click', (e) => {
    const btn = e.target.closest('.btn-icon');
    const item = e.target.closest('.prompt-item');
    if (!item) return;
    const id = item.dataset.id;
    if (btn){
      // remover
      state.prompts = state.prompts.filter(p => p.id !== id);
      if (state.selectedId === id) state.selectedId = null;
      persist(); renderList(elements.searchInput ? elements.searchInput.value : '');
      // garantir que a sidebar permaneça aberta após remover um item
      openSidebar();
      return;
    }
    // selecionar
    const found = state.prompts.find(p => p.id === id);
    if (found){ state.selectedId = id; if (elements.promptTitle) elements.promptTitle.textContent = found.title; if (elements.promptContent) elements.promptContent.innerHTML = found.content; updateAllEditableStates(); }
  });
}

function save(){
  const title = elements.promptTitle ? String(elements.promptTitle.textContent || '').trim() : '';
  const content = elements.promptContent ? String(elements.promptContent.innerHTML || '').trim() : '';
  const has = String(elements.promptContent ? elements.promptContent.textContent : '').trim().length > 0;
  if (!title && !has){ alert('Por favor, preencha o título ou o conteúdo do prompt antes de salvar.'); return; }
  if (state.selectedId){ const idx = state.prompts.findIndex(p => p.id === state.selectedId); if (idx > -1){ state.prompts[idx].title = title; state.prompts[idx].content = content; } }
  else { const newPrompt = { id: Date.now().toString(), title, content }; state.prompts.unshift(newPrompt); state.selectedId = newPrompt.id; }
  persist(); renderList(elements.searchInput ? elements.searchInput.value : '');
  // Após salvar um novo prompt, limpa os campos para permitir adicionar vários seguidos
  if (!state.selectedId) {
    // (se selectedId is falsy aqui significa que não definimos um id — mas por lógica acima, newPrompt define)
  }
  // Resetar seleção e limpar editor para permitir criar vários prompts sequenciais
  state.selectedId = null;
  if (elements.promptTitle) elements.promptTitle.textContent = '';
  if (elements.promptContent) elements.promptContent.innerHTML = '';
  updateAllEditableStates();
}

// Mostra uma notificação rápida (toast)
function showToast(message, timeout = 1500){
  // remove toast existente, se houver
  const existing = document.querySelector('.app-toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = 'app-toast';
  toast.textContent = message;
  document.body.appendChild(toast);

  // animação de desaparecimento após timeout
  setTimeout(() => {
    toast.classList.add('app-toast--hide');
    setTimeout(() => toast.remove(), 300);
  }, timeout);
}

// Copia título + conteúdo do prompt para a área de transferência
async function copyPrompt(){
  // Copia apenas o texto do conteúdo (sem o título)
  const content = elements.promptContent ? String(elements.promptContent.textContent || '').trim() : '';
  const text = content || '';

  if (!text) {
    showToast('Nada para copiar');
    return;
  }

  try{
    if (navigator.clipboard && navigator.clipboard.writeText){
      await navigator.clipboard.writeText(text);
    } else {
      // fallback
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed'; textarea.style.left = '-9999px';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      textarea.remove();
    }
    showToast('Copiado!');
  } catch(err){
    console.error('Erro ao copiar', err);
    showToast('Erro ao copiar');
  }
}

// Cria um novo prompt: limpa o editor e prepara para salvar um novo item
function newPrompt(){
  state.selectedId = null;
  if (elements.promptTitle) {
    elements.promptTitle.textContent = '';
    elements.promptTitle.focus();
  }
  if (elements.promptContent) {
    elements.promptContent.innerHTML = '';
  }
  updateAllEditableStates();
}

function init(){
  load(); renderList(); attachAllEditableHandlers(); attachSidebarHandlers(); attachListHandlers(); updateAllEditableStates(); disableSearchAutocomplete();
  if (elements.btnSave) elements.btnSave.addEventListener('click', save);
  if (elements.btnNew) elements.btnNew.addEventListener('click', newPrompt);
  if (elements.btnCopy) elements.btnCopy.addEventListener('click', copyPrompt);
  if (elements.searchInput) elements.searchInput.addEventListener('input', (e) => renderList(e.target.value));
}

init();
