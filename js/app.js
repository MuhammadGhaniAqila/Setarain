/**
 * Setarain — Interactive UI Application Controller
 * Tim XI PPLG 1 — SMK Telkom Purwokerto (Classmeet Vibe Coding 2026)
 */

(function () {
  const { ROLE_TEMPLATES, CLASS_PRESETS, SEED_HISTORY } = window.SetaraPresets;
  const {
    generateFairGroups,
    generateNaiveComparison,
    evaluateFairness,
    parseBulkRoster
  } = window.SetaraAlgorithm;

  const HISTORY_STORAGE_KEY = 'setarain_history_v1';
  const THEME_STORAGE_KEY = 'setarain_theme';

  // Theme Controller (Acid Yellow Light / Obsidian Dark Mode)
  function applyTheme(theme, announce) {
    const isDark = theme === 'dark';
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    const btn = $('themeToggleBtn');
    const sun = $('themeIconSun');
    const moon = $('themeIconMoon');
    const label = $('themeLabelText');
    if (btn) {
      btn.setAttribute('aria-checked', String(isDark));
      btn.setAttribute('aria-label', isDark ? 'Ganti ke tema Acid Yellow' : 'Ganti ke tema Obsidian Dark');
    }
    if (sun && moon) {
      sun.classList.toggle('hidden', !isDark);
      moon.classList.toggle('hidden', isDark);
    }
    if (label) {
      label.textContent = isDark ? 'Yellow' : 'Dark';
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch (e) {}
    window.dispatchEvent(new Event('setarain:themechange'));
    if (announce) {
      showToast(isDark ? 'Obsidian Dark Mode aktif' : 'Acid Yellow Mode aktif');
    }
  }

  function initTheme() {
    let saved = 'light';
    try {
      const param = new URLSearchParams(window.location.search).get('theme');
      const stored = localStorage.getItem(THEME_STORAGE_KEY);
      if (param === 'dark' || param === 'light') saved = param;
      else if (stored === 'dark' || stored === 'light') saved = stored;
    } catch (e) {}
    applyTheme(saved, false);
  }

  // Application State
  const state = {
    activeView: 'studio',
    activePresetId: 'xi-pplg-1',
    classLabel: 'XI PPLG 1',
    students: [],
    splitMode: 'groups', // 'groups' | 'size'
    splitValue: 6,
    antiIsolation: true,
    assignRoles: true,
    roleTemplateId: 'pplg',
    balanceSkill: true,
    groups: [],
    evaluation: null,
    naiveComparison: null,
    showCompare: false,
    swapMode: false,
    swapFirst: null, // { groupIdx, memberIdx }
    newStudentGender: 'P',
    rosterFilter: '',
    history: []
  };

  // DOM Cache
  const $ = (id) => document.getElementById(id);

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getInitials(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  function skillLabel(level) {
    if (level === 3) return 'Mahir';
    if (level === 1) return 'Dasar';
    return 'Sedang';
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = $('toast');
    $('toastText').textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }

  // History persistence
  function loadHistory() {
    try {
      const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          state.history = parsed;
          return;
        }
      }
    } catch (e) {
      // Ignore storage errors
    }
    state.history = SEED_HISTORY.slice();
  }

  function saveHistoryToStorage() {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(state.history));
    } catch (e) {
      // Ignore storage errors
    }
  }

  function getPreviousLeaderNames() {
    if (!state.history || state.history.length === 0) return [];
    // Prioritize avoiding leaders from the most recent saved session
    const latest = state.history[0];
    return (latest.leaders || []).map((l) => l.name);
  }

  function computeEffectiveGroupCount() {
    const n = state.students.length;
    if (n <= 1) return 1;
    if (state.splitMode === 'groups') {
      return Math.max(1, Math.min(state.splitValue, Math.max(1, Math.floor(n / 2))));
    } else {
      const perGroup = Math.max(2, state.splitValue);
      return Math.max(1, Math.round(n / perGroup));
    }
  }

  function getCurrentRoleList() {
    const tpl = ROLE_TEMPLATES[state.roleTemplateId] || ROLE_TEMPLATES.pplg;
    return tpl.roles;
  }

  // =========================================================================
  // Core Actions
  // =========================================================================
  function loadPreset(presetId, silent) {
    const preset = CLASS_PRESETS.find((p) => p.id === presetId) || CLASS_PRESETS[0];
    state.activePresetId = preset.id;
    state.classLabel = preset.title.replace(/\s*\(.*\)/, '');
    state.students = preset.students.map((s, idx) => ({
      id: `p-${preset.id}-${idx}`,
      name: s.name,
      gender: s.gender,
      skill: s.skill
    }));
    state.splitMode = 'groups';
    state.splitValue = preset.defaultGroupCount;
    state.roleTemplateId = preset.defaultTemplate;
    state.antiIsolation = preset.defaultAntiIsolation;
    state.swapMode = false;
    state.swapFirst = null;

    syncControlInputs();
    renderPresets();
    renderRoster();
    runGeneration(false);

    if (!silent) {
      showToast(`Preset "${preset.title}" dimuat & dibagi adil!`);
    }
  }

  function syncControlInputs() {
    document.querySelectorAll('.seg-btn[data-splitmode]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.splitmode === state.splitMode);
    });
    $('splitNumberInput').value = state.splitValue;
    $('splitNumberLabel').textContent =
      state.splitMode === 'groups' ? 'Jumlah Kelompok' : 'Target Orang / Kelompok';
    $('toggleAntiIsolation').checked = state.antiIsolation;
    $('toggleRoles').checked = state.assignRoles;
    $('roleTemplateSelect').value = state.roleTemplateId;
    $('roleTemplateRow').classList.toggle('hidden', !state.assignRoles);
    $('toggleSkill').checked = state.balanceSkill;
    updateSplitSummaryText();
  }

  function updateSplitSummaryText() {
    const n = state.students.length;
    const k = computeEffectiveGroupCount();
    const avg = k > 0 ? (n / k).toFixed(1).replace(/\.0$/, '') : 0;
    $('splitSummaryPill').textContent = `${k} kelompok · ~${avg} siswa`;
    $('splitHint').textContent =
      state.splitMode === 'groups'
        ? `Total ${n} siswa dibagi ke ${k} kelompok`
        : `~${state.splitValue} siswa/tim → terbentuk ${k} kelompok`;
  }

  function runGeneration(animate) {
    const k = computeEffectiveGroupCount();
    const roleList = getCurrentRoleList();
    const prevLeaders = getPreviousLeaderNames();

    const execute = () => {
      const result = generateFairGroups(state.students, {
        groupCount: k,
        antiIsolation: state.antiIsolation,
        balanceSkill: state.balanceSkill,
        assignRoles: state.assignRoles,
        roleList,
        previousLeaderNames: prevLeaders
      });

      state.groups = result.groups;
      state.evaluation = result.evaluation;
      state.swapFirst = null;

      if (state.showCompare) {
        state.naiveComparison = generateNaiveComparison(state.students, {
          groupCount: k,
          assignRoles: state.assignRoles,
          roleList
        });
      }

      renderResults();
      if (state.showCompare) renderComparison();
    };

    if (animate) {
      const grid = $('groupsGrid');
      grid.classList.add('shuffling');
      setTimeout(() => {
        execute();
        grid.classList.remove('shuffling');
      }, 220);
    } else {
      execute();
    }
  }

  function recalculateCurrentGroups() {
    state.evaluation = evaluateFairness(state.groups, {
      antiIsolation: state.antiIsolation,
      assignRoles: state.assignRoles,
      balanceSkill: state.balanceSkill,
      roleList: getCurrentRoleList()
    });
    renderResults();
    if (state.showCompare) renderComparison();
  }

  // =========================================================================
  // Renderers
  // =========================================================================
  function renderPresets() {
    const container = $('presetGrid');
    container.innerHTML = CLASS_PRESETS.map((p) => {
      const isActive = p.id === state.activePresetId;
      return `
        <button type="button" class="preset-btn ${isActive ? 'active' : ''}" data-preset="${p.id}">
          <div class="preset-top">
            <span class="preset-title">${escapeHtml(p.title)}</span>
          </div>
          <span class="preset-sub">${escapeHtml(p.subtitle)}</span>
        </button>
      `;
    }).join('');
  }

  function renderRoster() {
    const total = state.students.length;
    const countP = state.students.filter((s) => s.gender === 'P').length;
    const countL = total - countP;

    $('rosterStatsBar').innerHTML = `
      <span class="stat-chip total tabular">${total} Siswa</span>
      <span class="stat-chip p tabular">${countP} Perempuan (${total ? Math.round((countP / total) * 100) : 0}%)</span>
      <span class="stat-chip l tabular">${countL} Laki-laki (${total ? Math.round((countL / total) * 100) : 0}%)</span>
    `;

    updateSplitSummaryText();

    const query = state.rosterFilter.trim().toLowerCase();
    const filtered = state.students
      .map((s, originalIdx) => ({ ...s, originalIdx }))
      .filter((s) => !query || s.name.toLowerCase().includes(query));

    if (filtered.length === 0) {
      $('rosterList').innerHTML = `
        <div style="text-align: center; padding: 20px; color: var(--ink-muted); font-size: 0.82rem;">
          ${total === 0 ? 'Daftar siswa masih kosong. Tambah siswa atau klik Paste Absen.' : 'Tidak ada nama yang cocok.'}
        </div>
      `;
      return;
    }

    $('rosterList').innerHTML = filtered
      .map(
        (s) => `
      <div class="roster-row" data-stu-id="${s.id}">
        <span class="roster-idx mono">${s.originalIdx + 1}</span>
        <span class="roster-name" title="${escapeHtml(s.name)}">${escapeHtml(s.name)}</span>
        <div class="roster-controls">
          <button type="button" class="pill-toggle ${s.gender === 'P' ? 'p' : 'l'}" data-action="toggle-gender" data-id="${s.id}" title="Klik untuk ubah L/P">
            ${s.gender}
          </button>
          <button type="button" class="skill-pill s${s.skill}" data-action="cycle-skill" data-id="${s.id}" title="Klik untuk ubah level skill">
            ${skillLabel(s.skill)}
          </button>
          <button type="button" class="icon-del" data-action="delete-student" data-id="${s.id}" title="Hapus siswa" aria-label="Hapus ${escapeHtml(s.name)}">
            ✕
          </button>
        </div>
      </div>
    `
      )
      .join('');
  }

  function renderResults() {
    const ev = state.evaluation;
    if (!ev) return;

    // 1. Score Ring Gauge
    const circumference = 2 * Math.PI * 52; // ~326.73
    const offset = circumference * (1 - ev.totalScore / 100);
    const gaugeFill = $('gaugeFill');
    gaugeFill.style.strokeDashoffset = offset.toFixed(2);
    if (ev.totalScore >= 85) gaugeFill.style.stroke = 'var(--success-bar)';
    else if (ev.totalScore >= 68) gaugeFill.style.stroke = 'var(--warning-border)';
    else gaugeFill.style.stroke = 'var(--coral)';

    $('scoreNumber').textContent = ev.totalScore;
    if ($('heroLiveScore')) $('heroLiveScore').textContent = ev.totalScore;
    if ($('heroLiveSub')) {
      $('heroLiveSub').textContent = `${ev.isolatedCount} TERISOLASI · ${ev.leaderP}P : ${ev.leaderL}L`;
    }
    $('activeClassTitle').textContent = `Hasil Pembagian — ${state.classLabel}`;

    const badge = $('gradeBadge');
    badge.textContent = ev.grade;
    badge.className = `grade-badge ${ev.gradeTone}`;

    // 2. KPI Cards
    $('kpiComposition').textContent = `${ev.totalL} L · ${ev.totalP} P`;
    $('kpiTotalGroups').textContent = `${state.groups.length} kelompok aktif`;

    const isoEl = $('kpiIsolated');
    isoEl.textContent = ev.isolatedCount;
    isoEl.className = `kpi-value mono ${ev.avoidableIsolated === 0 ? 'ok' : 'warn'}`;
    $('kpiIsolatedSub').textContent =
      ev.isolatedCount === 0
        ? 'Bebas minoritas tunggal'
        : ev.avoidableIsolated === 0
          ? '1 minoritas tunggal di kelas'
          : `${ev.avoidableIsolated} siswa terisolasi sendirian`;

    if (state.assignRoles) {
      $('kpiLeaders').textContent = `${ev.leaderP} P : ${ev.leaderL} L`;
      const techRole = getCurrentRoleList()[1] || 'Teknis';
      $('kpiTechSub').textContent = `${techRole.split('/')[0].trim()}: ${ev.techP} P · ${ev.techL} L`;
    } else {
      $('kpiLeaders').textContent = 'Nonaktif';
      $('kpiTechSub').textContent = 'Mode peran dimatikan';
    }

    const spread = Math.max(0, ev.maxAvgSkill - ev.minAvgSkill);
    $('kpiSkill').textContent = `±${spread.toFixed(2)}`;
    $('kpiSkillSub').textContent =
      spread <= 0.45 ? 'Merata antar kelompok' : 'Selisih kemampuan agak lebar';

    // 3. Breakdown Drawer
    const bd = ev.breakdown;
    $('bdGenderTxt').textContent = `${bd.genderScore}/35`;
    $('bdGenderBar').style.width = `${(bd.genderScore / 35) * 100}%`;
    $('bdIsoTxt').textContent = `${bd.isolationScore}/25`;
    $('bdIsoBar').style.width = `${(bd.isolationScore / 25) * 100}%`;
    $('bdLeadTxt').textContent = `${bd.leadershipScore}/25`;
    $('bdLeadBar').style.width = `${(bd.leadershipScore / 25) * 100}%`;
    $('bdSkillTxt').textContent = `${bd.skillScore}/15`;
    $('bdSkillBar').style.width = `${(bd.skillScore / 15) * 100}%`;

    // 4. Insights Strip
    $('insightsStrip').innerHTML = ev.insights
      .map(
        (ins) => `
      <div class="insight-item">
        <span class="insight-dot ${ins.type}"></span>
        <span>${escapeHtml(ins.text)}</span>
      </div>
    `
      )
      .join('');

    // 5. Swap mode UI state
    $('swapModeBtn').classList.toggle('btn-swap-active', state.swapMode);
    $('swapModeLabel').textContent = state.swapMode ? 'Mode Tukar: AKTIF' : 'Mode Tukar Anggota';
    $('swapBanner').classList.toggle('hidden', !state.swapMode);
    if (state.swapMode && state.swapFirst) {
      const m = state.groups[state.swapFirst.groupIdx]?.members[state.swapFirst.memberIdx];
      $('swapBannerText').textContent = m
        ? `Dipilih: ${m.name} (${state.groups[state.swapFirst.groupIdx].name}). Sekarang klik siswa lain di kelompok berbeda untuk menukar!`
        : 'Klik 2 siswa dari kelompok berbeda untuk menukar posisi.';
    } else if (state.swapMode) {
      $('swapBannerText').textContent =
        'Mode Tukar Aktif: Klik 2 siswa dari kelompok berbeda untuk menukar posisi — Skor Keadilan dihitung ulang otomatis!';
    }

    // 6. Group Cards Grid
    renderGroupCards();
  }

  function renderGroupCards() {
    const grid = $('groupsGrid');
    const techRoleName = getCurrentRoleList()[1] || 'Teknis / Coder';

    if (state.groups.length === 0) {
      grid.innerHTML = `<div class="card" style="padding: 36px; text-align: center; color: var(--ink-muted);">Tambahkan minimal 2 siswa untuk membentuk kelompok.</div>`;
      return;
    }

    grid.innerHTML = state.groups
      .map((group, gIdx) => {
        const count = group.members.length;
        const pCount = group.members.filter((m) => m.gender === 'P').length;
        const lCount = count - pCount;
        const pPct = count ? Math.round((pCount / count) * 100) : 0;
        const lPct = count ? 100 - pPct : 0;

        const isIsolated = count >= 3 && ((pCount === 1 && lCount >= 2) || (lCount === 1 && pCount >= 2));
        const isSingleGender = count > 0 && (pCount === 0 || lCount === 0);

        let statusTag = '<span class="group-status-tag balanced">Seimbang</span>';
        if (isIsolated) {
          statusTag = '<span class="group-status-tag isolated">⚠ Minoritas Tunggal</span>';
        } else if (isSingleGender) {
          statusTag = `<span class="group-status-tag single">${pCount === 0 ? 'Homogen L (Anti-Isolasi)' : 'Homogen P'}</span>`;
        } else if (pCount >= 2 && lCount >= 2) {
          statusTag = '<span class="group-status-tag balanced">✓ Bebas Isolasi</span>';
        }

        const avgSkill = count
          ? (group.members.reduce((a, m) => a + (m.skill || 2), 0) / count).toFixed(1)
          : '0.0';

        const membersHtml = group.members
          .map((m, mIdx) => {
            const isSelected =
              state.swapMode &&
              state.swapFirst &&
              state.swapFirst.groupIdx === gIdx &&
              state.swapFirst.memberIdx === mIdx;
            const roleClass = m.isLeader ? 'leader' : m.role === techRoleName ? 'tech' : '';

            return `
              <div class="member-row ${m.isLeader ? 'is-leader' : ''} ${state.swapMode ? 'swap-clickable' : ''} ${isSelected ? 'swap-selected' : ''}"
                   data-gidx="${gIdx}" data-midx="${mIdx}">
                <div class="avatar ${m.gender === 'P' ? 'p' : 'l'}">${escapeHtml(getInitials(m.name))}</div>
                <div class="member-main">
                  <div class="member-name-line">
                    <span class="member-name">${escapeHtml(m.name)}</span>
                  </div>
                  ${
                    state.assignRoles && m.role
                      ? `<div class="member-meta">
                           <button type="button" class="role-chip ${roleClass}" data-action="cycle-role" data-gidx="${gIdx}" data-midx="${mIdx}" title="Klik untuk ganti peran anggota ini">
                             ${m.isLeader ? '★ ' : ''}${escapeHtml(m.role)}
                           </button>
                         </div>`
                      : ''
                  }
                </div>
                <div class="member-right">
                  <span class="gender-mini ${m.gender === 'P' ? 'p' : 'l'}">${m.gender}</span>
                  <div class="skill-dots" title="Skill: ${skillLabel(m.skill)}">
                    <span class="skill-dot ${m.skill >= 1 ? 'filled' : ''}"></span>
                    <span class="skill-dot ${m.skill >= 2 ? 'filled' : ''}"></span>
                    <span class="skill-dot ${m.skill >= 3 ? 'filled' : ''}"></span>
                  </div>
                </div>
              </div>
            `;
          })
          .join('');

        return `
          <article class="group-card ${isIsolated ? 'has-isolation' : ''}">
            <div class="group-card-head">
              <div class="group-head-top">
                <div class="group-name">
                  ${escapeHtml(group.name)}
                  <span class="group-count-badge">${count} org</span>
                </div>
                ${statusTag}
              </div>
              <div class="ratio-bar-wrap">
                <div class="ratio-bar">
                  <div class="ratio-seg-p" style="width: ${pPct}%"></div>
                  <div class="ratio-seg-l" style="width: ${lPct}%"></div>
                </div>
                <div class="ratio-legend">
                  <span><strong class="p-txt">${pCount} P</strong> · <strong class="l-txt">${lCount} L</strong></span>
                  <span class="mono">Skill Ø ${avgSkill}</span>
                </div>
              </div>
            </div>
            <div class="member-list">${membersHtml}</div>
          </article>
        `;
      })
      .join('');
  }

  function renderComparison() {
    const card = $('compareCard');
    if (!state.showCompare || !state.evaluation || !state.naiveComparison) {
      card.classList.add('hidden');
      return;
    }
    card.classList.remove('hidden');

    const ours = state.evaluation;
    const naive = state.naiveComparison.evaluation;
    const scoreDiff = ours.totalScore - naive.totalScore;

    $('compareGrid').innerHTML = `
      <div class="compare-col ours">
        <div class="compare-col-head">
          <span class="compare-col-title" style="color: var(--success);">✓ Setarain (Algoritma Setara)</span>
          <span class="compare-score-pill">${ours.totalScore}/100</span>
        </div>
        <div class="compare-metrics">
          <div class="compare-metric-row">
            <span>Siswa Terisolasi Minoritas</span>
            <strong class="mono" style="color: var(--success);">${ours.isolatedCount} siswa</strong>
          </div>
          <div class="compare-metric-row">
            <span>Rasio Ketua (Perempuan : Laki-laki)</span>
            <strong class="mono">${ours.leaderP} P : ${ours.leaderL} L</strong>
          </div>
          <div class="compare-metric-row">
            <span>Selisih Rata-rata Skill Antar Tim</span>
            <strong class="mono">±${(ours.maxAvgSkill - ours.minAvgSkill).toFixed(2)}</strong>
          </div>
          <div class="compare-metric-row">
            <span>Keunggulan Skor Keadilan</span>
            <strong class="mono" style="color: var(--success);">${scoreDiff >= 0 ? '+' + scoreDiff : scoreDiff} poin lebih adil</strong>
          </div>
        </div>
      </div>

      <div class="compare-col naive">
        <div class="compare-col-head">
          <span class="compare-col-title" style="color: var(--danger);">✕ Pengacak Biasa (Acak Murni)</span>
          <span class="compare-score-pill">${naive.totalScore}/100</span>
        </div>
        <div class="compare-metrics">
          <div class="compare-metric-row">
            <span>Siswa Terisolasi Minoritas</span>
            <strong class="mono" style="color: ${naive.isolatedCount > 0 ? 'var(--danger)' : 'var(--ink-primary)'};">${naive.isolatedCount} siswa</strong>
          </div>
          <div class="compare-metric-row">
            <span>Rasio Ketua (Perempuan : Laki-laki)</span>
            <strong class="mono">${naive.leaderP} P : ${naive.leaderL} L</strong>
          </div>
          <div class="compare-metric-row">
            <span>Selisih Rata-rata Skill Antar Tim</span>
            <strong class="mono">±${(naive.maxAvgSkill - naive.minAvgSkill).toFixed(2)}</strong>
          </div>
          <div class="compare-metric-row">
            <span>Risiko Bias &amp; Ketimpangan</span>
            <strong style="color: var(--danger);">${naive.grade}</strong>
          </div>
        </div>
      </div>
    `;
  }

  function renderHistory() {
    $('historyCountBadge').textContent = state.history.length;

    const totalLeaderP = state.history.reduce((a, h) => a + (h.leaderP || 0), 0);
    const totalLeaderL = state.history.reduce((a, h) => a + (h.leaderL || 0), 0);
    const totalLeaders = totalLeaderP + totalLeaderL;
    const pPct = totalLeaders ? Math.round((totalLeaderP / totalLeaders) * 100) : 50;
    const lPct = totalLeaders ? 100 - pPct : 50;

    $('historyLeaderStats').innerHTML = `
      <div style="display: flex; justify-content: space-between; font-size: 0.85rem; font-weight: 800;">
        <span style="color: var(--gender-p);">Ketua Perempuan: ${totalLeaderP} (${pPct}%)</span>
        <span style="color: var(--gender-l);">Ketua Laki-laki: ${totalLeaderL} (${lPct}%)</span>
      </div>
      <div class="big-ratio-bar">
        <div class="ratio-seg-p" style="width: ${pPct}%"></div>
        <div class="ratio-seg-l" style="width: ${lPct}%"></div>
      </div>
      <div class="kpi-grid" style="grid-template-columns: 1fr 1fr; margin-top: 6px;">
        <div class="kpi-tile">
          <span class="kpi-label">Total Sesi Tersimpan</span>
          <span class="kpi-value mono">${state.history.length}</span>
        </div>
        <div class="kpi-tile">
          <span class="kpi-label">Rata-rata Fairness</span>
          <span class="kpi-value ok mono">${
            state.history.length
              ? Math.round(state.history.reduce((a, h) => a + h.fairnessScore, 0) / state.history.length)
              : 0
          }</span>
        </div>
      </div>
    `;

    if (state.history.length === 0) {
      $('historyList').innerHTML = `
        <div class="card" style="padding: 32px; text-align: center; color: var(--ink-muted); font-size: 0.88rem;">
          Belum ada riwayat sesi tersimpan. Klik <strong>Simpan ke Riwayat</strong> di Studio Pembagian untuk mulai melacak rotasi kepemimpinan kelas!
        </div>
      `;
      return;
    }

    $('historyList').innerHTML = state.history
      .map(
        (h) => `
      <article class="history-card">
        <div class="history-card-top">
          <div>
            <h3 class="history-title">${escapeHtml(h.title)}</h3>
            <div class="history-meta">${escapeHtml(h.date)} · ${h.totalStudents} siswa · ${h.groupCount} kelompok · ${escapeHtml(h.templateLabel)}</div>
          </div>
          <span class="grade-badge excellent mono">Fairness ${h.fairnessScore}/100</span>
        </div>
        <div style="font-size: 0.78rem; font-weight: 700; color: var(--ink-secondary);">
          Ketua Terpilih (${h.leaderP} P · ${h.leaderL} L · ${h.isolatedCount} terisolasi):
        </div>
        <div class="leader-chips-wrap">
          ${(h.leaders || [])
            .map(
              (l) => `
            <span class="leader-chip">
              <span class="gender-mini ${l.gender === 'P' ? 'p' : 'l'}">${l.gender}</span>
              ${escapeHtml(l.name)}
              <span style="color: var(--ink-muted); font-weight: 500;">(${escapeHtml(l.group)})</span>
            </span>
          `
            )
            .join('')}
        </div>
      </article>
    `
      )
      .join('');
  }

  // =========================================================================
  // Export Helpers (WhatsApp, CSV, Save History)
  // =========================================================================
  function formatWhatsAppText() {
    const ev = state.evaluation;
    const lines = [];
    lines.push(`*PEMBAGIAN KELOMPOK SETARA — ${state.classLabel.toUpperCase()}*`);
    lines.push(`Dibuat dengan Setarain — Pembagi Kelompok Adil Gender`);
    lines.push(
      `Fairness Score: *${ev.totalScore}/100* (${ev.grade}) | Terisolasi: ${ev.isolatedCount} | Ketua: ${ev.leaderP} P & ${ev.leaderL} L`
    );
    lines.push('');

    state.groups.forEach((g) => {
      const pC = g.members.filter((m) => m.gender === 'P').length;
      const lC = g.members.length - pC;
      lines.push(`*${g.name}* (${pC} P · ${lC} L)`);
      g.members.forEach((m, idx) => {
        const rolePart = state.assignRoles && m.role ? ` — _${m.role}_` : '';
        const star = m.isLeader ? '★ ' : `${idx + 1}. `;
        lines.push(`${star}${m.name} (${m.gender})${rolePart}`);
      });
      lines.push('');
    });

    return lines.join('\n').trim();
  }

  function exportToCsv() {
    const rows = [['Kelompok', 'Nama Siswa', 'Gender', 'Peran', 'Level Skill']];
    state.groups.forEach((g) => {
      g.members.forEach((m) => {
        rows.push([g.name, m.name, m.gender === 'P' ? 'Perempuan' : 'Laki-laki', m.role || '-', skillLabel(m.skill)]);
      });
    });

    const csvContent = rows
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Setarain_${state.classLabel.replace(/\s+/g, '_')}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('File CSV berhasil diunduh!');
  }

  function saveCurrentSessionToHistory() {
    if (!state.groups.length || !state.evaluation) return;
    const now = new Date();
    const dateStr = now.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    }) + ' · ' + now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';

    const tpl = ROLE_TEMPLATES[state.roleTemplateId] || ROLE_TEMPLATES.pplg;
    const leaders = state.groups.map((g) => {
      const lead = g.members.find((m) => m.isLeader) || g.members[0];
      return {
        name: lead ? lead.name : '-',
        gender: lead ? lead.gender : 'L',
        group: g.name
      };
    });

    const entry = {
      id: 'hist-' + Date.now(),
      title: `${state.classLabel} — Sesi ${tpl.label}`,
      date: dateStr,
      classPreset: state.classLabel,
      templateLabel: tpl.label,
      fairnessScore: state.evaluation.totalScore,
      totalStudents: state.students.length,
      groupCount: state.groups.length,
      leaderP: state.evaluation.leaderP,
      leaderL: state.evaluation.leaderL,
      isolatedCount: state.evaluation.isolatedCount,
      leaders
    };

    state.history.unshift(entry);
    saveHistoryToStorage();
    renderHistory();
    showToast('Sesi disimpan! Ketua sesi berikutnya akan dirotasi otomatis.');
  }

  // =========================================================================
  // Event Wiring
  // =========================================================================
  function bindEvents() {
    // Theme switch
    const themeBtn = $('themeToggleBtn');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
        applyTheme(current === 'dark' ? 'light' : 'dark', true);
      });
    }

    // Helper to switch Studio tabs cleanly
    function switchView(target) {
      state.activeView = target;
      document.querySelectorAll('.nav-tab').forEach((t) => t.classList.toggle('active', t.dataset.view === target));
      document.querySelectorAll('.view-section').forEach((sec) => {
        sec.classList.toggle('active', sec.id === `view-${target}`);
      });
      if (target === 'history') renderHistory();
    }

    // Navigation tabs
    document.querySelectorAll('.nav-tab').forEach((tab) => {
      tab.addEventListener('click', () => switchView(tab.dataset.view));
    });

    // Topbar quick jump pills
    document.querySelectorAll('a[data-jump]').forEach((link) => {
      link.addEventListener('click', () => {
        switchView(link.dataset.jump);
      });
    });

    // Hero secondary CTA jumps to Studio and opens Comparison immediately
    const heroCompareBtn = $('heroCompareJumpBtn');
    if (heroCompareBtn) {
      heroCompareBtn.addEventListener('click', () => {
        switchView('studio');
        state.showCompare = true;
        state.naiveComparison = generateNaiveComparison(state.students, {
          groupCount: computeEffectiveGroupCount(),
          assignRoles: state.assignRoles,
          roleList: getCurrentRoleList()
        });
        renderComparison();
      });
    }

    // Presets
    $('presetGrid').addEventListener('click', (e) => {
      const btn = e.target.closest('.preset-btn');
      if (!btn) return;
      loadPreset(btn.dataset.preset, false);
    });

    // Split mode segmented buttons
    document.querySelectorAll('.seg-btn[data-splitmode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.splitMode = btn.dataset.splitmode;
        state.splitValue = state.splitMode === 'groups' ? Math.max(2, computeEffectiveGroupCount()) : 5;
        syncControlInputs();
        runGeneration(true);
      });
    });

    // Stepper buttons & input
    $('decSplitBtn').addEventListener('click', () => {
      state.splitValue = Math.max(2, state.splitValue - 1);
      syncControlInputs();
      runGeneration(true);
    });
    $('incSplitBtn').addEventListener('click', () => {
      state.splitValue = Math.min(20, state.splitValue + 1);
      syncControlInputs();
      runGeneration(true);
    });
    $('splitNumberInput').addEventListener('change', (e) => {
      const val = parseInt(e.target.value, 10);
      state.splitValue = isNaN(val) ? 4 : Math.max(2, Math.min(20, val));
      syncControlInputs();
      runGeneration(true);
    });

    // Feature Toggles
    $('toggleAntiIsolation').addEventListener('change', (e) => {
      state.antiIsolation = e.target.checked;
      runGeneration(true);
    });
    $('toggleRoles').addEventListener('change', (e) => {
      state.assignRoles = e.target.checked;
      $('roleTemplateRow').classList.toggle('hidden', !state.assignRoles);
      runGeneration(true);
    });
    $('roleTemplateSelect').addEventListener('change', (e) => {
      state.roleTemplateId = e.target.value;
      runGeneration(true);
    });
    $('toggleSkill').addEventListener('change', (e) => {
      state.balanceSkill = e.target.checked;
      runGeneration(true);
    });

    // Generate & Compare buttons
    $('generateBtn').addEventListener('click', () => {
      runGeneration(true);
      showToast('Kelompok baru disusun secara adil & setara!');
    });

    $('compareBtn').addEventListener('click', () => {
      state.showCompare = true;
      state.naiveComparison = generateNaiveComparison(state.students, {
        groupCount: computeEffectiveGroupCount(),
        assignRoles: state.assignRoles,
        roleList: getCurrentRoleList()
      });
      renderComparison();
      $('compareCard').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    $('rerollNaiveBtn').addEventListener('click', () => {
      state.naiveComparison = generateNaiveComparison(state.students, {
        groupCount: computeEffectiveGroupCount(),
        assignRoles: state.assignRoles,
        roleList: getCurrentRoleList()
      });
      renderComparison();
    });

    $('closeCompareBtn').addEventListener('click', () => {
      state.showCompare = false;
      $('compareCard').classList.add('hidden');
    });

    // Formula breakdown accordion
    $('toggleBreakdownBtn').addEventListener('click', () => {
      const drawer = $('breakdownDrawer');
      const isHidden = drawer.classList.toggle('hidden');
      $('toggleBreakdownBtn').textContent = isHidden ? 'Lihat Rumus Skor ▾' : 'Tutup Rumus Skor ▴';
    });

    // Quick add student
    $('newStudentGenderBtn').addEventListener('click', () => {
      state.newStudentGender = state.newStudentGender === 'P' ? 'L' : 'P';
      const btn = $('newStudentGenderBtn');
      btn.textContent = state.newStudentGender;
      btn.className = `gender-pick-btn ${state.newStudentGender === 'P' ? 'is-p' : 'is-l'}`;
    });

    $('quickAddForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = $('newStudentName');
      const name = input.value.trim();
      if (!name) return;
      state.students.unshift({
        id: 'stu-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        name,
        gender: state.newStudentGender,
        skill: parseInt($('newStudentSkill').value, 10) || 2
      });
      input.value = '';
      renderRoster();
      runGeneration(false);
      showToast(`${name} (${state.newStudentGender}) ditambahkan!`);
    });

    // Roster search & inline edit
    $('rosterSearch').addEventListener('input', (e) => {
      state.rosterFilter = e.target.value;
      renderRoster();
    });

    $('rosterList').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;
      const id = btn.dataset.id;
      const action = btn.dataset.action;
      const idx = state.students.findIndex((s) => s.id === id);
      if (idx < 0) return;

      if (action === 'toggle-gender') {
        state.students[idx].gender = state.students[idx].gender === 'P' ? 'L' : 'P';
        renderRoster();
        runGeneration(false);
      } else if (action === 'cycle-skill') {
        state.students[idx].skill = (state.students[idx].skill % 3) + 1;
        renderRoster();
        runGeneration(false);
      } else if (action === 'delete-student') {
        const removed = state.students.splice(idx, 1)[0];
        renderRoster();
        runGeneration(false);
        showToast(`${removed.name} dihapus dari daftar.`);
      }
    });

    // Swap mode & inline role cycling inside group cards
    $('swapModeBtn').addEventListener('click', () => {
      state.swapMode = !state.swapMode;
      state.swapFirst = null;
      renderResults();
    });

    $('cancelSwapBtn').addEventListener('click', () => {
      state.swapMode = false;
      state.swapFirst = null;
      renderResults();
    });

    $('groupsGrid').addEventListener('click', (e) => {
      // Check role cycle click first (when not swapping)
      const roleBtn = e.target.closest('button[data-action="cycle-role"]');
      if (roleBtn && !state.swapMode) {
        const gIdx = parseInt(roleBtn.dataset.gidx, 10);
        const mIdx = parseInt(roleBtn.dataset.midx, 10);
        const group = state.groups[gIdx];
        const member = group?.members[mIdx];
        if (!member) return;

        const roles = getCurrentRoleList();
        const currentRoleIdx = roles.indexOf(member.role);
        const nextRole = roles[(currentRoleIdx + 1) % roles.length];

        // If promoted to leader (roles[0]), demote previous leader in this group
        if (nextRole === roles[0]) {
          group.members.forEach((m) => {
            if (m.isLeader) {
              m.isLeader = false;
              m.role = member.role || roles[1];
            }
          });
          member.isLeader = true;
          member.role = roles[0];
        } else {
          member.isLeader = false;
          member.role = nextRole;
        }
        recalculateCurrentGroups();
        return;
      }

      // Handle manual swap clicks
      if (!state.swapMode) return;
      const row = e.target.closest('.member-row');
      if (!row) return;
      const gIdx = parseInt(row.dataset.gidx, 10);
      const mIdx = parseInt(row.dataset.midx, 10);

      if (!state.swapFirst) {
        state.swapFirst = { groupIdx: gIdx, memberIdx: mIdx };
        renderResults();
      } else if (state.swapFirst.groupIdx === gIdx && state.swapFirst.memberIdx === mIdx) {
        state.swapFirst = null;
        renderResults();
      } else {
        const first = state.swapFirst;
        const m1 = state.groups[first.groupIdx].members[first.memberIdx];
        const m2 = state.groups[gIdx].members[mIdx];

        // Keep each slot's role & leadership cleanly swapped or inherited
        const role1 = m1.role;
        const lead1 = m1.isLeader;
        m1.role = m2.role;
        m1.isLeader = m2.isLeader;
        m2.role = role1;
        m2.isLeader = lead1;

        state.groups[first.groupIdx].members[first.memberIdx] = m2;
        state.groups[gIdx].members[mIdx] = m1;
        state.swapFirst = null;

        recalculateCurrentGroups();
        showToast(`Menukar ${m1.name} ⇄ ${m2.name} · Skor diperbarui!`);
      }
    });

    // Action Bar Exports
    $('copyWaBtn').addEventListener('click', async () => {
      const txt = formatWhatsAppText();
      try {
        await navigator.clipboard.writeText(txt);
        showToast('Format WhatsApp berhasil disalin ke clipboard!');
      } catch (err) {
        // Fallback for file:// contexts where clipboard API may restrict
        const ta = document.createElement('textarea');
        ta.value = txt;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        showToast('Format WhatsApp berhasil disalin!');
      }
    });

    $('exportCsvBtn').addEventListener('click', exportToCsv);
    $('printBtn').addEventListener('click', () => window.print());
    $('saveHistoryBtn').addEventListener('click', saveCurrentSessionToHistory);

    $('clearHistoryBtn').addEventListener('click', () => {
      state.history = [];
      saveHistoryToStorage();
      renderHistory();
      showToast('Riwayat sesi direset.');
    });

    // Bulk Import Modal
    const closeBulk = () => $('bulkModal').classList.add('hidden');

    $('openBulkModalBtn').addEventListener('click', () => {
      $('bulkModal').classList.remove('hidden');
      $('bulkTextarea').focus();
    });
    $('closeBulkModalBtn').addEventListener('click', closeBulk);
    $('cancelBulkBtn').addEventListener('click', closeBulk);
    $('bulkModal').addEventListener('click', (e) => {
      if (e.target === $('bulkModal')) closeBulk();
    });

    $('bulkTextarea').addEventListener('input', (e) => {
      const parsed = parseBulkRoster(e.target.value);
      const pCount = parsed.filter((s) => s.gender === 'P').length;
      const lCount = parsed.length - pCount;
      $('bulkPreviewCount').textContent = `${parsed.length} siswa terdeteksi (${pCount} P · ${lCount} L)`;
    });

    $('applyBulkBtn').addEventListener('click', () => {
      const parsed = parseBulkRoster($('bulkTextarea').value);
      if (parsed.length === 0) {
        showToast('Belum ada nama siswa valid yang dimasukkan.');
        return;
      }
      if ($('bulkReplaceCheck').checked) {
        state.students = parsed;
        state.classLabel = 'Daftar Kustom';
        state.activePresetId = '';
      } else {
        state.students = [...parsed, ...state.students];
      }
      $('bulkTextarea').value = '';
      $('bulkPreviewCount').textContent = '0 siswa terdeteksi';
      closeBulk();
      renderPresets();
      renderRoster();
      runGeneration(true);
      showToast(`${parsed.length} siswa berhasil diimpor!`);
    });
  }

  // Initialize
  function init() {
    initTheme();
    loadHistory();
    bindEvents();
    loadPreset('xi-pplg-1', true);
    renderHistory();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
