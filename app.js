/* ============================================================
   KANAWASOFT SCHOOL — Sistema de Gestão Escolar SaaS
   Todos os módulos num único ficheiro app.js
   ============================================================ */

/* ---------- ESTADO DA APLICAÇÃO (dados carregados pela API) ---------- */
const DB = {
  escola: { nome: '', nif: '', endereco: '' },
  user: null, tenantId: null, academicYearId: null, anoLectivo: '—',
  alunos: [], professores: [], turmas: [], notas: [], propinas: [], facturas: [],
  preInscricoes: [], sumarios: [], faltas: [], ocorrencias: [], funcionarios: [],
  materiais: [], livros: [], rotas: [], logs: [], classesRaw: [], subjectsRaw: [], assessments: [], grades: [], currencyCode: 'AOA'
};
/* ---------- UTILITÁRIOS ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const fmtKz = (v) => new Intl.NumberFormat('pt-AO', { style: 'currency', currency: 'AOA', maximumFractionDigits: 0 }).format(v || 0).replace('AOA', 'Kz');
const toast = (msg, type = '') => {
  const t = $('#toast');
  t.textContent = msg;
  t.className = `toast ${type}`;
  t.classList.remove('hidden');
  clearTimeout(t._t);
  t._t = setTimeout(() => t.classList.add('hidden'), 2800);
};
const openModal = (title, html) => {
  $('#modal-title').textContent = title;
  $('#modal-body').innerHTML = html;
  $('#modal').classList.remove('hidden');
};
const closeModal = () => $('#modal').classList.add('hidden');
const alunoById = (id) => DB.alunos.find(a => a.id === id);

/* ---------- NAVEGAÇÃO ---------- */
const NAV = [
  { group: 'Principal' },
  { id: 'dashboard', label: 'Dashboard', icon: '📊' },
  { group: 'Secretaria' },
  { id: 'preinscricoes', label: 'Pré-inscrições', icon: '📝' },
  { id: 'alunos', label: 'Alunos', icon: '👨‍🎓' },
  { id: 'encarregados', label: 'Encarregados', icon: '👪' },
  { group: 'Académico' },
  { id: 'turmas', label: 'Turmas', icon: '🏫' },
  { id: 'professores', label: 'Professores', icon: '👨‍🏫' },
  { id: 'horarios', label: 'Horários', icon: '🕒' },
  { group: 'Pedagógico' },
  { id: 'notas', label: 'Lançamento de Notas', icon: '✍️' },
  { id: 'pautas', label: 'Pautas & Boletins', icon: '📄' },
  { id: 'assiduidade', label: 'Assiduidade', icon: '✅' },
  { id: 'sumarios', label: 'Sumários', icon: '📚' },
  { id: 'ocorrencias', label: 'Ocorrências', icon: '⚠️' },
  { group: 'Financeiro' },
  { id: 'propinas', label: 'Propinas', icon: '💳' },
  { id: 'tesouraria', label: 'Tesouraria & Caixa', icon: '🏦' },
  { id: 'facturacao', label: 'Facturação AGT', icon: '🧾' },
  { id: 'bolsas', label: 'Bolsas & Descontos', icon: '🎁' },
  { group: 'Portal' },
  { id: 'portal', label: 'Portal do Encarregado', icon: '📱' },
  { group: 'RH' },
  { id: 'funcionarios', label: 'Funcionários', icon: '👥' },
  { id: 'salarios', label: 'Salários & IRT', icon: '💰' },
  { group: 'Serviços' },
  { id: 'loja', label: 'Loja & Stock', icon: '🛒' },
  { id: 'biblioteca', label: 'Biblioteca', icon: '📖' },
  { id: 'transporte', label: 'Transporte', icon: '🚌' },
  { group: 'Administração' },
  { id: 'config', label: 'Configurações', icon: '⚙️' },
  { id: 'logs', label: 'Auditoria & Logs', icon: '🔍' },
  { id: 'saas', label: 'Painel SaaS', icon: '☁️' },
];

const PERMISSOES = {
  admin: NAV.filter(n => n.id).map(n => n.id),
  secretaria: ['dashboard','preinscricoes','alunos','encarregados','turmas','config'],
  tesouraria: ['dashboard','propinas','tesouraria','facturacao','bolsas','logs'],
  professor: ['dashboard','turmas','notas','pautas','assiduidade','sumarios','ocorrencias'],
  encarregado: ['dashboard','portal'],
};

function renderNav() {
  const perms = PERMISSOES[DB.user.role] || [];
  $('#main-nav').innerHTML = NAV.map(item => {
    if (item.group) return `<div class="nav-group-title">${item.group}</div>`;
    if (!perms.includes(item.id)) return '';
    return `<div class="nav-item" data-page="${item.id}"><span class="ico">${item.icon}</span> ${item.label}</div>`;
  }).join('');
  $$('.nav-item').forEach(el => el.addEventListener('click', () => navigate(el.dataset.page)));
}

/* ---------- ROUTER ---------- */
const PAGES = {}; // preenchido após definição de cada módulo

let currentPage = 'dashboard';
function navigate(page) {
  if (!PAGES[page]) return;
  currentPage = page;
  $$('.nav-item').forEach(el => el.classList.toggle('active', el.dataset.page === page));
  const meta = NAV.find(n => n.id === page);
  $('#page-title').textContent = meta.label;
  $('#page-subtitle').textContent = meta.subtitle || '';
  PAGES[page]();
}

/* ============================================================
   MÓDULO 1 — DASHBOARD
   ============================================================ */
PAGES.dashboard = () => {
  const alunosActivos = DB.alunos.filter(a => a.estado === 'Activo').length;
  const receitaPrev = DB.propinas.reduce((s, p) => s + p.valor, 0) * 12;
  const receitaArrec = DB.propinas.filter(p => p.estado === 'Pago').reduce((s, p) => s + p.valor, 0);
  const inadimpl = DB.alunos.filter(a => a.propinasEmAtraso > 0).length;
  const media = DB.alunos.length ? (DB.alunos.reduce((s, a) => s + (Number(a.media) || 0), 0) / DB.alunos.length).toFixed(1) : '—';
  const totalTurmas = DB.turmas.length;
  const capacidadeTotal = DB.turmas.reduce((s, t) => s + (Number(t.capacidade) || 0), 0);
  const ocupacao = capacidadeTotal ? Math.round(DB.turmas.reduce((s, t) => s + (Number(t.ocupacao) || 0), 0) / capacidadeTotal * 100) : 0;

  $('#content').innerHTML = `
    <div class="grid grid-4">
      ${kpi('Alunos Activos', alunosActivos, '+12 vs 2024/25', 'icon-blue', '👨‍🎓', 'up')}
      ${kpi('Receita Arrecadada', fmtKz(receitaArrec), 'Este mês', 'icon-green', '💵', 'up')}
      ${kpi('Inadimplentes', inadimpl, 'Alunos com atraso', 'icon-red', '⚠️', 'down')}
      ${kpi('Média Geral', media, 'Escala 0–20', 'icon-purple', '📈', 'up')}
    </div>

    <div class="grid grid-2" style="margin-top:16px">
      <div class="card">
        <div class="card-title">Receita Prevista vs Arrecadada (mensal)</div>
        <div class="card-value sm">${fmtKz(receitaArrec)} <span style="font-size:13px;color:#6b7280">/ ${fmtKz(receitaPrev/12)}</span></div>
        <div class="progress green" style="margin-top:10px"><div style="width:${Math.min(100, receitaArrec / (receitaPrev/12) * 100)}%"></div></div>
        <div class="hint">Taxa de cobrança: ${(receitaPrev ? Math.round(receitaArrec/(receitaPrev/12)*100) : 0)}%</div>
        <div class="stat-row"><span>Entradas de caixa hoje</span><strong>${fmtKz(32500)}</strong></div>
        <div class="stat-row"><span>Propinas em atraso</span><strong style="color:var(--danger)">${fmtKz(90000)}</strong></div>
      </div>

      <div class="card">
        <div class="card-title">Ocupação de Turmas</div>
        <div class="card-value sm">${ocupacao}%</div>
        <div class="progress orange" style="margin-top:10px"><div style="width:${ocupacao}%"></div></div>
        <div style="margin-top:12px">
          ${DB.turmas.map(t => `
            <div class="stat-row"><span>${t.nome} — ${t.turno}</span><strong>${t.ocupacao}/${t.capacidade}</strong></div>
          `).join('')}
        </div>
      </div>
    </div>

    <div class="section-title">Agenda & Alertas <div class="line"></div></div>
    <div class="grid grid-3">
      <div class="card">
        <div class="card-title">📅 Próximos eventos</div>
        <div class="stat-row"><span>Conselho de notas</span><strong>15 Fev</strong></div>
        <div class="stat-row"><span>Limite pagamento propinas</span><strong>10 Fev</strong></div>
        <div class="stat-row"><span>Reunião de pais (10ª A)</span><strong>18 Fev</strong></div>
      </div>
      <div class="card">
        <div class="card-title">🎂 Aniversariantes do dia</div>
        <div class="stat-row"><span>Carla José Kiala (11ª B)</span><strong>🎉</strong></div>
        <div class="stat-row"><span>David Mateus (9ª C)</span><strong>🎉</strong></div>
      </div>
      <div class="card">
        <div class="card-title">🚨 Alertas pedagógicos</div>
        <div class="stat-row"><span>Alunos com excesso de faltas</span><strong style="color:var(--danger)">3</strong></div>
        <div class="stat-row"><span>Médias abaixo de 10</span><strong style="color:var(--danger)">1</strong></div>
        <div class="stat-row"><span>Pautas pendentes</span><strong>2</strong></div>
      </div>
    </div>
  `;
};

