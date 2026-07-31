/**
 * SimulationEngine v2.0 — 华桥国际留学中国 数值模拟引擎
 * 
 * 纯数值验证引擎，无 UI 依赖。
 * 实现每学期 8 阶段循环：外部事件 → 大学满意度 → 谈判 → 获客漏斗 → 顾问分配 → 服务交付 → 财务结算 → KPI汇总
 * 
 * 用法：
 *   node engine.js [difficulty]   # 单次运行，difficulty 默认 standard
 */

import params from './params.json';

// === 中文大学名生成 ===
const UNI_CITIES = [
  '北京', '上海', '广州', '南京', '武汉', '西安', '成都', '杭州', '长沙', '天津',
  '重庆', '哈尔滨', '沈阳', '大连', '厦门', '青岛', '济南', '郑州', '合肥', '南昌',
  '昆明', '贵阳', '南宁', '兰州', '太原', '长春', '苏州', '宁波', '福州', '深圳',
  '石家庄', '呼和浩特', '银川', '西宁', '拉萨', '海口', '乌鲁木齐', '温州', '东莞', '佛山',
  '常州', '无锡', '徐州', '扬州', '淄博', '威海', '桂林', '洛阳', '岳阳', '衡阳'
];

const UNI_TYPES = [
  '大学', '理工大学', '科技大学', '工业大学', '师范大学', '医科大学', '农业大学',
  '财经大学', '外国语大学', '交通大学', '邮电大学', '海洋大学', '石油大学'
];

const TIER1_NAMES = [
  '清华大学', '北京大学', '复旦大学', '上海交通大学', '浙江大学', '南京大学',
  '武汉大学', '华中科技大学', '中山大学', '中国科学技术大学'
];

function generateUniName() {
  const city = UNI_CITIES[Math.floor(Math.random() * UNI_CITIES.length)];
  const type = UNI_TYPES[Math.floor(Math.random() * UNI_TYPES.length)];
  return city + type;
}


/**
 * Seeded PRNG — mulberry32
 */
class SeededRandom {
  constructor(seed) {
    this.seed = seed != null ? seed : Date.now();
  }

