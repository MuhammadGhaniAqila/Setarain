/**
 * Setarain — Core Gender-Fair Grouping, Anti-Isolation & Role Rotation Engine
 * Gender Equality Grouping Engine
 */

window.SetaraAlgorithm = (function () {
  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function skillSum(members) {
    return members.reduce((acc, m) => acc + (m.skill || 2), 0);
  }

  function countGender(members, gender) {
    return members.reduce((acc, m) => acc + (m.gender === gender ? 1 : 0), 0);
  }

  /**
   * Compute target capacities for k groups distributing n students as evenly as possible.
   */
  function computeCapacities(totalStudents, groupCount) {
    const base = Math.floor(totalStudents / groupCount);
    const rem = totalStudents % groupCount;
    const caps = [];
    for (let i = 0; i < groupCount; i++) {
      caps.push(base + (i < rem ? 1 : 0));
    }
    return caps;
  }

  /**
   * Place a list of students into allowed group indices balancing count & skill.
   */
  function distributeBucket(students, groups, capacities, allowedIndices, balanceSkill) {
    let ordered;
    if (balanceSkill) {
      // Group by skill tier (3 -> 2 -> 1), shuffling inside each tier for fresh runs
      const t3 = shuffle(students.filter((s) => (s.skill || 2) === 3));
      const t2 = shuffle(students.filter((s) => (s.skill || 2) === 2));
      const t1 = shuffle(students.filter((s) => (s.skill || 2) === 1));
      ordered = [...t3, ...t2, ...t1];
    } else {
      ordered = shuffle(students);
    }

    for (const student of ordered) {
      // Filter allowed groups that still have room
      const candidates = allowedIndices.filter((idx) => groups[idx].members.length < capacities[idx]);
      if (candidates.length === 0) break;

      // Sort candidates: avoid leaving exactly 1 slot (which isolates majority), then fewest of this gender
      candidates.sort((a, b) => {
        const remAfterA = capacities[a] - (groups[a].members.length + 1);
        const remAfterB = capacities[b] - (groups[b].members.length + 1);
        const badA = remAfterA === 1 ? 1 : 0;
        const badB = remAfterB === 1 ? 1 : 0;
        if (badA !== badB) return badA - badB;

        const gA = countGender(groups[a].members, student.gender);
        const gB = countGender(groups[b].members, student.gender);
        if (gA !== gB) return gA - gB;

        const lenA = groups[a].members.length;
        const lenB = groups[b].members.length;
        if (lenA !== lenB) return lenA - lenB;

        if (balanceSkill) {
          const sA = skillSum(groups[a].members);
          const sB = skillSum(groups[b].members);
          if (sA !== sB) return sA - sB;
        }
        return Math.random() - 0.5;
      });

      const chosen = candidates[0];
      groups[chosen].members.push({ ...student, role: null });
    }
  }

  /**
   * Assign anti-stereotype roles across groups, balancing leadership (roles[0])
   * and technical roles (roles[1]) fairly across genders + respecting past history.
   */
  function assignFairRoles(groups, roleList, previousLeaderNames) {
    const prevSet = new Set((previousLeaderNames || []).map((n) => n.toLowerCase().trim()));
    const leaderRole = roleList[0] || 'Ketua Tim';
    const secondRole = roleList[1] || 'Teknis / Eksekutor';

    let leaderP = 0;
    let leaderL = 0;

    // Determine single-gender vs mixed-gender groups first
    const forcedGroups = [];
    const mixedGroups = [];

    groups.forEach((g, idx) => {
      const hasP = g.members.some((m) => m.gender === 'P');
      const hasL = g.members.some((m) => m.gender === 'L');
      if (hasP && hasL) {
        mixedGroups.push(idx);
      } else {
        forcedGroups.push(idx);
      }
    });

    function pickLeaderForGroup(group, preferredGender) {
      let pool = preferredGender
        ? group.members.filter((m) => m.gender === preferredGender)
        : group.members.slice();

      if (pool.length === 0) pool = group.members.slice();
      if (pool.length === 0) return null;

      // Prioritize students who haven't been leader in saved history
      const freshPool = pool.filter((m) => !prevSet.has(m.name.toLowerCase().trim()));
      const finalPool = freshPool.length > 0 ? freshPool : pool;

      // Slight random pick within final pool so every member gets fair chance
      const chosen = finalPool[Math.floor(Math.random() * finalPool.length)];
      chosen.role = leaderRole;
      chosen.isLeader = true;
      if (chosen.gender === 'P') leaderP++;
      else leaderL++;
      return chosen;
    }

    // 1. Assign leaders to single-gender groups first so we know baseline count
    forcedGroups.forEach((idx) => {
      pickLeaderForGroup(groups[idx], null);
    });

    // 2. Assign leaders to mixed-gender groups to equalize P vs L leaders
    const shuffledMixed = shuffle(mixedGroups);
    shuffledMixed.forEach((idx) => {
      let pref;
      if (leaderP < leaderL) pref = 'P';
      else if (leaderL < leaderP) pref = 'L';
      else pref = Math.random() < 0.5 ? 'P' : 'L';
      pickLeaderForGroup(groups[idx], pref);
    });

    // 3. Assign remaining roles anti-stereotypically (especially secondRole e.g. Teknis / Coder)
    let secondP = 0;
    let secondL = 0;

    groups.forEach((g) => {
      const remaining = shuffle(g.members.filter((m) => !m.isLeader));
      if (remaining.length === 0) return;

      // Pick secondRole (e.g., Teknis / Coder) balancing gender across the class
      const hasRemP = remaining.some((m) => m.gender === 'P');
      const hasRemL = remaining.some((m) => m.gender === 'L');

      let secondIdx = 0;
      if (hasRemP && hasRemL) {
        const wantGender = secondP < secondL ? 'P' : secondL < secondP ? 'L' : (Math.random() < 0.5 ? 'P' : 'L');
        const foundIdx = remaining.findIndex((m) => m.gender === wantGender);
        if (foundIdx >= 0) secondIdx = foundIdx;
      }

      const secondMember = remaining.splice(secondIdx, 1)[0];
      secondMember.role = secondRole;
      if (secondMember.gender === 'P') secondP++;
      else secondL++;

      // Assign other roles in shuffled order so gender never maps to stereotype
      const otherRoles = roleList.slice(2);
      remaining.forEach((m, i) => {
        m.role = otherRoles[i % otherRoles.length] || 'Anggota Aktif';
      });
    });

    // Sort members inside each group so Leader always appears at top
    groups.forEach((g) => {
      g.members.sort((a, b) => (b.isLeader ? 1 : 0) - (a.isLeader ? 1 : 0));
    });
  }

  /**
   * Main Setarain Fair Grouping Algorithm
   */
  function generateFairGroups(students, options) {
    const {
      groupCount = 4,
      antiIsolation = true,
      balanceSkill = true,
      assignRoles = true,
      roleList = ['Ketua Tim', 'Teknis / Coder', 'UI/UX & Desain', 'Riset & Presenter'],
      previousLeaderNames = []
    } = options || {};

    const cleanStudents = students.filter((s) => s && s.name && s.name.trim());
    const n = cleanStudents.length;
    const k = Math.max(1, Math.min(groupCount, Math.max(1, Math.floor(n / 2)) || 1));

    const groups = Array.from({ length: k }, (_, i) => ({
      id: i + 1,
      name: `Kelompok ${i + 1}`,
      members: []
    }));

    if (n === 0) return { groups, evaluation: evaluateFairness([], options) };

    const capacities = computeCapacities(n, k);
    const listP = cleanStudents.filter((s) => s.gender === 'P');
    const listL = cleanStudents.filter((s) => s.gender === 'L');

    const minority = listP.length <= listL.length ? listP : listL;
    const majority = listP.length <= listL.length ? listL : listP;

    const allIndices = Array.from({ length: k }, (_, i) => i);

    // Determine allowed groups for minority gender
    let minorityAllowed = allIndices.slice();

    if (antiIsolation && minority.length >= 2 && minority.length < k * 2) {
      // Instead of isolating 1 minority student alone in each group,
      // concentrate minority into floor(minority.length / 2) groups so each gets >= 2!
      const maxPairedGroups = Math.max(1, Math.min(k, Math.floor(minority.length / 2)));
      // Choose largest-capacity groups first (shuffled for variety) so majority isn't solo either
      const shuffledIdx = shuffle(allIndices).sort((a, b) => capacities[b] - capacities[a]);
      minorityAllowed = shuffledIdx.slice(0, maxPairedGroups);
    }

    // 1. Place minority gender first
    distributeBucket(minority, groups, capacities, minorityAllowed, balanceSkill);

    // 2. Place majority gender into remaining slots across all groups,
    // balancing skill & respecting capacities
    let orderedMaj;
    if (balanceSkill) {
      const t3 = shuffle(majority.filter((s) => (s.skill || 2) === 3));
      const t2 = shuffle(majority.filter((s) => (s.skill || 2) === 2));
      const t1 = shuffle(majority.filter((s) => (s.skill || 2) === 1));
      orderedMaj = [...t3, ...t2, ...t1];
    } else {
      orderedMaj = shuffle(majority);
    }

    for (const student of orderedMaj) {
      const candidates = allIndices.filter((idx) => groups[idx].members.length < capacities[idx]);
      if (candidates.length === 0) break;

      candidates.sort((a, b) => {
        // Fill groups with fewer members first, preferring skill balance
        const remA = capacities[a] - groups[a].members.length;
        const remB = capacities[b] - groups[b].members.length;
        if (balanceSkill) {
          const avgA = groups[a].members.length > 0 ? skillSum(groups[a].members) / groups[a].members.length : 0;
          const avgB = groups[b].members.length > 0 ? skillSum(groups[b].members) / groups[b].members.length : 0;
          // Higher skill students go to lower-skill-sum groups
          const sA = skillSum(groups[a].members);
          const sB = skillSum(groups[b].members);
          if (Math.abs(sA - sB) >= 1) return sA - sB;
          if (Math.abs(avgA - avgB) > 0.15) return avgA - avgB;
        }
        if (remA !== remB) return remB - remA;
        return Math.random() - 0.5;
      });

      groups[candidates[0]].members.push({ ...student, role: null });
    }

    // 3. Sort groups neatly so paired/mixed groups appear first cleanly (optional visual polish)
    groups.forEach((g, idx) => {
      g.id = idx + 1;
      g.name = `Kelompok ${idx + 1}`;
    });

    // 4. Assign anti-stereotype roles if enabled
    if (assignRoles) {
      assignFairRoles(groups, roleList, previousLeaderNames);
    }

    const evaluation = evaluateFairness(groups, {
      antiIsolation,
      assignRoles,
      balanceSkill,
      roleList
    });

    return { groups, evaluation };
  }

  /**
   * Generate a pure Naive Random baseline (what ordinary randomizers do!)
   * Used for the "Bandingkan vs Acak Biasa" demo showcase.
   */
  function generateNaiveComparison(students, options) {
    const {
      groupCount = 4,
      assignRoles = true,
      roleList = ['Ketua Tim', 'Teknis / Coder', 'UI/UX & Desain', 'Riset & Presenter']
    } = options || {};

    const cleanStudents = students.filter((s) => s && s.name && s.name.trim());
    const n = cleanStudents.length;
    const k = Math.max(1, Math.min(groupCount, Math.max(1, Math.floor(n / 2)) || 1));

    // Run 1 authentic random shuffle — typical classroom randomizer
    const shuffled = shuffle(cleanStudents);
    const groups = Array.from({ length: k }, (_, i) => ({
      id: i + 1,
      name: `Kelompok ${i + 1}`,
      members: []
    }));

    shuffled.forEach((student, idx) => {
      groups[idx % k].members.push({ ...student, role: null, isLeader: false });
    });

    // Typical classroom bias / naive role assignment (first member or majority bias)
    if (assignRoles) {
      groups.forEach((g) => {
        // In typical unguided classrooms, leader often defaults to first-listed or majority gender
        const sorted = g.members.slice().sort((a, b) => {
          // Slight unguided bias toward majority or random first slot
          if (a.gender !== b.gender && Math.random() < 0.65) {
            return a.gender === 'L' ? -1 : 1;
          }
          return 0;
        });
        sorted.forEach((m, i) => {
          m.role = roleList[i % roleList.length] || 'Anggota';
          m.isLeader = i === 0;
        });
        g.members = sorted;
      });
    }

    const evaluation = evaluateFairness(groups, {
      antiIsolation: true, // Evaluate naive result against the SAME strict fairness standard!
      assignRoles,
      balanceSkill: true,
      roleList
    });

    return { groups, evaluation };
  }

  /**
   * Transparent Mathematical Fairness Evaluator (0–100)
   * Works on BOTH freshly generated groups AND manually swapped groups!
   */
  function evaluateFairness(groups, options) {
    const {
      antiIsolation = true,
      assignRoles = true,
      balanceSkill = true,
      roleList = ['Ketua Tim', 'Teknis / Coder']
    } = options || {};

    const allMembers = groups.flatMap((g) => g.members || []);
    const total = allMembers.length;
    const k = groups.length;

    if (total === 0 || k === 0) {
      return {
        totalScore: 0,
        grade: 'Belum Ada Data',
        gradeTone: 'neutral',
        totalP: 0,
        totalL: 0,
        isolatedCount: 0,
        isolatedStudents: [],
        leaderP: 0,
        leaderL: 0,
        techP: 0,
        techL: 0,
        minAvgSkill: 0,
        maxAvgSkill: 0,
        breakdown: {
          genderScore: 0,
          isolationScore: 0,
          leadershipScore: 0,
          skillScore: 0
        },
        insights: []
      };
    }

    const totalP = countGender(allMembers, 'P');
    const totalL = countGender(allMembers, 'L');
    const hasBothGenders = totalP > 0 && totalL > 0;
    const minorityGender = totalP <= totalL ? 'P' : 'L';
    const minorityTotal = Math.min(totalP, totalL);

    // 1. Isolation Check (25 pts)
    // A student is "isolated" if they are the ONLY person of their gender in a mixed group (size >= 3)
    const isolatedStudents = [];
    groups.forEach((g) => {
      if (g.members.length < 3) return;
      const pCount = countGender(g.members, 'P');
      const lCount = countGender(g.members, 'L');
      if (pCount === 1 && lCount >= 2) {
        const solo = g.members.find((m) => m.gender === 'P');
        isolatedStudents.push({ name: solo.name, gender: 'P', groupName: g.name });
      }
      if (lCount === 1 && pCount >= 2) {
        const solo = g.members.find((m) => m.gender === 'L');
        isolatedStudents.push({ name: solo.name, gender: 'L', groupName: g.name });
      }
    });

    const isolatedCount = isolatedStudents.length;
    const unavoidableSolo = minorityTotal === 1 ? 1 : 0;
    const avoidableIsolated = Math.max(0, isolatedCount - unavoidableSolo);

    let isolationScore = 25;
    if (hasBothGenders) {
      isolationScore = Math.max(0, Math.round(25 - avoidableIsolated * 7));
    }

    // 2. Gender Balance Score (35 pts)
    let genderScore = 35;
    if (hasBothGenders) {
      if (antiIsolation && minorityTotal >= 2 && minorityTotal < k * 2) {
        // In Anti-Isolation pairing mode, ideal distribution puts minority evenly into floor(minority/2) groups (>=2 each)
        const activeMinorityGroups = groups.filter((g) => countGender(g.members, minorityGender) > 0);
        const counts = activeMinorityGroups.map((g) => countGender(g.members, minorityGender));
        const maxC = Math.max(...counts, 0);
        const minC = Math.min(...counts, 0);
        const spreadPenalty = Math.max(0, (maxC - minC - 1) * 6);
        const soloPenalty = avoidableIsolated * 6;
        genderScore = Math.max(8, Math.min(35, 35 - spreadPenalty - soloPenalty));
      } else {
        // Standard proportional variance check
        const idealRatioP = totalP / total;
        const meanAbsDev =
          groups.reduce((acc, g) => {
            const rP = g.members.length ? countGender(g.members, 'P') / g.members.length : 0;
            return acc + Math.abs(rP - idealRatioP);
          }, 0) / k;
        // Max reasonable dev is ~0.45
        genderScore = Math.max(5, Math.round(35 * Math.max(0, 1 - meanAbsDev * 2.1)));
      }
    }

    // 3. Leadership & Anti-Stereotype Role Score (25 pts)
    let leaderP = 0;
    let leaderL = 0;
    let techP = 0;
    let techL = 0;
    const techRoleName = roleList[1] || 'Teknis / Coder';

    groups.forEach((g) => {
      const leader = g.members.find((m) => m.isLeader) || g.members[0];
      if (leader) {
        if (leader.gender === 'P') leaderP++;
        else leaderL++;
      }
      g.members.forEach((m) => {
        if (m.role === techRoleName) {
          if (m.gender === 'P') techP++;
          else techL++;
        }
      });
    });

    let leadershipScore = 25;
    if (assignRoles && hasBothGenders) {
      // Ideal leader balance depends on how many groups actually contain the minority gender
      const groupsWithP = groups.filter((g) => countGender(g.members, 'P') > 0).length;
      const groupsWithL = groups.filter((g) => countGender(g.members, 'L') > 0).length;
      const maxAchievableP = Math.min(Math.ceil(k / 2), groupsWithP);
      const maxAchievableL = Math.min(Math.ceil(k / 2), groupsWithL);

      // Compute shortfall from fair leadership target
      const targetMin = Math.min(Math.floor(k / 2), groupsWithP, groupsWithL);
      const actualMin = Math.min(leaderP, leaderL);
      const leaderGap = Math.max(0, targetMin - actualMin);

      // Bonus check: if mixed groups exist, tech role shouldn't be 100% one gender
      const mixedCount = groups.filter(
        (g) => countGender(g.members, 'P') > 0 && countGender(g.members, 'L') > 0
      ).length;
      let techPenalty = 0;
      if (mixedCount >= 2 && (techP === 0 || techL === 0)) {
        techPenalty = 5;
      }

      leadershipScore = Math.max(4, Math.round(25 - leaderGap * 6.5 - techPenalty));
      // Edge case: if k === 1, full score
      if (k <= 1 || maxAchievableP === 0 || maxAchievableL === 0) leadershipScore = 25;
    }

    // 4. Skill Balance Score (15 pts)
    const avgSkills = groups.map((g) =>
      g.members.length ? skillSum(g.members) / g.members.length : 0
    );
    const minAvgSkill = Math.min(...avgSkills);
    const maxAvgSkill = Math.max(...avgSkills);
    const skillSpread = maxAvgSkill - minAvgSkill;
    const skillScore = balanceSkill
      ? Math.max(3, Math.round(15 * Math.max(0, 1 - Math.max(0, skillSpread - 0.15) * 0.75)))
      : 15;

    const totalScore = Math.min(100, Math.max(0, genderScore + isolationScore + leadershipScore + skillScore));

    let grade = 'Sangat Adil';
    let gradeTone = 'excellent';
    if (totalScore < 65) {
      grade = 'Perlu Penyesuaian';
      gradeTone = 'danger';
    } else if (totalScore < 82) {
      grade = 'Cukup Adil';
      gradeTone = 'warning';
    } else if (totalScore < 92) {
      grade = 'Adil & Setara';
      gradeTone = 'good';
    }

    // Construct human-readable insights
    const insights = [];
    if (avoidableIsolated === 0) {
      insights.push({
        type: 'good',
        text:
          unavoidableSolo > 0
            ? 'Perlindungan optimal: 1 siswa minoritas tunggal tak terhindarkan karena total hanya 1 orang di kelas.'
            : '0 siswa terisolasi sendirian dalam gender minoritas — lingkungan diskusi lebih aman & setara.'
      });
    } else {
      insights.push({
        type: 'warn',
        text: `Terdeteksi ${avoidableIsolated} siswa berada sendirian sebagai gender minoritas di kelompoknya. Aktifkan Mode Anti-Isolasi atau tukar anggota.`
      });
    }

    if (assignRoles && hasBothGenders) {
      insights.push({
        type: Math.abs(leaderP - leaderL) <= 1 ? 'good' : 'warn',
        text: `Kepemimpinan kelas: ${leaderP} Ketua Perempuan & ${leaderL} Ketua Laki-laki (peran ${techRoleName}: ${techP} P · ${techL} L).`
      });
    }

    if (balanceSkill) {
      insights.push({
        type: skillSpread <= 0.45 ? 'good' : 'warn',
        text: `Pemerataan kemampuan: rata-rata skill antar kelompok ${minAvgSkill.toFixed(1)} – ${maxAvgSkill.toFixed(1)} (selisih ${skillSpread.toFixed(2)}).`
      });
    }

    return {
      totalScore,
      grade,
      gradeTone,
      totalP,
      totalL,
      isolatedCount,
      avoidableIsolated,
      isolatedStudents,
      leaderP,
      leaderL,
      techP,
      techL,
      minAvgSkill,
      maxAvgSkill,
      breakdown: {
        genderScore,
        isolationScore,
        leadershipScore,
        skillScore
      },
      insights
    };
  }

  /**
   * Smart Bulk Text Parser (from Absen / Excel / WhatsApp lists)
   * Supports lines like:
   * - "Khalila Adzani, P, Mahir"
   * - "1. Rafif Arga - L - 3"
   * - "Aisyah Nur (P)"
   * - "Budi Santoso" (defaults to L, user can toggle easily)
   */
  function parseBulkRoster(rawText) {
    const lines = rawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const parsed = [];
    for (const line of lines) {
      // Remove leading numbering like "1. ", "02) ", "- "
      let cleaned = line.replace(/^\s*(\d+[\.\)\-\s]+|[-•*]\s+)/, '').trim();
      if (!cleaned) continue;

      let gender = null;
      let skill = 2;

      // Detect gender markers
      const parenMatch = cleaned.match(/\((P|L|Perempuan|Laki-laki|Cewek|Cowok|W|M|F)\)/i);
      if (parenMatch) {
        const g = parenMatch[1].toUpperCase();
        gender = ['P', 'PEREMPUAN', 'CEWEK', 'W', 'F'].includes(g) ? 'P' : 'L';
        cleaned = cleaned.replace(parenMatch[0], '').trim();
      }

      // Split by comma, semicolon, tab, or " - "
      const parts = cleaned
        .split(/[,;\t]|(?:\s+-\s+)/)
        .map((p) => p.trim())
        .filter(Boolean);

      const name = parts[0] || cleaned;
      for (let i = 1; i < parts.length; i++) {
        const tok = parts[i].toUpperCase();
        if (['P', 'PR', 'PEREMPUAN', 'CEWEK', 'WANITA', 'F', 'FEMALE'].includes(tok)) {
          gender = 'P';
        } else if (['L', 'LK', 'LAKI', 'LAKI-LAKI', 'COWOK', 'PRIA', 'M', 'MALE'].includes(tok)) {
          gender = 'L';
        } else if (['3', 'MAHIR', 'TINGGI', 'HIGH', 'EXPERT'].includes(tok)) {
          skill = 3;
        } else if (['1', 'DASAR', 'PEMULA', 'LOW', 'BASIC'].includes(tok)) {
          skill = 1;
        } else if (['2', 'MENENGAH', 'SEDANG', 'MEDIUM'].includes(tok)) {
          skill = 2;
        }
      }

      if (!gender) {
        // Helpful heuristic for common Indonesian female endings if omitted, still 1-click editable!
        const firstWord = name.split(/\s+/)[0].toLowerCase();
        const femaleHints = ['aisyah', 'putri', 'siti', 'dewi', 'nur', 'sri', 'ayu', 'nadia', 'hana', 'farah', 'khalila', 'aulia', 'cinta', 'dea', 'intan', 'salsa', 'rani', 'anisa', 'dina', 'gita', 'kayla', 'nayla', 'syifa', 'zahra', 'bella', 'amelia', 'nabila', 'salma', 'tiara', 'wulan', 'fitri', 'rahma'];
        gender = femaleHints.some((h) => firstWord.includes(h)) ? 'P' : 'L';
      }

      parsed.push({
        id: 'stu-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
        name,
        gender,
        skill
      });
    }

    return parsed;
  }

  return {
    generateFairGroups,
    generateNaiveComparison,
    evaluateFairness,
    parseBulkRoster
  };
})();