function kpi(title, value, sub, iconClass, icon, trend) {
  return `
    <div class="card kpi">
      <div>
        <div class="card-title">${title}</div>
        <div class="card-value">${value}</div>
        <div class="card-trend ${trend === 'up' ? 'trend-up' : 'trend-down'}">${sub}</div>
      </div>
      <div class="kpi-icon ${iconClass}">${icon}</div>
    </div>`;
}

/* ============================================================
   MÓDULO 2 — PRÉ-INSCRIÇÕES
   ============================================================ */
PAGES.preinscricoes = () => {
  $('#content').innerHTML = `
    <div class="toolbar">
      <input type="search" id="search-pi" placeholder="🔍 Pesquisar candidato...">
      <button class="btn primary" onclick="novaPreInscricao()">+ Nova Pré-inscrição</button>
    </div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>#</th><th>Candidato</th><th>Classe</th><th>Data</th><th>Estado</th><th>Acções</th></tr></thead>
        <tbody>
          ${DB.preInscricoes.map(p => `
            <tr>
              <td>${p.id}</td>
              <td>${p.nome}</td>
              <td>${p.classe}</td>
              <td>${p.data}</td>
              <td><span class="tag ${p.estado === 'Admitido' ? 'tag-success' : p.estado === 'Em análise' ? 'tag-warning' : 'tag-info'}">${p.estado}</span></td>
              <td>
                <button class="btn sm" onclick="alterarEstadoPI(${p.id})">Alterar Estado</button>
              </td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>
  `;
  $('#search-pi').addEventListener('input', e => {
    const q = e.target.value.toLowerCase();
    $$('tbody tr').forEach(tr => tr.style.display = tr.textContent.toLowerCase().includes(q) ? '' : 'none');
  });
};

window.novaPreInscricao = () => {
  openModal('Nova Pré-inscrição', `
    <div class="form-grid">
      <label>Nome completo<input id="pi-nome"></label>
      <label>Classe pretendida
        <select id="pi-classe">
          <option>7ª</option><option>8ª</option><option>9ª</option><option>10ª</option><option>11ª</option><option>12ª</option>
        </select>
      </label>
      <label>Encarregado<input id="pi-enc"></label>
      <label>Telefone<input id="pi-tel"></label>
    </div>
    <div style="margin-top:16px;text-align:right">
      <button class="btn" onclick="closeModal()">Cancelar</button>
      <button class="btn primary" onclick="guardarPI()">Guardar</button>
    </div>
  `);
};
window.guardarPI = () => toast('O módulo de pré-inscrições ainda precisa da tabela admission_applications no Supabase. Nenhum dado foi guardado localmente.', 'danger');
window.alterarEstadoPI = () => toast('A alteração de pré-inscrições fica bloqueada até a tabela oficial ser criada no Supabase.', 'danger');

/* ============================================================
   MÓDULO 3 — ALUNOS
   ============================================================ */
PAGES.alunos = () => {
  $('#content').innerHTML = `
    <div class="toolbar">
      <input type="search" id="search-al" placeholder="🔍 Pesquisar aluno...">
      <div>
        <button class="btn" onclick="matricularAluno()">+ Matricular Aluno</button>
        <button class="btn" onclick="gerarContrato()">📄 Contrato</button>
      </div>
    </div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>#</th><th>Nome</th><th>Classe/Turma</th><th>Turno</th><th>Encarregado</th><th>NIF</th><th>Média</th><th>Estado</th><th>Acções</th></tr></thead>
        <tbody>
          ${DB.alunos.map(a => `
            <tr>
              <td>${a.id}</td>
              <td>${a.nome}</td>
              <td>${a.classe} ${a.turma}</td>
              <td>${a.turno}</td>
              <td>${a.encarregado}</td>
              <td>${a.nif}</td>
              <td>${a.media.toFixed(1)}</td>
              <td><span class="tag ${a.estado === 'Activo' ? 'tag-success' : a.estado === 'Suspenso' ? 'tag-danger' : 'tag-muted'}">${a.estado}</span></td>
              <td><button class="btn sm" onclick="verAluno(${a.id})">Perfil</button></td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>
  `;
  $('#search-al').addEventListener('input', e => {
    const q = e.target.value.toLowerCase();
    $$('tbody tr').forEach(tr => tr.style.display = tr.textContent.toLowerCase().includes(q) ? '' : 'none');
  });
};

window.verAluno = (id) => {
  const a = alunoById(id);
  const notas = DB.notas.filter(n => n.alunoId === id);
  const propinas = DB.propinas.filter(p => p.alunoId === id);
  openModal(`Perfil — ${a.nome}`, `
    <div class="stat-row"><span>Classe/Turma</span><strong>${a.classe} ${a.turma}</strong></div>
    <div class="stat-row"><span>Turno</span><strong>${a.turno}</strong></div>
    <div class="stat-row"><span>Encarregado</span><strong>${a.encarregado}</strong></div>
    <div class="stat-row"><span>NIF</span><strong>${a.nif}</strong></div>
    <div class="stat-row"><span>Média Geral</span><strong>${a.media.toFixed(1)}</strong></div>
    <div class="stat-row"><span>Propinas em atraso</span><strong style="color:${a.propinasEmAtraso?'var(--danger)':'var(--success)'}">${a.propinasEmAtraso}</strong></div>

    <div class="section-title">Notas</div>
    ${notas.length ? notas.map(n => `
      <div class="stat-row"><span>${n.disciplina}</span><strong>MAC ${n.mac} · NPP ${n.npp} · NPT ${n.npt} → MT ${((n.mac + n.npp + n.npt)/3).toFixed(1)}</strong></div>
    `).join('') : '<div class="hint">Sem notas lançadas.</div>'}

    <div class="section-title">Propinas</div>
    ${propinas.length ? propinas.map(p => `
      <div class="stat-row"><span>${p.mes}</span><strong>${fmtKz(p.valor)} · ${p.estado}</strong></div>
    `).join('') : '<div class="hint">Sem propinas registadas.</div>'}
  `);
};

window.matricularAluno = () => {
  openModal('Matricular Novo Aluno', `
    <div class="form-grid">
      <label>Nome completo<input id="al-nome"></label>
      <label>Classe
        <select id="al-classe">${['7ª','8ª','9ª','10ª','11ª','12ª'].map(c => `<option>${c}</option>`).join('')}</select>
      </label>
      <label>Turma
        <select id="al-turma">${['A','B','C'].map(c => `<option>${c}</option>`).join('')}</select>
      </label>
      <label>Turno
        <select id="al-turno"><option>Manhã</option><option>Tarde</option><option>Noite</option></select>
      </label>
      <label>Encarregado<input id="al-enc"></label>
      <label>NIF do encarregado<input id="al-nif"></label>
    </div>
    <div style="margin-top:16px;text-align:right">
      <button class="btn" onclick="closeModal()">Cancelar</button>
      <button class="btn primary" onclick="guardarAluno()">Matricular</button>
    </div>
  `);
};
window.guardarAluno = async () => {
  const nome = $('#al-nome').value.trim();
  if (!nome) return toast('Nome obrigatório', 'danger');
  if (!DB.tenantId) return toast('Sessão da instituição inválida.', 'danger');
  const grade = $('#al-classe').value;
  const section = $('#al-turma').value;
  const className = grade + ' ' + section;
  const classRow = DB.classesRaw.find(x => x.name === className || x.grade_level === grade);
  try {
    const inserted = await KanawaAPI.insert('students', {
      tenant_id: DB.tenantId,
      student_number: 'ALU-' + Date.now(),
      full_name: nome,
      status: 'active'
    });
    const student = Array.isArray(inserted) ? inserted[0] : inserted;
    if (!student || !student.id) throw new Error('O Supabase não devolveu o aluno criado.');
    if (DB.academicYearId) {
      await KanawaAPI.insert('enrollments', {
        tenant_id: DB.tenantId, student_id: student.id,
        class_id: classRow ? classRow.id : null,
        academic_year_id: DB.academicYearId,
        enrolled_on: new Date().toISOString().slice(0,10), status: 'active'
      });
    }
    const guardianName = $('#al-enc').value.trim();
    if (guardianName) {
      const guardianResult = await KanawaAPI.insert('guardians', {
        tenant_id: DB.tenantId, full_name: guardianName,
        tax_number: $('#al-nif').value.trim() || null
      });
      const guardian = Array.isArray(guardianResult) ? guardianResult[0] : guardianResult;
      if (guardian && guardian.id) {
        await KanawaAPI.insert('student_guardians', {
          tenant_id: DB.tenantId, student_id: student.id, guardian_id: guardian.id,
          relationship: 'Encarregado de educação', is_primary: true
        });
      }
    }
    DB.alunos.push(Object.assign({}, student, {
      nome: student.full_name, nif: '', classe: grade, turma: section,
      turno: $('#al-turno').value, encarregado: guardianName,
      estado: 'Activo', propinasEmAtraso: 0, media: 0
    }));
    closeModal(); toast('Aluno gravado no Supabase.', 'success'); PAGES.alunos();
  } catch (error) { toast(error.message || 'Não foi possível gravar o aluno.', 'danger'); }
};

window.gerarContrato = () => toast('Contrato PDF gerado (simulação)', 'success');

/* ============================================================
   MÓDULO 4 — ENCARREGADOS
   ============================================================ */
PAGES.encarregados = () => {
  const encs = [...new Set(DB.alunos.map(a => a.encarregado))];
  $('#content').innerHTML = `
    <div class="section-title">Encarregados de Educação <div class="line"></div></div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>Encarregado</th><th>NIF</th><th>Educandos</th><th>Acções</th></tr></thead>
        <tbody>
          ${encs.map(e => {
            const filhos = DB.alunos.filter(a => a.encarregado === e);
            return `<tr>
              <td>${e}</td>
              <td>${filhos[0].nif}</td>
              <td>${filhos.map(f => `${f.nome} (${f.classe} ${f.turma})`).join('<br>')}</td>
              <td><button class="btn sm" onclick="toast('Contacto: (simulação)', 'success')">Contactar</button></td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
};

/* ============================================================
   MÓDULO 5 — TURMAS
   ============================================================ */
PAGES.turmas = () => {
  $('#content').innerHTML = `
    <div class="grid grid-2">
      ${DB.turmas.map(t => `
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <div>
              <div class="card-value sm">${t.nome}</div>
              <div class="hint">${t.turno} · ${t.sala}</div>
            </div>
            <span class="tag tag-info">${t.ocupacao}/${t.capacidade}</span>
          </div>
          <div class="progress" style="margin-top:12px"><div style="width:${t.ocupacao/t.capacidade*100}%"></div></div>
          <div class="stat-row" style="margin-top:12px"><span>Director de Turma</span><strong>${t.director}</strong></div>
        </div>
      `).join('')}
    </div>
  `;
};

/* ============================================================
   MÓDULO 6 — PROFESSORES
   ============================================================ */
PAGES.professores = () => {
  $('#content').innerHTML = `
    <div class="toolbar"><span>Corpo docente — ${DB.professores.length} professores</span>
      <button class="btn primary" onclick="toast('Formulário de cadastro (simulação)')">+ Novo Professor</button>
    </div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>Nome</th><th>Disciplina</th><th>Carga Semanal</th><th>Telefone</th><th>Acções</th></tr></thead>
        <tbody>
          ${DB.professores.map(p => `
            <tr><td>${p.nome}</td><td>${p.disciplina}</td><td>${p.carga}h</td><td>${p.telefone}</td>
              <td><button class="btn sm" onclick="toast('Perfil do professor')">Ver Perfil</button></td></tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
};

/* ============================================================
   MÓDULO 7 — HORÁRIOS
   ============================================================ */
PAGES.horarios = () => {
  const dias = ['Segunda','Terça','Quarta','Quinta','Sexta'];
  const tempos = ['07:30–08:20','08:20–09:10','09:10–10:00','10:20–11:10','11:10–12:00'];
  const disciplinas = ['Matemática','Português','Física','Biologia','História','Química','Inglês','Ed. Física'];
  $('#content').innerHTML = `
    <div class="toolbar">
      <span>Grelha de Horários — Turma 10ª A</span>
      <button class="btn primary" onclick="toast('Nova grelha criada')">+ Novo Horário</button>
    </div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>Hora</th>${dias.map(d => `<th>${d}</th>`).join('')}</tr></thead>
        <tbody>
          ${tempos.map((t, i) => `
            <tr><td><strong>${t}</strong></td>
              ${dias.map((_, j) => `<td>${disciplinas[(i + j) % disciplinas.length]}</td>`).join('')}
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
};

/* ============================================================
   MÓDULO 8 — LANÇAMENTO DE NOTAS
   ============================================================ */
PAGES.notas = () => {
  $('#content').innerHTML = `
    <div class="toolbar">
      <div style="display:flex;gap:10px">
        <select id="nt-turma">${DB.turmas.map(t => `<option>${t.nome}</option>`).join('')}</select>
        <select id="nt-disc">${DB.subjectsRaw.map(p => `<option>${p.name}</option>`).join('')}</select>
      </div>
      <button class="btn success" onclick="toast('Notas submetidas para validação', 'success')">✔ Submeter Notas</button>
    </div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>Aluno</th><th>MAC</th><th>NPP</th><th>NPT</th><th>Média Trimestral</th><th>Acção</th></tr></thead>
        <tbody>
          ${DB.alunos.filter(a => a.estado === 'Activo').map(a => {
            const n = DB.notas.find(x => x.alunoId === a.id);
            const mt = n ? ((n.mac + n.npp + n.npt) / 3).toFixed(1) : '—';
            return `<tr>
              <td>${a.nome}</td>
              <td><input class="form-grid" style="width:60px;padding:4px 6px;margin:0" value="${n?.mac ?? ''}" data-a="${a.id}" data-f="mac"></td>
              <td><input style="width:60px;padding:4px 6px;margin:0" value="${n?.npp ?? ''}" data-a="${a.id}" data-f="npp"></td>
              <td><input style="width:60px;padding:4px 6px;margin:0" value="${n?.npt ?? ''}" data-a="${a.id}" data-f="npt"></td>
              <td><strong>${mt}</strong></td>
              <td><button class="btn sm" onclick="guardarNota(${a.id})">Guardar</button></td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>
    <div class="hint" style="margin-top:10px">Fórmula MED: Média = (MAC + NPP + NPT) / 3</div>
  `;
};
window.guardarNota = async (alunoId) => {
  const className = $('#nt-turma')?.value || '';
  const subjectName = $('#nt-disc')?.value || '';
  const classRow = DB.classesRaw.find(x => x.name === className);
  const subjectRow = DB.subjectsRaw.find(x => x.name === subjectName);
  if (!classRow || !subjectRow) return toast('Crie primeiro a turma e a disciplina no cadastro académico.', 'danger');
  const inputs = $$('input[data-a="' + alunoId + '"]');
  const vals = {};
  inputs.forEach(i => vals[i.dataset.f] = Math.max(0, Math.min(20, parseFloat(i.value) || 0)));
  try {
    for (const field of ['mac','npp','npt']) {
      let assessment = DB.assessments.find(x => x.class_id === classRow.id && x.subject_id === subjectRow.id && String(x.title || '').toLowerCase().startsWith(field.toUpperCase().toLowerCase()));
      if (!assessment) {
        const made = await KanawaAPI.insert('assessments', {
          tenant_id: DB.tenantId, class_id: classRow.id, subject_id: subjectRow.id,
          title: field.toUpperCase(), assessment_type: 'continuous',
          assessment_date: new Date().toISOString().slice(0,10), max_score: 20
        });
        assessment = Array.isArray(made) ? made[0] : made;
        DB.assessments.push(assessment);
      }
      const existing = DB.grades.find(x => x.student_id === alunoId && x.assessment_id === assessment.id);
      if (existing) {
        const changed = await KanawaAPI.update('grades', existing.id, {score: vals[field]});
        Object.assign(existing, Array.isArray(changed) ? changed[0] : changed);
      } else {
        const made = await KanawaAPI.insert('grades', {
          tenant_id: DB.tenantId, assessment_id: assessment.id,
          student_id: alunoId, score: vals[field], entered_by: DB.user.id
        });
        const row = Array.isArray(made) ? made[0] : made;
        DB.grades.push(row);
      }
    }
    const view = DB.notas.find(x => x.alunoId === alunoId) || {alunoId,mac:0,npp:0,npt:0};
    Object.assign(view, vals);
    if (!DB.notas.includes(view)) DB.notas.push(view);
    toast('Notas guardadas no Supabase.', 'success'); PAGES.notas();
  } catch (error) { toast(error.message || 'Não foi possível guardar as notas.', 'danger'); }
};

/* ============================================================
   MÓDULO 9 — PAUTAS
   ============================================================ */
PAGES.pautas = () => {
  $('#content').innerHTML = `
    <div class="toolbar">
      <div style="display:flex;gap:10px">
        <select><option>10ª A</option><option>10ª B</option><option>11ª B</option></select>
        <select><option>1º Trimestre</option><option>2º Trimestre</option><option>3º Trimestre</option></select>
      </div>
      <button class="btn primary" onclick="toast('PDF da pauta gerado', 'success')">📄 Exportar Pauta PDF</button>
    </div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>Aluno</th><th>Matemática</th><th>Português</th><th>Física</th><th>Média</th><th>Resultado</th></tr></thead>
        <tbody>
          ${DB.alunos.filter(a => a.estado === 'Activo').map(a => {
            const m = DB.notas.find(n => n.alunoId === a.id && n.disciplina === 'Matemática');
            const p = DB.notas.find(n => n.alunoId === a.id && n.disciplina === 'Português');
            const mtM = m ? ((m.mac+m.npp+m.npt)/3) : null;
            const mtP = p ? ((p.mac+p.npp+p.npt)/3) : null;
            const media = (mtM !== null && mtP !== null) ? ((mtM+mtP)/2).toFixed(1) : a.media.toFixed(1);
            const passou = parseFloat(media) >= 10;
            return `<tr>
              <td>${a.nome}</td>
              <td>${mtM !== null ? mtM.toFixed(1) : '—'}</td>
              <td>${mtP !== null ? mtP.toFixed(1) : '—'}</td>
              <td>—</td>
              <td><strong>${media}</strong></td>
              <td><span class="tag ${passou ? 'tag-success' : 'tag-danger'}">${passou ? 'Aprovado' : 'Reprovado'}</span></td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>
    <div class="hint" style="margin-top:10px">Termo de frequência e boletim individual disponíveis por aluno.</div>
  `;
};

/* ============================================================
   MÓDULO 10 — ASSIDUIDADE
   ============================================================ */
PAGES.assiduidade = () => {
  $('#content').innerHTML = `
    <div class="toolbar">
      <span>Chamada Digital — ${new Date().toLocaleDateString('pt-AO')}</span>
      <button class="btn success" onclick="toast('Chamada submetida. SMS enviados aos encarregados das faltas.', 'success')">✔ Encerrar Chamada</button>
    </div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>Aluno</th><th>Presente</th><th>Falta</th><th>Justificada</th></tr></thead>
        <tbody>
          ${DB.alunos.filter(a => a.estado === 'Activo').map(a => `
            <tr>
              <td>${a.nome}</td>
              <td><input type="radio" name="pres-${a.id}" checked></td>
              <td><input type="radio" name="pres-${a.id}"></td>
              <td><input type="radio" name="pres-${a.id}"></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
    <div class="section-title">Faltas registadas recentemente <div class="line"></div></div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>Aluno</th><th>Data</th><th>Disciplina</th><th>Estado</th></tr></thead>
        <tbody>
          ${DB.faltas.map(f => {
            const a = alunoById(f.alunoId);
            return `<tr><td>${a?.nome}</td><td>${f.data}</td><td>${f.disciplina}</td>
              <td><span class="tag ${f.justificada?'tag-warning':'tag-danger'}">${f.justificada?'Justificada':'Injustificada'}</span></td></tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
};

/* ============================================================
   MÓDULO 11 — SUMÁRIOS
   ============================================================ */
PAGES.sumarios = () => {
  $('#content').innerHTML = `
    <div class="toolbar">
      <span>Sumários e Planos de Aula</span>
      <button class="btn primary" onclick="novoSumario()">+ Novo Sumário</button>
    </div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>Data</th><th>Turma</th><th>Disciplina</th><th>Conteúdo</th></tr></thead>
        <tbody>
          ${DB.sumarios.map(s => `<tr><td>${s.data}</td><td>${s.turma}</td><td>${s.disciplina}</td><td>${s.conteudo}</td></tr>`).join('')}
        </tbody>
      </table>
    </div>
  `;
};
window.novoSumario = () => {
  openModal('Novo Sumário', `
    <div class="form-grid">
      <label>Turma<input id="sm-turma" value="10ª A"></label>
      <label>Disciplina<input id="sm-disc" value="Matemática"></label>
      <label style="grid-column:1/-1">Conteúdo<textarea id="sm-cont" rows="3"></textarea></label>
    </div>
    <div style="margin-top:16px;text-align:right">
      <button class="btn" onclick="closeModal()">Cancelar</button>
      <button class="btn primary" onclick="guardarSumario()">Guardar</button>
    </div>
  `);
};
window.guardarSumario = async () => {
  const classRow = DB.classesRaw.find(x => x.name === $('#sm-turma').value);
  const subjectRow = DB.subjectsRaw.find(x => x.name === $('#sm-disc').value);
  const topic = $('#sm-cont').value.trim();
  if (!DB.academicYearId || !classRow || !subjectRow || !topic) {
    return toast('Seleccione uma turma, disciplina e ano lectivo activos e indique o conteúdo.', 'danger');
  }
  try {
    const result = await KanawaAPI.insert('lesson_summaries', {
      tenant_id: DB.tenantId, academic_year_id: DB.academicYearId,
      class_id: classRow.id, subject_id: subjectRow.id,
      lesson_date: new Date().toISOString().slice(0,10),
      topic, created_by: DB.user.id, status: 'draft'
    });
    const row = Array.isArray(result) ? result[0] : result;
    DB.sumarios.unshift(Object.assign({}, row, {turma:classRow.name,disciplina:subjectRow.name,data:row.lesson_date,conteudo:row.topic}));
    closeModal(); toast('Sumário gravado no Supabase.', 'success'); PAGES.sumarios();
  } catch (error) { toast(error.message || 'Não foi possível gravar o sumário.', 'danger'); }
};

/* ============================================================
   MÓDULO 12 — OCORRÊNCIAS
   ============================================================ */
PAGES.ocorrencias = () => {
  $('#content').innerHTML = `
    <div class="toolbar">
      <span>Ocorrências Disciplinares</span>
      <button class="btn primary" onclick="toast('Formulário de ocorrência')">+ Nova Ocorrência</button>
    </div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>Data</th><th>Aluno</th><th>Tipo</th><th>Descrição</th></tr></thead>
        <tbody>
          ${DB.ocorrencias.map(o => {
            const a = alunoById(o.alunoId);
            return `<tr><td>${o.data}</td><td>${a?.nome}</td>
              <td><span class="tag ${o.tipo==='Elogio'?'tag-success':o.tipo==='Advertência'?'tag-warning':'tag-danger'}">${o.tipo}</span></td>
              <td>${o.descricao}</td></tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
};

/* ============================================================
   MÓDULO 13 — PROPINAS
   ============================================================ */
PAGES.propinas = () => {
  const total = DB.propinas.reduce((s, p) => s + p.valor, 0);
  const pago = DB.propinas.filter(p => p.estado === 'Pago').reduce((s, p) => s + p.valor, 0);
  $('#content').innerHTML = `
    <div class="grid grid-3">
      ${kpi('Total Faturado (mês)', fmtKz(total), 'Todas as propinas', 'icon-blue', '💳', 'up')}
      ${kpi('Arrecadado', fmtKz(pago), `${total ? Math.round(pago/total*100) : 0}% do total`, 'icon-green', '✅', 'up')}
      ${kpi('Em Atraso', DB.propinas.filter(p => p.estado === 'Em Atraso').length, 'Propinas vencidas', 'icon-red', '⚠️', 'down')}
    </div>
    <div class="toolbar" style="margin-top:16px">
      <span>Propinas de Fevereiro / 2026</span>
      <div>
        <button class="btn" onclick="toast('Geração massiva de propinas do ano lectivo (simulação)', 'success')">⚙ Gerar Propinas do Ano</button>
        <button class="btn primary" onclick="registarPagamento()">💵 Registar Pagamento</button>
      </div>
    </div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>#</th><th>Aluno</th><th>Mês</th><th>Valor</th><th>Data Pagamento</th><th>Método</th><th>Estado</th></tr></thead>
        <tbody>
          ${DB.propinas.map(p => {
            const a = alunoById(p.alunoId);
            return `<tr>
              <td>${p.id}</td><td>${a?.nome}</td><td>${p.mes}</td>
              <td>${fmtKz(p.valor)}</td><td>${p.dataPagamento || '—'}</td><td>${p.metodo || '—'}</td>
              <td><span class="tag ${p.estado==='Pago'?'tag-success':p.estado==='Em Atraso'?'tag-danger':'tag-warning'}">${p.estado}</span></td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
};
window.registarPagamento = () => {
  const pend = DB.propinas.find(p => p.estado !== 'Pago');
  if (!pend) return toast('Todas as propinas estão pagas', 'success');
  const a = alunoById(pend.alunoId);
  openModal('Registar Pagamento', `
    <div class="stat-row"><span>Aluno</span><strong>${a.nome}</strong></div>
    <div class="stat-row"><span>Mês</span><strong>${pend.mes}</strong></div>
    <div class="stat-row"><span>Valor</span><strong>${fmtKz(pend.valor)}</strong></div>
    <div class="form-grid" style="margin-top:14px">
      <label>Método de pagamento
        <select id="pg-metodo">
          <option>Numerário</option><option>Multicaxa</option><option>TPA</option><option>Transferência</option>
        </select>
      </label>
      <label>NIF do Encarregado<input id="pg-nif" value="${a.nif}"></label>
    </div>
    <div style="margin-top:16px;text-align:right">
      <button class="btn" onclick="closeModal()">Cancelar</button>
      <button class="btn primary" onclick="confirmarPagamento(${pend.id})">Confirmar</button>
    </div>
  `);
};
window.confirmarPagamento = async (id) => {
  const payment = DB.propinas.find(x => x.id === id);
  if (!payment) return toast('Conta de propina não encontrada.', 'danger');
  const methodLabel = $('#pg-metodo').value;
  const method = methodLabel === 'Numerário' ? 'cash' : methodLabel === 'TPA' ? 'card' : 'transfer';
  try {
    await KanawaAPI.update('fee_accounts', payment.id, {status:'paid'});
    const result = await KanawaAPI.insert('payments', {
      tenant_id: DB.tenantId, fee_account_id: payment.id,
      amount: payment.valor, currency_code: DB.currencyCode,
      payment_method: method, paid_at: new Date().toISOString(),
      received_by: DB.user.id
    });
    payment.estado = 'Pago';
    payment.dataPagamento = new Date().toISOString().slice(0,10);
    payment.metodo = methodLabel;
    closeModal(); toast('Pagamento gravado no Supabase. Emissão fiscal deve ser concluída no módulo de facturação.', 'success'); PAGES.propinas();
  } catch (error) { toast(error.message || 'Não foi possível registar o pagamento.', 'danger'); }
};

/* ============================================================
   MÓDULO 14 — TESOURARIA
   ============================================================ */
PAGES.tesouraria = () => {
  const totalPago = DB.propinas.filter(p => p.estado === 'Pago').reduce((s, p) => s + p.valor, 0);
  $('#content').innerHTML = `
    <div class="grid grid-3">
      ${kpi('Caixa (abertura)', fmtKz(50000), '08:00', 'icon-blue', '🏦', 'up')}
      ${kpi('Entradas hoje', fmtKz(totalPago), 'Propinas + taxas', 'icon-green', '⬆️', 'up')}
      ${kpi('Saídas / Despesas', fmtKz(18500), 'Combustível + material', 'icon-orange', '⬇️', 'down')}
    </div>
    <div class="grid grid-2" style="margin-top:16px">
      <div class="card">
        <div class="card-title">Métodos de pagamento (mês)</div>
        ${['Numerário','Multicaxa','TPA','Transferência'].map(m => {
          const tot = DB.propinas.filter(p => p.metodo === m && p.estado === 'Pago').reduce((s, p) => s + p.valor, 0);
          return `<div class="stat-row"><span>${m}</span><strong>${fmtKz(tot)}</strong></div>`;
        }).join('')}
      </div>
      <div class="card">
        <div class="card-title">Operações</div>
        <div style="display:flex;flex-direction:column;gap:8px">
          <button class="btn success" onclick="toast('Caixa aberto com sucesso', 'success')">✔ Abrir Caixa</button>
          <button class="btn danger" onclick="toast('Caixa encerrado. Mapa gerado.', 'success')">✕ Fechar Caixa</button>
          <button class="btn" onclick="toast('Registo de despesa (simulação)')">+ Registar Despesa</button>
          <button class="btn" onclick="toast('Mapa de caixa exportado em PDF')">📄 Exportar Mapa</button>
        </div>
      </div>
    </div>
  `;
};

/* ============================================================
   MÓDULO 15 — FACTURAÇÃO AGT
   ============================================================ */
PAGES.facturacao = () => {
  $('#content').innerHTML = `
    <div class="toolbar">
      <span>Documentos Fiscais Certificados — AGT</span>
      <div>
        <button class="btn" onclick="toast('Ficheiro SAF-T AO exportado', 'success')">📤 Exportar SAF-T AO</button>
        <button class="btn primary" onclick="toast('Nova factura emitida', 'success')">+ Emitir Factura</button>
      </div>
    </div>
    <div class="grid grid-3" style="margin-bottom:16px">
      ${kpi('Facturas emitidas', DB.facturas.length, 'Mês corrente', 'icon-blue', '🧾', 'up')}
      ${kpi('Valor total', fmtKz(DB.facturas.reduce((s,f)=>s+f.valor,0)), 'IVA incluído', 'icon-green', '💵', 'up')}
      ${kpi('Notas de crédito', 0, 'Sem emissões', 'icon-orange', '↩️', 'up')}
    </div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>Nº Documento</th><th>Aluno</th><th>NIF</th><th>Valor</th><th>Data</th><th>Estado</th><th>Acções</th></tr></thead>
        <tbody>
          ${DB.facturas.map(f => {
            const a = alunoById(f.alunoId);
            return `<tr>
              <td><strong>${f.id}</strong></td><td>${a?.nome}</td><td>${f.nif}</td>
              <td>${fmtKz(f.valor)}</td><td>${f.data}</td>
              <td><span class="tag tag-success">${f.estado}</span></td>
              <td><button class="btn sm" onclick="toast('PDF da factura gerado')">📄 PDF</button></td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>
    <div class="card" style="margin-top:16px">
      <div class="card-title">Assinatura Digital & QR Code</div>
      <div class="hint">Todos os documentos são assinados digitalmente com chave privada e incluem QR Code de validação AGT.</div>
    </div>
  `;
};

/* ============================================================
   MÓDULO 16 — BOLSAS & DESCONTOS
   ============================================================ */
PAGES.bolsas = () => {
  $('#content').innerHTML = `
    <div class="toolbar"><span>Regras de Bolsas e Descontos</span>
      <button class="btn primary" onclick="toast('Nova regra criada')">+ Nova Regra</button></div>
    <div class="grid grid-2">
      <div class="card">
        <div class="card-title">Regra activa</div>
        <div class="stat-row"><span>2º irmão matriculado</span><strong>10% desconto</strong></div>
        <div class="stat-row"><span>Filhos de funcionários</span><strong>15% desconto</strong></div>
        <div class="stat-row"><span>Bolsa de mérito (média ≥ 17)</span><strong>30% desconto</strong></div>
        <div class="stat-row"><span>Pagamento até dia 5</span><strong>5% desconto</strong></div>
      </div>
      <div class="card">
        <div class="card-title">Beneficiários activos</div>
        <div class="stat-row"><span>Ana Manuel Domingos</span><strong>Bolsa mérito</strong></div>
        <div class="stat-row"><span>Carla José Kiala</span><strong>2º irmão</strong></div>
      </div>
    </div>
  `;
};

/* ============================================================
   MÓDULO 17 — PORTAL ENCARREGADO
   ============================================================ */
PAGES.portal = () => {
  $('#content').innerHTML = `
    <div class="grid grid-2">
      <div class="card">
        <div class="card-title">Situação do educando</div>
        <div class="stat-row"><span>Aluno</span><strong>Ana Manuel Domingos</strong></div>
        <div class="stat-row"><span>Classe/Turma</span><strong>10ª A · Manhã</strong></div>
        <div class="stat-row"><span>Média actual</span><strong>15.4</strong></div>
        <div class="stat-row"><span>Faltas não justificadas</span><strong>0</strong></div>
      </div>
      <div class="card">
        <div class="card-title">Extracto Financeiro</div>
        ${DB.propinas.filter(p=>p.alunoId===1).map(p=>`
          <div class="stat-row"><span>${p.mes}</span><strong>${fmtKz(p.valor)} · ${p.estado}</strong></div>
        `).join('')}
        <button class="btn primary" style="margin-top:12px;width:100%" onclick="toast('Referência bancária gerada para pagamento', 'success')">Pagar Propina Online</button>
      </div>
    </div>
    <div class="section-title">Pedidos de Documentos <div class="line"></div></div>
    <div class="grid grid-3">
      ${['Declaração de Matrícula','Declaração com Notas','Certificado de Habilitações'].map(d => `
        <div class="card">
          <div class="card-value sm" style="font-size:15px">${d}</div>
          <button class="btn primary" style="margin-top:10px;width:100%" onclick="toast('Pedido submetido à secretaria','success')">Solicitar</button>
        </div>
      `).join('')}
    </div>
    <div class="section-title">Mural de Circulares <div class="line"></div></div>
    <div class="card">
      <div class="stat-row"><span>Reunião de pais — 18 Fev</span><strong>📌</strong></div>
      <div class="stat-row"><span>Início do 2º Trimestre</span><strong>📌</strong></div>
      <div class="stat-row"><span>Actualização do cartão de estudante</span><strong>📌</strong></div>
    </div>
  `;
};

/* ============================================================
   MÓDULO 18 — FUNCIONÁRIOS
   ============================================================ */
PAGES.funcionarios = () => {
  $('#content').innerHTML = `
    <div class="toolbar"><span>${DB.funcionarios.length} funcionários</span>
      <button class="btn primary" onclick="toast('Cadastro de funcionário')">+ Novo Funcionário</button></div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>Nome</th><th>Função</th><th>Salário Base</th><th>IRT</th><th>INSS (3%)</th></tr></thead>
        <tbody>
          ${DB.funcionarios.map(f => `
            <tr><td>${f.nome}</td><td>${f.funcao}</td><td>${fmtKz(f.salario)}</td><td>${fmtKz(f.irt)}</td><td>${fmtKz(f.inss)}</td></tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
};

/* ============================================================
   MÓDULO 19 — SALÁRIOS
   ============================================================ */
PAGES.salarios = () => {
  const totalLiq = DB.funcionarios.reduce((s, f) => s + (f.salario - f.irt - f.inss), 0);
  $('#content').innerHTML = `
    <div class="grid grid-3">
      ${kpi('Massa Salarial Bruta', fmtKz(DB.funcionarios.reduce((s,f)=>s+f.salario,0)), 'Mês corrente', 'icon-blue', '💰', 'up')}
      ${kpi('Total IRT', fmtKz(DB.funcionarios.reduce((s,f)=>s+f.irt,0)), 'Retenção', 'icon-orange', '📊', 'up')}
      ${kpi('Líquido a Pagar', fmtKz(totalLiq), 'Após descontos', 'icon-green', '✅', 'up')}
    </div>
    <div class="table-wrap" style="margin-top:16px">
      <table>
        <thead><tr><th>Funcionário</th><th>Bruto</th><th>IRT</th><th>INSS</th><th>Líquido</th><th>Acção</th></tr></thead>
        <tbody>
          ${DB.funcionarios.map(f => `
            <tr><td>${f.nome}</td><td>${fmtKz(f.salario)}</td><td>${fmtKz(f.irt)}</td><td>${fmtKz(f.inss)}</td>
              <td><strong>${fmtKz(f.salario - f.irt - f.inss)}</strong></td>
              <td><button class="btn sm" onclick="toast('Recibo de salário gerado')">Recibo</button></td></tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
};

/* ============================================================
   MÓDULO 20 — LOJA
   ============================================================ */
PAGES.loja = () => {
  $('#content').innerHTML = `
    <div class="toolbar"><span>Loja & Stock</span>
      <button class="btn primary" onclick="toast('Nova venda iniciada')">+ Nova Venda</button></div>
    <div class="grid grid-4">
      ${DB.materiais.map(m => `
        <div class="card">
          <div class="card-title">${m.nome}</div>
          <div class="card-value sm">${fmtKz(m.preco)}</div>
          <div class="hint">Stock: ${m.stock} unidades</div>
          <div class="progress ${m.stock > 30 ? 'green' : 'red'}" style="margin-top:10px"><div style="width:${Math.min(100, m.stock)}%"></div></div>
        </div>
      `).join('')}
    </div>
  `;
};

/* ============================================================
   MÓDULO 21 — BIBLIOTECA
   ============================================================ */
PAGES.biblioteca = () => {
  $('#content').innerHTML = `
    <div class="toolbar"><span>Acervo Bibliográfico</span>
      <button class="btn primary" onclick="toast('Novo empréstimo registado')">+ Novo Empréstimo</button></div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>Título</th><th>Autor</th><th>Disponíveis</th><th>Total</th><th>Acção</th></tr></thead>
        <tbody>
          ${DB.livros.map(l => `
            <tr><td>${l.titulo}</td><td>${l.autor}</td>
              <td><strong>${l.disponiveis}</strong></td><td>${l.total}</td>
              <td><button class="btn sm" onclick="toast('Empréstimo registado para aluno')">Emprestar</button></td></tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
};

/* ============================================================
   MÓDULO 22 — TRANSPORTE
   ============================================================ */
PAGES.transporte = () => {
  $('#content').innerHTML = `
    <div class="toolbar"><span>Transporte Escolar</span>
      <button class="btn primary" onclick="toast('Nova rota criada')">+ Nova Rota</button></div>
    <div class="grid grid-2">
      ${DB.rotas.map(r => `
        <div class="card">
          <div class="card-value sm">${r.nome}</div>
          <div class="stat-row"><span>Motorista</span><strong>${r.motorista}</strong></div>
          <div class="stat-row"><span>Autocarro</span><strong>${r.autocarro}</strong></div>
          <div class="stat-row"><span>Alunos</span><strong>${r.alunos}</strong></div>
          <div class="progress green" style="margin-top:10px"><div style="width:${r.alunos/25*100}%"></div></div>
        </div>
      `).join('')}
    </div>
  `;
};

/* ============================================================
   MÓDULO 23 — CONFIGURAÇÕES
   ============================================================ */
PAGES.config = () => {
  $('#content').innerHTML = `
    <div class="grid grid-2">
      <div class="card">
        <div class="card-title">Dados da Instituição</div>
        <div class="form-grid" style="margin-top:10px">
          <label>Nome<input value="${DB.escola.nome}"></label>
          <label>NIF<input value="${DB.escola.nif}"></label>
          <label style="grid-column:1/-1">Endereço<input value="${DB.escola.endereco}"></label>
          <label>Ano Lectivo<input value="${DB.anoLectivo}"></label>
          <label>Regime
            <select><option>Trimestral</option><option>Semestral</option></select>
          </label>
        </div>
        <button class="btn primary" style="margin-top:12px" onclick="toast('Configurações guardadas', 'success')">Guardar</button>
      </div>
      <div class="card">
        <div class="card-title">Fórmulas de Avaliação (MED)</div>
        <div class="stat-row"><span>MAC</span><strong>Avaliação Contínua</strong></div>
        <div class="stat-row"><span>NPP</span><strong>Prova do Professor</strong></div>
        <div class="stat-row"><span>NPT</span><strong>Prova Trimestral</strong></div>
        <div class="stat-row"><span>Média</span><strong>(MAC + NPP + NPT) / 3</strong></div>
      </div>
    </div>
  `;
};

/* ============================================================
   MÓDULO 24 — LOGS
   ============================================================ */
PAGES.logs = () => {
  $('#content').innerHTML = `
    <div class="toolbar"><span>Registo de Auditoria</span>
      <button class="btn" onclick="toast('Log exportado em CSV')">📤 Exportar CSV</button></div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>Data/Hora</th><th>Utilizador</th><th>Acção</th></tr></thead>
        <tbody>
          ${DB.logs.map(l => `<tr><td>${l.data}</td><td><span class="tag tag-info">${l.user}</span></td><td>${l.acao}</td></tr>`).join('')}
        </tbody>
      </table>
    </div>
  `;
};

/* ============================================================
   MÓDULO 25 — SAAS
   ============================================================ */
PAGES.saas = () => {
  $('#content').innerHTML = `
    <div class="grid grid-4">
      ${kpi('Escolas Clientes', 12, '+3 este mês', 'icon-blue', '🏫', 'up')}
      ${kpi('Alunos Totais', 4521, 'Todas instituições', 'icon-purple', '👨‍🎓', 'up')}
      ${kpi('MRR', fmtKz(4850000), 'Receita recorrente', 'icon-green', '💵', 'up')}
      ${kpi('Em Teste', 3, 'Fim em 15 dias', 'icon-orange', '⏳', 'down')}
    </div>
    <div class="section-title">Instituições subscritas <div class="line"></div></div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>Instituição</th><th>Plano</th><th>Alunos</th><th>Estado</th><th>Renovação</th><th>Acções</th></tr></thead>
        <tbody>
          ${[
            ['Complexo Kanawasoft', 'Premium', 820, 'Activo', '2026-12-31'],
            ['Colégio Esperança', 'Standard', 450, 'Activo', '2026-08-15'],
            ['Instituto Novo Saber', 'Basic', 210, 'Activo', '2026-06-30'],
            ['Escola Pequeno Génio', 'Trial', 85, 'Em Teste', '2026-03-01'],
            ['Colégio Horizonte', 'Premium', 1100, 'Activo', '2026-11-20'],
          ].map(([n, p, a, s, r]) => `
            <tr><td>${n}</td><td><span class="tag tag-info">${p}</span></td><td>${a}</td>
              <td><span class="tag ${s === 'Activo' ? 'tag-success' : 'tag-warning'}">${s}</span></td>
              <td>${r}</td>
              <td><button class="btn sm" onclick="toast('Gerir instituição')">Gerir</button></td></tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
};

/* ============================================================
   SESSÃO REAL / CARREGAMENTO SUPABASE
   ============================================================ */
function roleForUI(role) {
  const map = { owner:'admin', institution_admin:'admin', director:'admin', support:'admin', secretary:'secretaria', finance:'tesouraria', teacher:'professor', guardian:'encarregado', student:'encarregado', librarian:'professor', hr:'secretaria' };
  return map[role] || '';
}

async function optionalList(table, query) {
  try { return await KanawaAPI.list(table, query || {select:'*'}); }
  catch (error) { console.warn('Tabela indisponível para este perfil:', table, error.message); return []; }
}

async function loadSchoolData(authUser) {
  let memberships = await KanawaAPI.list('tenant_members', {select:'id,tenant_id,role,status',user_id:'eq.' + authUser.id,status:'eq.active',limit:'10'});
  if (!memberships.length && authUser.user_metadata && authUser.user_metadata.school_registration) {
    await KanawaAPI.registerSchool();
    memberships = await KanawaAPI.list('tenant_members', {select:'id,tenant_id,role,status',user_id:'eq.' + authUser.id,status:'eq.active',limit:'10'});
  }
  if (!memberships.length) throw new Error('A conta foi autenticada, mas ainda não tem vínculo activo com uma escola. Conclua o registo ou peça ao administrador para associar a conta.');
  const membership = memberships[0];
  const tenantId = membership.tenant_id;
  const tables = ['tenants','academic_years','students','classes','staff','subjects','assessments','grades','fee_accounts','school_financial_documents','lesson_summaries','attendance','student_incidents','audit_logs','school_stock_products','school_transport_routes'];
  const results = await Promise.all(tables.map(table => optionalList(table, Object.assign({select:'*'}, table === 'tenants' ? {id:'eq.' + tenantId} : {tenant_id:'eq.' + tenantId}))));
  const data = Object.fromEntries(tables.map((name, i) => [name, results[i]]));
  const tenant = data.tenants[0] || {};
  const activeYear = data.academic_years.find(x => x.status === 'active') || data.academic_years[0] || null;
  DB.tenantId = tenantId; DB.academicYearId = activeYear ? activeYear.id : null;
  DB.anoLectivo = activeYear ? activeYear.name : '—'; DB.currencyCode = tenant.currency_code || 'AOA';
  DB.escola = {nome:tenant.trade_name || tenant.legal_name || 'Instituição',nif:tenant.tax_number || '',endereco:tenant.country_code || ''};
  DB.user = {id:authUser.id,email:authUser.email,name:(authUser.email || 'utilizador').split('@')[0],role:roleForUI(membership.role),roleSource:membership.role,tenant_id:tenantId};
  if (!DB.user.role) throw new Error('O perfil desta conta ainda não está associado a um módulo de acesso.');
  DB.alunos = data.students.map(x => Object.assign({},x,{nome:x.full_name,nif:x.tax_number || '',classe:'',turma:'',turno:'',encarregado:'',estado:x.status,propinasEmAtraso:0,media:0}));
  DB.classesRaw = data.classes; DB.turmas = data.classes.map(x => Object.assign({},x,{nome:x.name,turno:x.shift || '',sala:'',capacidade:x.capacity || 0,ocupacao:0,director:''}));
  DB.funcionarios = data.staff.map(x => Object.assign({},x,{nome:x.full_name,funcao:x.job_title || '',telefone:x.phone || ''}));
  DB.professores = data.staff.filter(x => /professor|teacher|docente/i.test(x.job_title || '')).map(x => Object.assign({},x,{nome:x.full_name,disciplina:'',carga:0,telefone:x.phone || ''}));
  DB.subjectsRaw = data.subjects; DB.assessments = data.assessments; DB.grades = data.grades;
  const gradeMap = new Map();
  data.grades.forEach(g => {
    const assessment = data.assessments.find(a => a.id === g.assessment_id);
    const title = String(assessment && assessment.title || '').toUpperCase();
    const field = title.includes('NPP') ? 'npp' : title.includes('NPT') ? 'npt' : 'mac';
    const note = gradeMap.get(g.student_id) || {alunoId:g.student_id,mac:0,npp:0,npt:0};
    note[field] = Number(g.score) || 0; gradeMap.set(g.student_id,note);
  });
  DB.notas = Array.from(gradeMap.values());
  DB.propinas = data.fee_accounts.map(x => Object.assign({},x,{alunoId:x.student_id,mes:x.description,valor:Number(x.amount) || 0,estado:x.status === 'paid' ? 'Pago' : x.status === 'overdue' ? 'Em Atraso' : 'Pendente',dataPagamento:null,metodo:null}));
  DB.facturas = data.school_financial_documents.map(x => Object.assign({},x,{valor:Number(x.total) || 0,data:x.issue_date,estado:x.status,nif:x.customer_tax_number || ''}));
  DB.sumarios = data.lesson_summaries.map(x => Object.assign({},x,{turma:(DB.classesRaw.find(c=>c.id===x.class_id)||{}).name || '',disciplina:(DB.subjectsRaw.find(c=>c.id===x.subject_id)||{}).name || '',data:x.lesson_date,conteudo:x.topic}));
  DB.faltas = data.attendance.map(x => Object.assign({},x,{alunoId:x.student_id,data:x.attendance_date,justificada:x.status === 'excused'}));
  DB.ocorrencias = data.student_incidents.map(x => Object.assign({},x,{alunoId:x.student_id,tipo:x.category,data:x.occurrence_date}));
  DB.logs = data.audit_logs.map(x => Object.assign({},x,{data:x.created_at,user:x.actor_id || '',acao:x.action}));
  DB.materiais = data.school_stock_products.map(x => Object.assign({},x,{nome:x.name,stock:0,preco:Number(x.sale_price) || 0}));
  DB.rotas = data.school_transport_routes.map(x => Object.assign({},x,{nome:x.name,motorista:x.driver_name || '',alunos:0,autocarro:''}));
  DB.preInscricoes = []; DB.livros = [];
}
async function enterApplication(authUser) {
  await loadSchoolData(authUser);
  $('#login-screen').classList.add('hidden');
  $('#app').classList.remove('hidden');
  $('#user-name').textContent = DB.user.name.charAt(0).toUpperCase() + DB.user.name.slice(1);
  $('#user-role').textContent = DB.user.roleSource;
  $('#user-avatar').textContent = DB.user.name.charAt(0).toUpperCase();
  renderNav();
  navigate('dashboard');
}

$('#show-register').addEventListener('click', () => {
  $('#login-form').classList.add('hidden');
  $('#show-register').classList.add('hidden');
  $('#register-form').classList.remove('hidden');
});
$('#show-login').addEventListener('click', () => {
  $('#register-form').classList.add('hidden');
  $('#login-form').classList.remove('hidden');
  $('#show-register').classList.remove('hidden');
});
$('#register-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const button = $('#register-form button[type="submit"]');
  button.disabled = true;
  button.textContent = 'A criar conta…';
  try {
    const school = {
      legal_name: $('#reg-legal-name').value.trim(),
      trade_name: $('#reg-trade-name').value.trim(),
      institution_type: $('#reg-type').value,
      tax_number: $('#reg-tax-number').value.trim(),
      country_code: 'AO', locale: 'pt-AO', currency_code: 'AOA', timezone: 'Africa/Luanda'
    };
    const result = await KanawaAPI.register($('#reg-email').value.trim(), $('#reg-password').value, school);
    if (result.confirmation_required) {
      toast('Conta criada. Confirme o email enviado e depois inicie sessão.', 'success');
      $('#register-form').reset();
      $('#show-login').click();
    } else {
      await enterApplication(result.user);
    }
  } catch (error) { toast(error.message || 'Não foi possível concluir o registo.', 'danger'); }
  finally { button.disabled = false; button.textContent = 'Criar conta e instituição'; }
});

$('#login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const submit = $('#login-form button[type="submit"]);
  submit.disabled = true;
  submit.textContent = 'A autenticar…';
  try {
    const result = await KanawaAPI.login($('#login-user').value.trim(), $('#login-pass').value);
    await enterApplication(result.user);
  } catch (error) { toast(error.message || 'Não foi possível iniciar sessão.', 'danger'); }
  finally { submit.disabled = false; submit.textContent = 'Entrar no Sistema'; }
});

$('#btn-logout').addEventListener('click', async () => {
  try { await KanawaAPI.logout(); } catch (_) {}
  DB.user = null; DB.tenantId = null;
  $('#app').classList.add('hidden');
  $('#login-screen').classList.remove('hidden');
});

(async () => {
  try { const session = await KanawaAPI.session(); if (session.authenticated && session.user) await enterApplication(session.user); }
  catch (_) { /* Sem sessão activa: manter o ecrã de autenticação. */ }
})();

$('#modal-close').addEventListener('click', closeModal);
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
$('#btn-notif').addEventListener('click', () => toast('Não existem notificações carregadas.'));
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