  next() {
    let t = (this.seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  int(min, max) {
    return Math.floor(this.next() * (max - min + 1)) + min;
  }

  /** Box-Muller 正态分布 */
  normal(mean = 0, stddev = 1) {
    const u1 = this.next();
    const u2 = this.next();
    const z = Math.sqrt(-2 * Math.log(u1 || 0.0001)) * Math.cos(2 * Math.PI * u2);
    return mean + z * stddev;
  }

  pick(items) {
    return items[Math.floor(this.next() * items.length)];
  }

  /** 加权随机选择，weights 为数值数组 */
  pickWeighted(items, weights) {
    const total = weights.reduce((a, b) => a + b, 0);
    let r = this.next() * total;
    for (let i = 0; i < items.length; i++) {
      r -= weights[i];
      if (r <= 0) return items[i];
    }
    return items[items.length - 1];
  }
}


// === 主引擎 ===
class SimulationEngine {
  constructor(options = {}) {
    this.params = params;
    this.difficulty = options.difficulty || 'standard';
    this.seed = options.seed != null ? options.seed : Date.now();
    this.rng = new SeededRandom(this.seed);
    this.traces = [];
    this.loseReason = null;

    this._initState();
    this._initUniversityPool();
  }

  // ========== 初始化 ==========

  _initState() {
    const dm = this.params.difficulty_modifiers[this.difficulty];
    if (!dm) throw new Error(`Unknown difficulty: ${this.difficulty}`);

    this.state = {
      semester: 0,
      cash: dm.starting_cash,
      reputation: 50,
      cumulative_profit: 0,
      cumulative_students: 0,
      total_alumni: 0,
      bankruptcy_counter: 0,
      complaint_counter: 0,
      complaint_rate_history: [],

      consultants: [],
      support_staff: [],
      tech_platforms: [],
      active_channels: [],
      active_events: [],
      loans: [],
      funding_taken: [],

      // 追踪满意度历史
      uni_satisfaction_history: [],
      alumni_satisfaction_history: [],
    };

    // 初始化顾问
    for (let i = 0; i < (dm.starting_consultants_junior || 0); i++) {
      this.state.consultants.push({ type: 'junior', id: `c_junior_${i}` });
    }
    for (let i = 0; i < (dm.starting_consultants_senior || 0); i++) {
      this.state.consultants.push({ type: 'senior', id: `c_senior_${i}` });
    }
  }

  _initUniversityPool() {
    const dm = this.params.difficulty_modifiers[this.difficulty];
    this.state.universities = [];

    // Tier 1: 10 所
    for (let i = 0; i < 10; i++) {
      this.state.universities.push(this._createUni('tier1', TIER1_NAMES[i]));
    }

    // Tier 2: 15 所
    for (let i = 0; i < 15; i++) {
      this.state.universities.push(this._createUni('tier2', generateUniName()));
    }

    // Tier 3: 25 所
    const usedNames = new Set(this.state.universities.map(u => u.name));
    for (let i = 0; i < 25; i++) {
      let name;
      do { name = generateUniName(); } while (usedNames.has(name));
      usedNames.add(name);
      this.state.universities.push(this._createUni('tier3', name));
    }

    // 应用初始合作大学
    if (dm.starting_universities_t2) {
      const t2Unis = this.state.universities.filter(u => u.tier === 'tier2' && u.stage === 'none');
      for (let i = 0; i < Math.min(dm.starting_universities_t2, t2Unis.length); i++) {
        t2Unis[i].stage = 'trial';
        t2Unis[i].satisfaction = 60;
      }
    }
    if (dm.starting_universities_t3) {
      const t3Unis = this.state.universities.filter(u => u.tier === 'tier3' && u.stage === 'none');
      for (let i = 0; i < Math.min(dm.starting_universities_t3, t3Unis.length); i++) {
        t3Unis[i].stage = 'trial';
        t3Unis[i].satisfaction = 60;
      }
    }
  }

  _createUni(tier, name) {
    const t = this.params.university_tiers[tier];
    return {
      id: `uni_${name.replace(/\s/g, '_')}`,
      name,
      tier,
      capacity: t.base_capacity + Math.floor(this.rng.normal(0, t.base_capacity * 0.2)),
      willingness: Math.max(0, Math.min(100, t.base_willingness + this.rng.normal(0, 15))),
      stage: 'none',
      satisfaction: 50 + this.rng.normal(0, 10),
      negotiation_cooldown: 0,
    };
  }

  // ========== 主循环 ==========

  run() {
    this.traces = [];
    const totalSems = this.params.meta.semesters;

    for (let sem = 1; sem <= totalSems; sem++) {
      this.state.semester = sem;

      const phase1 = this._processExternalEvents(sem);
      const phase2 = this._updateUniversitySatisfaction(phase1);
      const phase3 = this._negotiatePartnerships(phase1);
      const phase4 = this._runAcquisitionFunnel(phase1);
      const phase5 = this._assignConsultants(phase4);
      const phase6 = this._deliverServices(phase4, phase5);
      const phase7 = this._settleFinances(phase4, phase6, phase3);
      const phase8 = this._computeKPIs(phase4, phase6, phase7);
      const phase9 = this._makeAIDecisions(phase8);

      const trace = {
        sem,
        events: phase1,
        uni_satisfaction: phase2,
        negotiation: phase3,
        acquisition: phase4,
        consultant_assignment: phase5,
        service_delivery: phase6,
        finance: phase7,
        kpis: phase8,
        ai_decisions: phase9,
        universities: this._snapshotUniversities(),
      };

      this.traces.push(trace);

      // 检查失败条件
      if (this._checkLoseConditions()) {
        trace.game_over = true;
        trace.game_over_reason = this.loseReason;
        break;
      }
    }

    const won = this._checkWinConditions();
    const finalReason = this.loseReason || (won ? null : 'time_expired');

    return {
      difficulty: this.difficulty,
      seed: this.seed,
      total_semesters: this.traces.length,
      won,
      win_reason: won ? this._getWinReason() : null,
      lose_reason: finalReason,
      final_state: this._snapshotState(),
      traces: this.traces,
      summary: this._buildSummary(won),
    };
  }

  // ========== Phase 1: 外部事件 ==========

  _processExternalEvents(sem) {
    const dm = this.params.difficulty_modifiers[this.difficulty];
    const evtParam = this.params.external_events;
    const triggered = [];

    // 1. 推进已激活事件的计时
    for (const evt of this.state.active_events) {
      evt.remaining--;
    }
    // 清理过期事件
    this.state.active_events = this.state.active_events.filter(e => e.remaining > 0);

    // 2. 掷骰：新的随机事件
    for (const [key, def] of Object.entries(evtParam)) {
      if (def.scripted_sem != null) continue; // 脚本事件不随机触发

      const prob = def.probability * dm.event_probability_multiplier;
      if (this.rng.next() < prob) {
        // 检查是否已在生效中
        const alreadyActive = this.state.active_events.some(e => e.key === key);
        if (!alreadyActive) {
          const duration = typeof def.duration_sem === 'object'
            ? this.rng.int(def.duration_sem.min, def.duration_sem.max)
            : def.duration_sem;
          this.state.active_events.push({ key, remaining: duration });
          triggered.push({ key, type: 'random', duration });
        }
      }
    }

    // 3. 脚本事件
    for (const [key, def] of Object.entries(evtParam)) {
      if (def.scripted_sem === sem) {
        const alreadyActive = this.state.active_events.some(e => e.key === key);
        if (!alreadyActive) {
          this.state.active_events.push({ key, remaining: def.duration_sem });
          triggered.push({ key, type: 'scripted', duration: def.duration_sem });
        }
      }
    }

    // 4. 新手难度：压制负面事件
    if (dm.forced_good_events) {
      const negatives = ['diplomatic_tension', 'visa_tighten', 'global_recession', 'competitor_policy'];
      this.state.active_events = this.state.active_events.filter(e => !negatives.includes(e.key));
    }

    // 5. 汇总当前事件效应
    const effects = this._computeEventEffects();

    return {
      sem,
      triggered,
      active: this.state.active_events.map(e => ({ key: e.key, remaining: e.remaining })),
      effects,
    };
  }

  _computeEventEffects() {
    const evtParam = this.params.external_events;
    const effects = {
      application_mod: 1.0,
      visa_mod: 1.0,
      sensitivity_mod: 1.0,
      satisfaction_drop: 0,
      self_funded_drop: 0,
      scholarship_demand_boost: 0,
      border_closure: false,
      online_only: false,
      marketing_cofund: 0,
      csc_quota_boost: 0,
      reputation_boost: 0,
      target_regions: null,
      target_tiers: null,
      quota_reduction: 0,
      application_boost: 0,
    };

    for (const evt of this.state.active_events) {
      const def = evtParam[evt.key];
      if (!def) continue;

      if (def.application_drop) {
        const drop = typeof def.application_drop === 'object'
          ? this.rng.next() * (def.application_drop.max - def.application_drop.min) + def.application_drop.min
          : def.application_drop;
        effects.application_mod *= (1 - drop);
      }
      if (def.visa_rate_drop) effects.visa_mod *= (1 - def.visa_rate_drop);
      if (def.visa_rate_boost) effects.visa_mod *= (1 + def.visa_rate_boost);
      if (def.sensitivity_boost) effects.sensitivity_mod *= (1 + def.sensitivity_boost);
      if (def.satisfaction_drop) effects.satisfaction_drop += def.satisfaction_drop;
      if (def.self_funded_drop) effects.self_funded_drop += def.self_funded_drop;
      if (def.scholarship_demand_boost) effects.scholarship_demand_boost += def.scholarship_demand_boost;
      if (def.border_closure) effects.border_closure = true;
      if (def.online_only) effects.online_only = true;
      if (def.marketing_cofund) effects.marketing_cofund += def.marketing_cofund;
      if (def.csc_quota_boost) effects.csc_quota_boost += def.csc_quota_boost;
      if (def.reputation_boost) effects.reputation_boost += def.reputation_boost;
      if (def.target_regions) effects.target_regions = def.target_regions;
      if (def.application_boost) effects.application_boost += def.application_boost;
      if (def.target_tiers) effects.target_tiers = def.target_tiers;
      if (def.quota_reduction) effects.quota_reduction += def.quota_reduction;
    }

    return effects;
  }

  // ========== Phase 2: 大学满意度更新 ==========

  _updateUniversitySatisfaction(eventPhase) {
    const eff = eventPhase.effects;
    const hasPartnerCRM = this.state.tech_platforms.includes('partner_crm');
    const pcrm = this.params.tech_platforms.partner_crm;
    const decayReduction = hasPartnerCRM ? pcrm.uni_satisfaction_decay_reduction : 0;

    const updates = [];
    for (const uni of this.state.universities) {
      if (uni.stage === 'none') continue;

      // 基础衰减
      let delta = -2 * (1 - decayReduction);

      // 事件冲击
      delta -= eff.satisfaction_drop * 10;

      // 声誉加成
      delta += (this.state.reputation - 50) * 0.02;

      // 如果有合作冷却，降得更快
      if (uni.negotiation_cooldown > 0) {
        uni.negotiation_cooldown--;
        delta -= 1;
      }

      uni.satisfaction = Math.max(0, Math.min(100, uni.satisfaction + delta));

      // 满意度低于阈值 → 关系降级
      const degraded = false;
      const thresholds = { exclusive: 30, strategic: 25, deep: 20, formal: 15, trial: 10, initial_contact: 5 };
      const stageOrder = ['none', 'initial_contact', 'trial', 'formal', 'deep', 'strategic', 'exclusive'];
      const currentIdx = stageOrder.indexOf(uni.stage);
      if (currentIdx > 1 && uni.satisfaction < (thresholds[uni.stage] || 5)) {
        uni.stage = stageOrder[currentIdx - 1];
        uni.satisfaction = 30;
        updates.push({ uni: uni.name, event: 'degraded', to: uni.stage, satisfaction: uni.satisfaction });
      }

      if (!degraded && delta !== 0) {
        updates.push({ uni: uni.name, satisfaction_delta: +delta.toFixed(1), new_satisfaction: +uni.satisfaction.toFixed(1) });
      }
    }

    this.state.uni_satisfaction_history.push({
      sem: this.state.semester,
      avg: this._avgUniSatisfaction(),
    });

    return { updates };
  }

  _avgUniSatisfaction() {
    const partners = this.state.universities.filter(u => u.stage !== 'none');
    if (partners.length === 0) return 0;
    return partners.reduce((s, u) => s + u.satisfaction, 0) / partners.length;
  }

  // ========== Phase 3: 谈判与续约 ==========

  _negotiatePartnerships(eventPhase, playerTargets = null) {
    const maxSlots = this.params.financial.max_negotiation_slots_per_sem;
    const dm = this.params.difficulty_modifiers[this.difficulty];
    const results = [];
    let negotiationCost = 0;
    let slotsUsed = 0;

    let targets;
    if (playerTargets && playerTargets.length > 0) {
      // 玩家模式：使用玩家选择的目标
      targets = playerTargets
        .map(id => this.state.universities.find(u => u.id === id))
        .filter(u => u && u.stage !== 'exclusive' && u.negotiation_cooldown === 0 && u.willingness > 0);
    } else {
      // AI 模式：自动选择
      targets = this.state.universities
        .filter(u => u.stage !== 'exclusive' && u.negotiation_cooldown === 0 && u.willingness > 0)
        .sort((a, b) => {
          const tierOrder = { tier1: 3, tier2: 2, tier3: 1 };
          const tierDiff = (tierOrder[b.tier] || 0) - (tierOrder[a.tier] || 0);
          if (tierDiff !== 0) return tierDiff;
          return b.willingness - a.willingness;
        });
    }

    // 如果是 nightmare，竞争对手更激进：抢走部分高意愿大学
    const competitorAggression = dm.competitor_aggression || 0;
    if (competitorAggression > 0) {
      const stealCount = Math.floor(targets.length * 0.1 * competitorAggression);
      for (let i = 0; i < Math.min(stealCount, targets.length); i++) {
        const idx = targets.length - 1 - i; // 抢走最低意愿的
        if (idx >= 0) targets[idx].negotiation_cooldown = this.rng.int(1, 3);
      }
    }

    for (const uni of targets) {
      if (slotsUsed >= maxSlots) break;
      if (this.state.cash < this.params.financial.negotiation_travel_cost) break;

      slotsUsed++;
      negotiationCost += this.params.financial.negotiation_travel_cost;

      const t = this.params.university_tiers[uni.tier];
      let difficulty = t.negotiation_difficulty;

      // 跨层级推荐：有同地区高层级合作大学 → 降低谈判难度
      const sameRegionPartners = this.state.universities.filter(
        u => u.stage !== 'none' && u.tier !== uni.tier &&
             ['tier1', 'tier2'].includes(u.tier)
      ).length;
      if (sameRegionPartners > 0 && uni.tier === 'tier3') {
        difficulty *= 0.8;
      }

      // 声誉影响力增强
      const reputationBonus = this.state.reputation * 0.5;
      const roll = this.rng.next() * 100;

      if (roll < difficulty - reputationBonus) {
        // 谈判失败
        uni.negotiation_cooldown = this.rng.int(1, 3);
        uni.willingness = Math.max(0, uni.willingness - this.rng.int(5, 20));
        results.push({ uni: uni.name, result: 'failed', new_willingness: uni.willingness });
      } else {
        // 谈判成功，推进一个阶段
        const stageOrder = ['none', 'initial_contact', 'trial', 'formal', 'deep', 'strategic', 'exclusive'];
        const curIdx = stageOrder.indexOf(uni.stage);
        uni.stage = stageOrder[curIdx + 1];
        uni.satisfaction = Math.min(100, uni.satisfaction + 15);
        uni.willingness = Math.max(0, uni.willingness - 10); // 签了约反而降意愿（越高级越难升）
        results.push({ uni: uni.name, result: 'success', new_stage: uni.stage });
      }
    }

    return { results, slots_used: slotsUsed, cost: negotiationCost };
  }

  // ========== Phase 4: 获客漏斗 ==========

  _runAcquisitionFunnel(eventPhase) {
    const dm = this.params.difficulty_modifiers[this.difficulty];
    const eff = eventPhase.effects;

    // 计算大学总配额
    const quotaByTier = { tier1: 0, tier2: 0, tier3: 0 };
    let totalQuota = 0;
    for (const uni of this.state.universities) {
      if (uni.stage === 'none') continue;
      const stageDef = this.params.partnership_stages[uni.stage];
      const q = Math.floor(uni.capacity * stageDef.quota_multiplier);
      quotaByTier[uni.tier] += q;
      totalQuota += q;
    }

    // 事件配额削减
    if (eff.quota_reduction > 0) {
      for (const tier of ['tier1', 'tier2', 'tier3']) {
        quotaByTier[tier] = Math.floor(quotaByTier[tier] * (1 - eff.quota_reduction));
      }
      totalQuota = quotaByTier.tier1 + quotaByTier.tier2 + quotaByTier.tier3;
    }

    // 逐区域逐渠道计算漏斗
    const funnel = {};
    let totalLeads = 0;
    let totalApplicants = 0;

    for (const [regionKey, region] of Object.entries(this.params.source_regions)) {
      funnel[regionKey] = {};
      // 人口池
      const poolSize = Math.floor(
        region.base_pool_per_sem *
        Math.pow(region.growth_trend, this.state.semester) *
        eff.application_mod *
        dm.application_boost
      );

      // 特殊事件区域定向
      let regionalBoost = 1.0;
      if (eff.target_regions && eff.target_regions.includes(regionKey)) {
        regionalBoost += eff.application_boost;
      }
      if (eff.border_closure) {
        regionalBoost *= 0.1; // 边境关闭，几乎归零
      }

      for (const [chKey, chDef] of Object.entries(this.params.acquisition_channels)) {
        // 渠道是否激活
        const isActive = this.state.active_channels.includes(chKey) || chKey === 'referral';
        if (!isActive && chKey !== 'csc') continue; // CSC 始终可用但有限额

        // 推荐渠道：需要校友基数
        if (chKey === 'referral' && this.state.total_alumni < (chDef.requires_alumni_base || 200)) {
          continue;
        }

        const pref = region.channel_preference[chKey] || 1.0;
        const conversionBase = chDef.base_conversion;

        // 渠道触达人数
        const reach = poolSize * pref * regionalBoost;
        // 转为申请人
        const applicants = Math.floor(reach * conversionBase);

        // CSC 限额
        let effectiveApplicants = applicants;
        if (chKey === 'csc') {
          const cscLimit = (chDef.quota_limit || 30) + eff.csc_quota_boost;
          effectiveApplicants = Math.min(applicants, cscLimit);
        }

        funnel[regionKey][chKey] = {
          pool: poolSize,
          regional_boost: +regionalBoost.toFixed(2),
          reach: Math.floor(reach),
          applicants: effectiveApplicants,
        };

        totalLeads += reach;
        totalApplicants += effectiveApplicants;
      }
    }

    // 分配到大学层级
    const dist = this._distributeApplicants(totalApplicants, quotaByTier, eff);
    const enrolled = dist.tier1_enrolled + dist.tier2_enrolled + dist.tier3_enrolled;

    return {
      funnel,
      total_leads: Math.floor(totalLeads),
      total_applicants: totalApplicants,
      total_offers: dist.total_offers,
      total_enrolled: enrolled,
      quota_total: totalQuota,
      quota_by_tier: quotaByTier,
      distribution: dist,
    };
  }

  _distributeApplicants(totalApplicants, quotaByTier, effects) {
    const tierWeights = { tier1: 0.15, tier2: 0.35, tier3: 0.50 };
    // 事件影响：竞品留学政策影响 tier1/2
    if (effects.target_tiers) {
      for (const t of effects.target_tiers) {
        tierWeights[t] *= 0.7;
      }
    }

    // 各层级申请量
    const totalWeight = tierWeights.tier1 + tierWeights.tier2 + tierWeights.tier3;
    const appsByTier = {
      tier1: Math.floor(totalApplicants * (tierWeights.tier1 / totalWeight)),
      tier2: Math.floor(totalApplicants * (tierWeights.tier2 / totalWeight)),
      tier3: Math.floor(totalApplicants * (tierWeights.tier3 / totalWeight)),
    };

    // 各层级录取率
    const offerRates = {
      tier1: 0.35, // 985 竞争激烈
      tier2: 0.60,
      tier3: 0.80,
    };

    // 技术加成
    if (this.state.tech_platforms.includes('ai_matching')) {
      const bonus = this.params.tech_platforms.ai_matching.offer_rate_bonus;
      for (const t of ['tier1', 'tier2', 'tier3']) offerRates[t] = Math.min(0.95, offerRates[t] + bonus);
    }

    const offersByTier = {};
    const enrolledByTier = {};
    let totalOffers = 0;

    for (const tier of ['tier1', 'tier2', 'tier3']) {
      offersByTier[tier] = Math.floor(appsByTier[tier] * offerRates[tier]);
      enrolledByTier[tier] = Math.min(offersByTier[tier], quotaByTier[tier] || 0);
      totalOffers += offersByTier[tier];
    }

    return {
      apps_by_tier: appsByTier,
      offer_rates: offerRates,
      offers_by_tier: offersByTier,
      tier1_enrolled: enrolledByTier.tier1,
      tier2_enrolled: enrolledByTier.tier2,
      tier3_enrolled: enrolledByTier.tier3,
      total_offers: totalOffers,
    };
  }

  // ========== Phase 5: 顾问产能分配 ==========

  _assignConsultants(acquisition) {
    const enrolled = acquisition.total_enrolled;
    const strategy = this.params.player_ai_strategy;
    const mix = strategy.service_mix;

    // 计算各套餐学生数
    const byPackage = {};
    for (const [pkg, ratio] of Object.entries(mix)) {
      byPackage[pkg] = Math.floor(enrolled * ratio);
    }

    // 校验 non-profit 上限
    const npDef = this.params.service_packages.nonprofit;
    if (npDef.max_ratio) {
      const maxNP = Math.floor(enrolled * npDef.max_ratio);
      byPackage.nonprofit = Math.min(byPackage.nonprofit || 0, maxNP);
    }

    // 计算所需产能
    let totalEffort = 0;
    for (const [pkg, count] of Object.entries(byPackage)) {
      totalEffort += count * (this.params.service_packages[pkg]?.advisor_effort || 0);
    }

    // 实际可用产能
    let availableCapacity = 0;
    for (const c of this.state.consultants) {
      availableCapacity += this.params.consultant_levels[c.type].capacity_per_sem;
    }
    // 支持人员不直接增加产能，他们处理辅助工作

    // CRM 提升产能
    if (this.state.tech_platforms.includes('crm')) {
      availableCapacity *= (1 + this.params.tech_platforms.crm.capacity_bonus);
    }

    const capacityUtilization = availableCapacity > 0 ? totalEffort / availableCapacity : 0;
    const shortages = Math.max(0, totalEffort - availableCapacity);

    // 如果产能不足，按比例缩减（优先保留 basic 和 nonprofit）
    let effectiveByPackage = { ...byPackage };
    if (shortages > 0 && totalEffort > 0) {
      const scaleDown = availableCapacity / totalEffort;
      for (const pkg of Object.keys(effectiveByPackage)) {
        if (pkg === 'basic' || pkg === 'nonprofit') continue; // 优先保证基础
        effectiveByPackage[pkg] = Math.floor(effectiveByPackage[pkg] * scaleDown);
      }
    }

    const actualServed = Object.values(effectiveByPackage).reduce((a, b) => a + b, 0);

    return {
      enrolled,
      by_package: byPackage,
      effective_by_package: effectiveByPackage,
      total_effort: +totalEffort.toFixed(1),
      available_capacity: +availableCapacity.toFixed(1),
      capacity_utilization: +capacityUtilization.toFixed(2),
      shortages: +shortages.toFixed(1),
      actual_served: actualServed,
    };
  }

  // ========== Phase 6: 服务交付 ==========

  _deliverServices(acquisition, assignment) {
    const effective = assignment.effective_by_package;
    const results = [];
    let totalQualityScore = 0;
    let totalServed = 0;
    let totalRefunds = 0;

    for (const [pkg, count] of Object.entries(effective)) {
      if (count <= 0) continue;
      const pkgDef = this.params.service_packages[pkg];
      if (!pkgDef) continue;

      // 学生质量：正态分布
      const avgQuality = this.rng.normal(55, 12);
      // 顾问质量加成
      let consultantQualityEffect = 1.0;
      if (this.state.consultants.length > 0) {
        const avgEffect = this.state.consultants.reduce(
          (s, c) => s + this.params.consultant_levels[c.type].quality_effect, 0
        ) / this.state.consultants.length;
        consultantQualityEffect = avgEffect;
      }

      const offerRateEffect = pkgDef.offer_rate_bonus || 0;
      const qualityScore = Math.min(100, avgQuality * consultantQualityEffect + offerRateEffect * 20);

      // 退款率
      let refundRate = this.params.financial.refund_rate_base;
      if (qualityScore < 50) {
        refundRate += (50 - qualityScore) * this.params.financial.refund_rate_per_quality_below_50;
      }
      const refunds = Math.floor(count * refundRate);

      results.push({
        package: pkg,
        count,
        avg_quality: +avgQuality.toFixed(1),
        consultant_effect: +consultantQualityEffect.toFixed(2),
        quality_score: +qualityScore.toFixed(1),
        refund_rate: +(refundRate * 100).toFixed(1),
        refunds,
      });

      totalQualityScore += qualityScore * count;
      totalServed += count;
      totalRefunds += refunds;
    }

    const avgQualityScore = totalServed > 0 ? totalQualityScore / totalServed : 0;

    // 口碑：影响声誉
    // 增强声誉计算
    const rep = this.params.financial.reputation;
    let reputationDelta = 0;

    // 基础质量驱动
    if (avgQualityScore > rep.base_quality_threshold_high) {
      reputationDelta = rep.delta_per_quality_high;
    } else if (avgQualityScore > rep.base_quality_threshold_mid) {
      reputationDelta = rep.delta_per_quality_mid;
    } else if (avgQualityScore > rep.base_quality_threshold_low) {
      reputationDelta = rep.delta_per_quality_low;
    } else {
      reputationDelta = rep.delta_per_quality_bad;
    }

    // 校友规模惯性：每100名历史校友 +0.5 声誉/学期
    reputationDelta += Math.floor(this.state.total_alumni / 100) * rep.alumni_momentum_per_100;

    // Tier1 合作伙伴的声望加成
    const tier1Partners = this.state.universities.filter(u => u.stage !== 'none' && u.tier === 'tier1').length;
    reputationDelta += tier1Partners * rep.tier1_partner_prestige;

    // 技术平台：学员门户品牌曝光
    if (this.state.tech_platforms.includes('student_portal')) {
      reputationDelta += rep.student_portal_bonus;
    }

    // 校友推荐网络效应（>500 校友后触发）
    if (this.state.total_alumni > rep.alumni_network_threshold) {
      reputationDelta += rep.alumni_network_bonus;
    }

    // 软上限：声誉超过 85 后增长减半
    if (this.state.reputation > rep.reputation_ceiling_soft_cap && reputationDelta > 0) {
      reputationDelta *= rep.ceiling_penalty_factor;
    }

    // 噩梦难度：被动声誉衰减
    const dm = this.params.difficulty_modifiers[this.difficulty];
    if (dm.reputation_decay) {
      reputationDelta -= dm.reputation_decay;
    }

    // 随机抖动
    reputationDelta += this.rng.normal(0, rep.random_jitter);

    this.state.reputation = Math.max(0, Math.min(100, this.state.reputation + reputationDelta));

    // 投诉率追踪
    const complaintRate = totalServed > 0 ? totalRefunds / totalServed : 0;
    this.state.complaint_rate_history.push(complaintRate);
    if (complaintRate > 0.30) {
      this.state.complaint_counter++;
    } else {
      this.state.complaint_counter = Math.max(0, this.state.complaint_counter - 1);
    }

    // 校友累积
    this.state.total_alumni += totalServed;
    this.state.alumni_satisfaction_history.push(avgQualityScore);

    return {
      results,
      total_served: totalServed,
      total_refunds: totalRefunds,
      avg_quality_score: +avgQualityScore.toFixed(1),
      reputation_delta: reputationDelta,
      new_reputation: this.state.reputation,
      complaint_rate: +complaintRate.toFixed(3),
    };
  }

  // ========== Phase 7: 财务结算 ==========

  _settleFinances(acquisition, delivery, negotiation) {
    const fin = this.params.financial;
    const dm = this.params.difficulty_modifiers[this.difficulty];
    const strategy = this.params.player_ai_strategy;
    const actualServed = delivery.total_served;

    // === 收入 ===
    // 1. 服务费
    let serviceRevenue = 0;
    for (const [pkg, count] of Object.entries(delivery.effective_by_package || {})) {
      serviceRevenue += count * (this.params.service_packages[pkg]?.price || 0);
    }
    // 减去退款
    const refundAmount = delivery.total_refunds * 3000; // 平均退款额
    serviceRevenue -= refundAmount;

    // 2. 大学佣金
    let commissionRevenue = 0;
    const enrolled = actualServed;
    // 按大学层级分布估算佣金
    const dist = acquisition.distribution;
    for (const tier of ['tier1', 'tier2', 'tier3']) {
      const tierEnrolled = dist[`${tier}_enrolled`] || 0;
      const baseComm = this.params.university_tiers[tier].base_commission;
      // 取该层级大学的平均阶段乘数
      const tierUnis = this.state.universities.filter(u => u.tier === tier && u.stage !== 'none');
      if (tierUnis.length > 0) {
        const avgStageMult = tierUnis.reduce(
          (s, u) => s + (this.params.partnership_stages[u.stage]?.commission_multiplier || 0), 0
        ) / tierUnis.length;
        commissionRevenue += tierEnrolled * baseComm * avgStageMult;
      }
    }

    const totalRevenue = serviceRevenue + commissionRevenue;

    // === 成本 ===
    // 固定成本（噩梦难度增加）
    const overheadMult = dm.overhead_multiplier || 1.0;
    const officeOverhead = fin.office_overhead_per_sem * overheadMult;
    const consultantSalaries = this.state.consultants.reduce(
      (s, c) => s + this.params.consultant_levels[c.type].salary_per_year / 2, 0
    ) * overheadMult;
    const staffSalaries = this.state.support_staff.reduce(
      (s, st) => s + (this.params.support_staff[st.type]?.salary_per_year || 0) / 2, 0
    );

    // 渠道运营成本
    let channelCosts = 0;
    for (const ch of this.state.active_channels) {
      const chDef = this.params.acquisition_channels[ch];
      if (chDef?.operating_cost_per_sem) channelCosts += chDef.operating_cost_per_sem;
      // 教育展每期单独事件费
      if (ch === 'education_fair') channelCosts += chDef.per_event_cost || 0;
    }

    // 数字营销中台降低成本
    if (this.state.tech_platforms.includes('digital_marketing')) {
      const reduction = this.params.tech_platforms.digital_marketing.online_cost_reduction || 0;
      const onlineCost = this.params.acquisition_channels.online?.operating_cost_per_sem || 0;
      channelCosts -= onlineCost * reduction;
    }

    // 可变成本
    const adminCost = actualServed * fin.admin_cost_per_student_per_sem;
    const serviceCost = actualServed * fin.service_cost_per_app_per_sem;

    // 技术维护
    let techMaintenance = 0;
    for (const tech of this.state.tech_platforms) {
      const tDef = this.params.tech_platforms[tech];
      if (tDef?.maintenance_per_year) techMaintenance += tDef.maintenance_per_year / 2;
    }

    // 贷款还款
    let loanPayments = 0;
    for (const loan of this.state.loans) {
      if (loan.remaining_months > 0) {
        const monthly = loan.monthly_payment || 0;
        const semPayment = monthly * 6; // 6个月/学期
        loanPayments += Math.min(semPayment, loan.remaining_principal);
        loan.remaining_principal -= semPayment;
        loan.remaining_months -= 6;
      }
    }
    // 清理已还清的贷款
    this.state.loans = this.state.loans.filter(l => l.remaining_principal > 0 && l.remaining_months > 0);

    // 谈判差旅
    const negotiationCost = negotiation.cost || 0;

    const totalCost = officeOverhead + consultantSalaries + staffSalaries +
      channelCosts + adminCost + serviceCost + techMaintenance +
      loanPayments + negotiationCost;

    // 净利润
    const semesterProfit = totalRevenue - totalCost;
    this.state.cash += semesterProfit;
    this.state.cumulative_profit += semesterProfit;
    this.state.cumulative_students += actualServed;

    // 破产追踪
    if (this.state.cash < 0) {
      this.state.bankruptcy_counter++;
    } else {
      this.state.bankruptcy_counter = 0;
    }

    return {
      revenue: {
        service: serviceRevenue,
        commission: commissionRevenue,
        total: totalRevenue,
      },
      costs: {
        office_overhead: officeOverhead,
        consultant_salaries: consultantSalaries,
        staff_salaries: staffSalaries,
        channel_costs: channelCosts,
        admin_cost: adminCost,
        service_cost: serviceCost,
        tech_maintenance: techMaintenance,
        loan_payments: loanPayments,
        negotiation_cost: negotiationCost,
        total: totalCost,
      },
      profit: semesterProfit,
      cumulative_profit: this.state.cumulative_profit,
      cash: this.state.cash,
      bankruptcy_counter: this.state.bankruptcy_counter,
    };
  }

  // ========== Phase 8: KPI 汇总 ==========

  _computeKPIs(acquisition, delivery, finance) {
    const partnerCount = this.state.universities.filter(u => u.stage !== 'none').length;
    const tier1Count = this.state.universities.filter(u => u.stage !== 'none' && u.tier === 'tier1').length;
    const tier2Count = this.state.universities.filter(u => u.stage !== 'none' && u.tier === 'tier2').length;
    const deepPlusCount = this.state.universities.filter(
      u => ['deep', 'strategic', 'exclusive'].includes(u.stage)
    ).length;

    const avgUniSatisfaction = this._avgUniSatisfaction();
    const annualPlacements = (this.state.cumulative_students / Math.max(1, this.state.semester)) * 2; // 年化

    return {
      semester: this.state.semester,
      partner_universities: partnerCount,
      tier1_partners: tier1Count,
      tier2_partners: tier2Count,
      deep_plus_partners: deepPlusCount,
      enrolled_this_sem: delivery.total_served,
      annual_placements_rate: +annualPlacements.toFixed(0),
      cumulative_students: this.state.cumulative_students,
      reputation: this.state.reputation,
      avg_uni_satisfaction: +avgUniSatisfaction.toFixed(1),
      avg_quality_score: delivery.avg_quality_score,
      cash: this.state.cash,
      semester_profit: finance.profit,
      cumulative_profit: finance.cumulative_profit,
      alumni_total: this.state.total_alumni,
      complaint_rate: delivery.complaint_rate,
    };
  }

  // ========== Phase 9: AI 决策（自动化运营） ==========

  _makeAIDecisions(kpis) {
    const strategy = this.params.player_ai_strategy;
    const dm = this.params.difficulty_modifiers[this.difficulty];
    const decisions = [];

    // 1. 预算分配
    const availableBudget = Math.max(0, this.state.cash - this.params.financial.office_overhead_per_sem * 2);
    const budget = {
      marketing: availableBudget * strategy.budget_allocation.marketing,
      university_development: availableBudget * strategy.budget_allocation.university_development,
      staff: availableBudget * strategy.budget_allocation.staff,
      tech: availableBudget * strategy.budget_allocation.tech,
    };

    // 2. 渠道投资
    const regionPriority = strategy.region_priority;
    const channelPriority = ['online', 'agent', 'university_partner', 'education_fair', 'csc'];
    for (const ch of channelPriority) {
      if (this.state.active_channels.includes(ch)) continue;
      const chDef = this.params.acquisition_channels[ch];
      if (!chDef || !chDef.setup_cost) continue;
      if (budget.marketing >= chDef.setup_cost && this.state.cash >= chDef.setup_cost) {
        this.state.active_channels.push(ch);
        this.state.cash -= chDef.setup_cost;
        budget.marketing -= chDef.setup_cost;
        decisions.push({ action: 'activate_channel', channel: ch, cost: chDef.setup_cost });
      }
    }

    // 3. 技术投资
    const techPriority = ['crm', 'student_portal', 'digital_marketing', 'ai_matching', 'partner_crm'];
    for (const tech of techPriority) {
      if (this.state.tech_platforms.includes(tech)) continue;
      const tDef = this.params.tech_platforms[tech];
      if (!tDef) continue;
      if (budget.tech >= tDef.setup_cost && this.state.cash >= tDef.setup_cost) {
        this.state.tech_platforms.push(tech);
        this.state.cash -= tDef.setup_cost;
        budget.tech -= tDef.setup_cost;
        decisions.push({ action: 'purchase_tech', tech, cost: tDef.setup_cost });
      }
    }

    // 4. 人员招聘
    const totalCapacity = this.state.consultants.reduce(
      (s, c) => s + this.params.consultant_levels[c.type].capacity_per_sem, 0
    );
    const avgStudentsPerSem = kpis.annual_placements_rate / 2;
    if (avgStudentsPerSem > totalCapacity * 0.8 && budget.staff > 0) {
      const seniorCost = this.params.consultant_levels.senior.salary_per_year / 2;
      const juniorCost = this.params.consultant_levels.junior.salary_per_year / 2;

      if (budget.staff >= seniorCost && this.state.cash >= seniorCost) {
        this.state.consultants.push({ type: 'senior', id: `c_senior_${Date.now()}` });
        this.state.cash -= seniorCost;
        decisions.push({ action: 'hire_consultant', type: 'senior', cost: seniorCost });
      } else if (budget.staff >= juniorCost && this.state.cash >= juniorCost) {
        this.state.consultants.push({ type: 'junior', id: `c_junior_${Date.now()}` });
        this.state.cash -= juniorCost;
        decisions.push({ action: 'hire_consultant', type: 'junior', cost: juniorCost });
      }
    }

    // 5. 种子融资（第 1-4 学期；噩梦难度减额）
    if (!dm.no_funding_rounds) {
      const seedDef = this.params.financial.funding_rounds.seed;
      if (seedDef.available_sem.includes(this.state.semester) && !this.state.funding_taken.includes('seed')) {
        if (this.state.cash < 1000000 || kpis.reputation >= 40) {
          const cashAmount = dm.funding_reduction
            ? Math.floor(seedDef.cash * dm.funding_reduction)
            : seedDef.cash;
          this.state.cash += cashAmount;
          this.state.funding_taken.push('seed');
          decisions.push({ action: 'take_funding', round: 'seed', cash: cashAmount });
        }
      }
    }

    // 6. 紧急贷款（现金告急；噩梦难度利率惩罚）
    if (this.state.cash < 0 && this.state.loans.length === 0) {
      const loanDef = this.params.financial.loans.commercial;
      const rateMult = dm.loan_rate_multiplier || 1.0;
      const effectiveRate = loanDef.rate_per_year * rateMult;
      const term = Math.max(3, Math.floor(loanDef.term_months / rateMult));
      const amount = Math.floor(loanDef.amount / rateMult);
      const monthly = (amount * (1 + effectiveRate)) / term;
      this.state.loans.push({
        type: 'commercial',
        remaining_principal: amount,
        remaining_months: term,
        monthly_payment: monthly,
      });
      this.state.cash += amount;
      decisions.push({ action: 'take_loan', type: 'commercial', amount, rate: effectiveRate });
    }

    return { decisions, budget_allocated: budget };
  }

  // ========== 胜负判定 ==========

  _checkLoseConditions() {
    const lc = this.params.lose_conditions;

    // 破产
    if (this.state.bankruptcy_counter >= lc.bankruptcy.cash_negative_semesters) {
      this.loseReason = 'bankruptcy';
      return true;
    }

    // 核心伙伴流失
    const tier2PlusTotal = this.state.universities.filter(
      u => ['tier1', 'tier2'].includes(u.tier)
    ).length;
    const tier2PlusLost = this.state.universities.filter(
      u => ['tier1', 'tier2'].includes(u.tier) && u.stage === 'none' && u.satisfaction < 20
    ).length;
    if (tier2PlusTotal > 0 && tier2PlusLost / tier2PlusTotal >= lc.core_partner_loss.tier2_plus_loss_ratio) {
      this.loseReason = 'core_partner_loss';
      return true;
    }

    // 投诉螺旋
    if (this.state.complaint_counter >= lc.complaint_spiral.complaint_rate_above_30_semesters) {
      this.loseReason = 'complaint_spiral';
      return true;
    }

    return false;
  }

  _checkWinConditions() {
    const kpis = this.traces[this.traces.length - 1]?.kpis;
    if (!kpis) return false;

    // 先检查非营利路线
    const np = this.params.win_conditions.nonprofit;
    const last8Profit = this.traces.slice(-8).every(t => t.finance.cash >= 0);

    if (kpis.annual_placements_rate >= np.annual_placements_min &&
        kpis.reputation >= np.reputation_min &&
        kpis.avg_uni_satisfaction >= np.avg_uni_satisfaction_min &&
        last8Profit) {
      return true; // 非营利路线胜利
    }

    // 标准路线
    const std = this.params.win_conditions.standard;
    return kpis.partner_universities >= std.partner_universities_min &&
           kpis.tier1_partners >= std.tier1_universities_min &&
           kpis.annual_placements_rate >= std.annual_placements_min &&
           kpis.reputation >= std.reputation_min &&
           (std.cumulative_profit_positive ? kpis.cumulative_profit > 0 : true);
  }

  _getWinReason() {
    const kpis = this.traces[this.traces.length - 1]?.kpis;
    const np = this.params.win_conditions.nonprofit;
    if (kpis.annual_placements_rate >= np.annual_placements_min &&
        kpis.reputation >= np.reputation_min) {
      return 'nonprofit_success';
    }
    return 'standard_success';
  }

  // ========== 快照 ==========

  _snapshotUniversities() {
    return this.state.universities.map(u => ({
      id: u.id,
      name: u.name,
      tier: u.tier,
      capacity: u.capacity,
      willingness: u.willingness,
      stage: u.stage,
      satisfaction: +u.satisfaction.toFixed(1),
      negotiation_cooldown: u.negotiation_cooldown,
    }));
  }

  // ========== 玩家步进模式 ==========

  start() {
    this.rng = new SeededRandom(this.seed);
    this._initState();
    this._initUniversityPool();
    this.traces = [];
    this.loseReason = null;
    return this.getDecisionContext();
  }

  step(decisions = {}) {
    if (this.loseReason) {
      return { trace: null, game_over: true, won: false, lose_reason: this.loseReason };
    }

    const sem = this.state.semester;
    if (sem > this.params.meta.semesters) {
      const won = this._checkWinConditions();
      return { trace: null, game_over: true, won, lose_reason: won ? null : 'time_expired' };
    }

    const appliedDecisions = this._applyPlayerDecisions(decisions);

    const phase1 = this._processExternalEvents(sem);
    const phase2 = this._updateUniversitySatisfaction(phase1);
    const phase3 = this._negotiatePartnerships(phase1, decisions.negotiations || []);
    const phase4 = this._runAcquisitionFunnel(phase1);
    const phase5 = this._assignConsultants(phase4);
    const phase6 = this._deliverServices(phase4, phase5);
    const phase7 = this._settleFinances(phase4, phase6, phase3);
    const phase8 = this._computeKPIs(phase4, phase6, phase7);

    const trace = {
      sem,
      events: phase1,
      uni_satisfaction: phase2,
      negotiation: phase3,
      acquisition: phase4,
      consultant_assignment: phase5,
      service_delivery: phase6,
      finance: phase7,
      kpis: phase8,
      player_decisions: appliedDecisions,
      universities: this._snapshotUniversities(),
    };

    this.traces.push(trace);

    let game_over = false;
    let won = false;
    if (this._checkLoseConditions()) {
      trace.game_over = true;
      trace.game_over_reason = this.loseReason;
      game_over = true;
    } else if (sem >= this.params.meta.semesters) {
      won = this._checkWinConditions();
      trace.game_over = true;
      if (!won) this.loseReason = 'time_expired';
      game_over = true;
    }

    this.state.semester++;

    return { trace, game_over, won, lose_reason: game_over ? this.loseReason : null };
  }

  _applyPlayerDecisions(decisions) {
    const applied = [];

    if (decisions.activate_channels) {
      for (const ch of decisions.activate_channels) {
        if (this.state.active_channels.includes(ch)) continue;
        const chDef = this.params.acquisition_channels[ch];
        if (!chDef || !chDef.setup_cost) continue;
        if (this.state.cash >= chDef.setup_cost) {
          this.state.active_channels.push(ch);
          this.state.cash -= chDef.setup_cost;
          applied.push({ action: 'activate_channel', channel: ch, cost: chDef.setup_cost });
        }
      }
    }

    if (decisions.buy_tech) {
      for (const tech of decisions.buy_tech) {
        if (this.state.tech_platforms.includes(tech)) continue;
        const tDef = this.params.tech_platforms[tech];
        if (!tDef) continue;
        if (this.state.cash >= tDef.setup_cost) {
          this.state.tech_platforms.push(tech);
          this.state.cash -= tDef.setup_cost;
          applied.push({ action: 'purchase_tech', tech, cost: tDef.setup_cost });
        }
      }
    }

    if (decisions.hire_consultants) {
      for (const type of decisions.hire_consultants) {
        const cDef = this.params.consultant_levels[type];
        if (!cDef) continue;
        const cost = cDef.salary_per_year / 2;
        if (this.state.cash >= cost) {
          this.state.consultants.push({ type, id: `c_${type}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}` });
          this.state.cash -= cost;
          applied.push({ action: 'hire_consultant', type, cost });
        }
      }
    }

    if (decisions.take_funding) {
      const dm = this.params.difficulty_modifiers[this.difficulty];
      for (const round of decisions.take_funding) {
        if (this.state.funding_taken.includes(round)) continue;
        if (dm.no_funding_rounds) continue;
        const fDef = this.params.financial.funding_rounds[round];
        if (!fDef) continue;
        if (!fDef.available_sem.includes(this.state.semester)) continue;
        const cashAmount = dm.funding_reduction
          ? Math.floor(fDef.cash * dm.funding_reduction)
          : fDef.cash;
        this.state.cash += cashAmount;
        this.state.funding_taken.push(round);
        applied.push({ action: 'take_funding', round, cash: cashAmount });
      }
    }

    if (decisions.take_loan && this.state.loans.length === 0) {
      const dm = this.params.difficulty_modifiers[this.difficulty];
      const loanDef = this.params.financial.loans.commercial;
      const rateMult = dm.loan_rate_multiplier || 1.0;
      const effectiveRate = loanDef.rate_per_year * rateMult;
      const term = Math.max(3, Math.floor(loanDef.term_months / rateMult));
      const amount = Math.floor(loanDef.amount / rateMult);
      const monthly = (amount * (1 + effectiveRate)) / term;
      this.state.loans.push({
        type: 'commercial',
        remaining_principal: amount,
        remaining_months: term,
        monthly_payment: monthly,
      });
      this.state.cash += amount;
      applied.push({ action: 'take_loan', type: 'commercial', amount, rate: effectiveRate });
    }

    return { decisions: applied };
  }

  getDecisionContext() {
    const maxSlots = this.params.financial.max_negotiation_slots_per_sem;

    const negotiationTargets = this.state.universities
      .filter(u => u.stage !== 'exclusive' && u.negotiation_cooldown === 0 && u.willingness > 0)
      .map(u => ({
        id: u.id,
        name: u.name,
        tier: u.tier,
        stage: u.stage,
        willingness: Math.round(u.willingness),
        satisfaction: Math.round(u.satisfaction),
        capacity: u.capacity,
      }));

    const availableChannels = Object.entries(this.params.acquisition_channels)
      .filter(([key]) => !this.state.active_channels.includes(key))
      .map(([key, def]) => ({
        key,
        label: def.name || def.label || key,
        setup_cost: def.setup_cost || 0,
        operating_cost: def.operating_cost_per_sem || 0,
      }));

    const availableTech = Object.entries(this.params.tech_platforms)
      .filter(([key]) => !this.state.tech_platforms.includes(key))
      .map(([key, def]) => ({
        key,
        label: def.name || def.label || key,
        setup_cost: def.setup_cost,
        maintenance: def.maintenance_per_year || 0,
      }));

    const availableConsultants = Object.entries(this.params.consultant_levels)
      .map(([key, def]) => ({
        key,
        label: def.name || def.label || key,
        hire_cost: Math.round(def.salary_per_year / 2),
        capacity: def.capacity_per_sem,
        quality: def.quality_effect || 1,
        salary_year: def.salary_per_year,
      }));

    const dm = this.params.difficulty_modifiers[this.difficulty];
    const availableFunding = [];
    if (!dm.no_funding_rounds) {
      for (const [round, def] of Object.entries(this.params.financial.funding_rounds || {})) {
        if (this.state.funding_taken.includes(round)) continue;
        if (!def.available_sem.includes(this.state.semester)) continue;
        availableFunding.push({
          round,
          cash: dm.funding_reduction ? Math.floor(def.cash * dm.funding_reduction) : def.cash,
        });
      }
    }

    const consultantCapacity = this.state.consultants.reduce(
      (s, c) => s + this.params.consultant_levels[c.type].capacity_per_sem, 0
    );

    return {
      semester: this.state.semester,
      total_semesters: this.params.meta.semesters,
      difficulty: this.difficulty,
      cash: Math.round(this.state.cash),
      reputation: Math.round(this.state.reputation),
      max_negotiation_slots: maxSlots,
      negotiation_targets: negotiationTargets,
      available_channels: availableChannels,
      active_channels: [...this.state.active_channels],
      available_tech: availableTech,
      active_tech: [...this.state.tech_platforms],
      available_consultants: availableConsultants,
      current_consultants: this.state.consultants.map(c => c.type),
      consultant_capacity: consultantCapacity,
      available_funding: availableFunding,
      funding_taken: [...this.state.funding_taken],
      can_take_loan: this.state.loans.length === 0,
      partner_count: this.state.universities.filter(u => u.stage !== 'none').length,
      total_universities: this.state.universities.length,
      cumulative_students: this.state.cumulative_students,
    };
  }

  _snapshotState() {
    const kpis = this.traces[this.traces.length - 1]?.kpis || {};
    return {
      semester: this.state.semester,
      cash: this.state.cash,
      reputation: this.state.reputation,
      cumulative_profit: this.state.cumulative_profit,
      cumulative_students: this.state.cumulative_students,
      partner_universities: kpis.partner_universities || 0,
      consultants: this.state.consultants.length,
      support_staff: this.state.support_staff.length,
      tech_platforms: [...this.state.tech_platforms],
      active_channels: [...this.state.active_channels],
      alumni_total: this.state.total_alumni,
    };
  }

  _buildSummary(won) {
    const lastKpis = this.traces[this.traces.length - 1]?.kpis || {};
    const allSemProfits = this.traces.map(t => t.finance.profit);
    const profitableSems = allSemProfits.filter(p => p > 0).length;

    return {
      total_semesters: this.traces.length,
      won,
      final_kpis: lastKpis,
      max_enrolled_single_sem: Math.max(...this.traces.map(t => t.acquisition.total_enrolled)),
      max_partners: Math.max(...this.traces.map(t => t.kpis.partner_universities)),
      peak_reputation: Math.max(...this.traces.map(t => t.kpis.reputation)),
      total_profitable_semesters: profitableSems,
      avg_semester_profit: allSemProfits.length > 0
        ? +(allSemProfits.reduce((a, b) => a + b, 0) / allSemProfits.length).toFixed(0)
        : 0,
      total_revenue: +(this.traces.reduce((s, t) => s + t.finance.revenue.total, 0)).toFixed(0),
      total_cost: +(this.traces.reduce((s, t) => s + t.finance.costs.total, 0)).toFixed(0),
      final_cash: this.state.cash,
      lose_reason: this.loseReason,
    };
  }
}

export default SimulationEngine;
