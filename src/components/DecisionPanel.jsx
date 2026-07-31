import { useState, useEffect } from 'react';
import {
  Paper, Typography, Box, Tabs, Tab, Chip, Button, IconButton,
  Checkbox, FormGroup, FormControlLabel, Slider, Divider, Alert, Tooltip
} from '@mui/material';
import {
  Handshake, Campaign, PersonAdd, Computer, AccountBalance, PlayArrow, Info
} from '@mui/icons-material';

const TIER_COLORS = {
  tier1: '#8b5cf6',
  tier2: '#3b82f6',
  tier3: '#10b981',
};
const TIER_LABELS = {
  tier1: '985/双一流',
  tier2: '211/省重点',
  tier3: '普通本科',
};
const STAGE_LABELS = {
  none: '未接触',
  initial_contact: '初步接触',
  trial: '试合作',
  formal: '正式合作',
  deep: '深度合作',
  strategic: '战略合作',
  exclusive: '独家合作',
};

function formatCash(n) {
  if (n >= 10000) return `¥${(n / 10000).toFixed(1)}万`;
  return `¥${n?.toLocaleString() || 0}`;
}

export default function DecisionPanel({ ctx, onExecute, isExecuting }) {
  const [tab, setTab] = useState(0);
  const [negotiations, setNegotiations] = useState([]);
  const [channels, setChannels] = useState([]);
  const [consultants, setConsultants] = useState([]);
  const [tech, setTech] = useState([]);
  const [funding, setFunding] = useState([]);
  const [loan, setLoan] = useState(false);

  // Reset selections when context changes (new semester)
  useEffect(() => {
    setNegotiations([]);
    setChannels([]);
    setConsultants([]);
    setTech([]);
    setFunding([]);
    setLoan(false);
    setTab(0);
  }, [ctx?.semester]);

  if (!ctx) return null;

  const maxSlots = ctx.max_negotiation_slots || 5;

  // ===== Handlers =====
  const toggleNegotiation = (id) => {
    setNegotiations(prev => {
      if (prev.includes(id)) return prev.filter(x => x !== id);
      if (prev.length >= maxSlots) return prev; // limit
      return [...prev, id];
    });
  };

  const toggleChannel = (key) => {
    setChannels(prev => prev.includes(key) ? prev.filter(x => x !== key) : [...prev, key]);
  };
  const toggleConsultant = (key) => {
    setConsultants(prev => prev.includes(key) ? prev.filter(x => x !== key) : [...prev, key]);
  };
  const toggleTech = (key) => {
    setTech(prev => prev.includes(key) ? prev.filter(x => x !== key) : [...prev, key]);
  };
  const toggleFunding = (round) => {
    setFunding(prev => prev.includes(round) ? prev.filter(x => x !== round) : [...prev, round]);
  };

  // ===== Cost calculation =====
  let totalCost = 0;
  for (const ch of channels) {
    const def = ctx.available_channels.find(c => c.key === ch);
    if (def) totalCost += def.setup_cost;
  }
  for (const t of tech) {
    const def = ctx.available_tech.find(t2 => t2.key === t);
    if (def) totalCost += def.setup_cost;
  }
  for (const c of consultants) {
    const def = ctx.available_consultants.find(c2 => c2.key === c);
    if (def) totalCost += def.hire_cost;
  }
  // negotiation cost
  totalCost += negotiations.length * 20000; // travel cost per negotiation

  const canAfford = totalCost <= ctx.cash;

  const handleExecute = () => {
    onExecute({
      negotiations,
      activate_channels: channels,
      hire_consultants: consultants,
      buy_tech: tech,
      take_funding: funding,
      take_loan: loan,
    });
  };

  return (
    <Paper sx={{ p: 2, mb: 2 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
        <Typography variant="h6" sx={{ fontWeight: 700 }}>
          📋 第 {ctx.semester} 学期决策
          <Chip label={`${ctx.semester}/${ctx.total_semesters}`} size="small" sx={{ ml: 1 }} />
        </Typography>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
          <Chip label={`现金 ${formatCash(ctx.cash)}`} color="primary" variant="outlined" />
          <Chip label={`声誉 ${ctx.reputation}`} color="warning" variant="outlined" />
          <Chip label={`伙伴 ${ctx.partner_count}/${ctx.total_universities}`} color="secondary" variant="outlined" />
        </Box>
      </Box>

      <Divider sx={{ mb: 1 }} />

      {/* Tabs */}
      <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" scrollButtons="auto">
        <Tab icon={<Handshake />} label={`谈判 (${negotiations.length}/${maxSlots})`} />
        <Tab icon={<Campaign />} label={`渠道 (${channels.length})`} />
        <Tab icon={<PersonAdd />} label={`顾问 (${consultants.length})`} />
        <Tab icon={<Computer />} label={`技术 (${tech.length})`} />
        <Tab icon={<AccountBalance />} label="财务" />
      </Tabs>

      {/* Tab content */}
      <Box sx={{ mt: 1, minHeight: 200, maxHeight: 350, overflow: 'auto' }}>

        {/* === Tab 0: Negotiation === */}
        {tab === 0 && (
          <Box>
            <Alert severity="info" sx={{ mb: 1 }}>
              选择最多 {maxSlots} 所大学进行谈判推进。每次谈判花费 ¥2万差旅费。
            </Alert>
            {ctx.negotiation_targets.length === 0 ? (
              <Typography color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>
                本学期无可谈判目标（所有大学已独家合作或冷却中）
              </Typography>
            ) : (
              ctx.negotiation_targets.map(u => (
                <Box
                  key={u.id}
                  onClick={() => toggleNegotiation(u.id)}
                  sx={{
                    display: 'flex', alignItems: 'center', p: 1, mb: 0.5, cursor: 'pointer',
                    borderRadius: 1, border: '1px solid',
                    borderColor: negotiations.includes(u.id) ? 'primary.main' : 'divider',
                    bgcolor: negotiations.includes(u.id) ? 'action.selected' : 'transparent',
                    '&:hover': { bgcolor: 'action.hover' },
                  }}
                >
                  <Checkbox checked={negotiations.includes(u.id)} size="small" sx={{ p: 0.5 }} />
                  <Chip
                    label={TIER_LABELS[u.tier]}
                    size="small"
                    sx={{ bgcolor: TIER_COLORS[u.tier], color: '#fff', mr: 1, minWidth: 80 }}
                  />
                  <Typography variant="body2" sx={{ flex: 1, fontWeight: 500 }}>{u.name}</Typography>
                  <Chip label={STAGE_LABELS[u.stage] || u.stage} size="small" variant="outlined" sx={{ mr: 1 }} />
                  <Tooltip title="合作意愿">
                    <Chip label={`意愿 ${u.willingness}`} size="small" variant="outlined" />
                  </Tooltip>
                </Box>
              ))
            )}
          </Box>
        )}

        {/* === Tab 1: Channels === */}
        {tab === 1 && (
          <Box>
            <Alert severity="info" sx={{ mb: 1 }}>
              激活获客渠道以触达生源。一次性setup费用，之后每学期运营成本自动扣除。
            </Alert>
            {ctx.active_channels.length > 0 && (
              <Box sx={{ mb: 1 }}>
                <Typography variant="caption" color="text.secondary">已激活渠道：</Typography>
                {ctx.active_channels.map(ch => (
                  <Chip key={ch} label={ch} size="small" color="success" sx={{ ml: 0.5 }} />
                ))}
              </Box>
            )}
            {ctx.available_channels.length === 0 ? (
              <Typography color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>
                所有渠道已激活
              </Typography>
            ) : (
              ctx.available_channels.map(ch => (
                <Box
                  key={ch.key}
                  onClick={() => toggleChannel(ch.key)}
                  sx={{
                    display: 'flex', alignItems: 'center', p: 1, mb: 0.5, cursor: 'pointer',
                    borderRadius: 1, border: '1px solid',
                    borderColor: channels.includes(ch.key) ? 'primary.main' : 'divider',
                    bgcolor: channels.includes(ch.key) ? 'action.selected' : 'transparent',
                    '&:hover': { bgcolor: 'action.hover' },
                  }}
                >
                  <Checkbox checked={channels.includes(ch.key)} size="small" sx={{ p: 0.5 }} />
                  <Campaign sx={{ mr: 1, color: 'text.secondary' }} fontSize="small" />
                  <Typography variant="body2" sx={{ flex: 1, fontWeight: 500 }}>{ch.label}</Typography>
                  {ch.setup_cost > 0 ? (
                    <Chip label={`激活费 ${formatCash(ch.setup_cost)}`} size="small" color="warning" variant="outlined" />
                  ) : (
                    <Chip label="免费" size="small" color="success" />
                  )}
                </Box>
              ))
            )}
          </Box>
        )}

        {/* === Tab 2: Consultants === */}
        {tab === 2 && (
          <Box>
            <Alert severity="info" sx={{ mb: 1 }}>
              招聘顾问增加服务产能。当前产能：{ctx.consultant_capacity}人/学期。
              招聘费为半年薪资，之后每学期自动扣除薪资。
            </Alert>
            {ctx.current_consultants.length > 0 && (
              <Box sx={{ mb: 1 }}>
                <Typography variant="caption" color="text.secondary">当前团队（{ctx.current_consultants.length}人）：</Typography>
                {ctx.current_consultants.map((c, i) => (
                  <Chip key={i} label={c} size="small" sx={{ ml: 0.5 }} />
                ))}
              </Box>
            )}
            {ctx.available_consultants.map(c => (
              <Box
                key={c.key}
                onClick={() => toggleConsultant(c.key)}
                sx={{
                  display: 'flex', alignItems: 'center', p: 1, mb: 0.5, cursor: 'pointer',
                  borderRadius: 1, border: '1px solid',
                  borderColor: consultants.includes(c.key) ? 'primary.main' : 'divider',
                  bgcolor: consultants.includes(c.key) ? 'action.selected' : 'transparent',
                  '&:hover': { bgcolor: 'action.hover' },
                }}
              >
                <Checkbox checked={consultants.includes(c.key)} size="small" sx={{ p: 0.5 }} />
                <PersonAdd sx={{ mr: 1, color: 'text.secondary' }} fontSize="small" />
                <Typography variant="body2" sx={{ flex: 1, fontWeight: 500 }}>{c.label}</Typography>
                <Chip label={`产能 ${c.capacity}/学期`} size="small" variant="outlined" sx={{ mr: 1 }} />
                <Chip label={`质量 ×${c.quality}`} size="small" variant="outlined" sx={{ mr: 1 }} />
                <Chip label={`招聘 ${formatCash(c.hire_cost)}`} size="small" color="warning" variant="outlined" />
              </Box>
            ))}
          </Box>
        )}

        {/* === Tab 3: Tech === */}
        {tab === 3 && (
          <Box>
            <Alert severity="info" sx={{ mb: 1 }}>
              技术平台提供永久加成。一次性采购费，之后每年维护费自动扣除。
            </Alert>
            {ctx.active_tech.length > 0 && (
              <Box sx={{ mb: 1 }}>
                <Typography variant="caption" color="text.secondary">已购技术：</Typography>
                {ctx.active_tech.map(t => (
                  <Chip key={t} label={t} size="small" color="success" sx={{ ml: 0.5 }} />
                ))}
              </Box>
            )}
            {ctx.available_tech.length === 0 ? (
              <Typography color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>
                所有技术已购买
              </Typography>
            ) : (
              ctx.available_tech.map(t => (
                <Box
                  key={t.key}
                  onClick={() => toggleTech(t.key)}
                  sx={{
                    display: 'flex', alignItems: 'center', p: 1, mb: 0.5, cursor: 'pointer',
                    borderRadius: 1, border: '1px solid',
                    borderColor: tech.includes(t.key) ? 'primary.main' : 'divider',
                    bgcolor: tech.includes(t.key) ? 'action.selected' : 'transparent',
                    '&:hover': { bgcolor: 'action.hover' },
                  }}
                >
                  <Checkbox checked={tech.includes(t.key)} size="small" sx={{ p: 0.5 }} />
                  <Computer sx={{ mr: 1, color: 'text.secondary' }} fontSize="small" />
                  <Typography variant="body2" sx={{ flex: 1, fontWeight: 500 }}>{t.label}</Typography>
                  <Chip label={`采购 ${formatCash(t.setup_cost)}`} size="small" color="warning" variant="outlined" />
                </Box>
              ))
            )}
          </Box>
        )}

        {/* === Tab 4: Finance === */}
        {tab === 4 && (
          <Box>
            <Alert severity="info" sx={{ mb: 1 }}>
              融资和贷款只在特定学期可用。融资无需偿还，贷款需按月还本付息。
            </Alert>

            {ctx.available_funding.length > 0 && (
              <Box sx={{ mb: 2 }}>
                <Typography variant="subtitle2" gutterBottom>可用融资</Typography>
                {ctx.available_funding.map(f => (
                  <Box
                    key={f.round}
                    onClick={() => toggleFunding(f.round)}
                    sx={{
                      display: 'flex', alignItems: 'center', p: 1, mb: 0.5, cursor: 'pointer',
                      borderRadius: 1, border: '1px solid',
                      borderColor: funding.includes(f.round) ? 'primary.main' : 'divider',
                      bgcolor: funding.includes(f.round) ? 'action.selected' : 'transparent',
                      '&:hover': { bgcolor: 'action.hover' },
                    }}
                  >
                    <Checkbox checked={funding.includes(f.round)} size="small" sx={{ p: 0.5 }} />
                    <AccountBalance sx={{ mr: 1, color: 'text.secondary' }} fontSize="small" />
                    <Typography variant="body2" sx={{ flex: 1, fontWeight: 500 }}>
                      {f.round === 'seed' ? '种子轮' : f.round}
                    </Typography>
                    <Chip label={`+${formatCash(f.cash)}`} size="small" color="success" />
                  </Box>
                ))}
              </Box>
            )}

            {ctx.can_take_loan && (
              <Box sx={{ mb: 2 }}>
                <Typography variant="subtitle2" gutterBottom>商业贷款</Typography>
                <Box
                  onClick={() => setLoan(!loan)}
                  sx={{
                    display: 'flex', alignItems: 'center', p: 1, mb: 0.5, cursor: 'pointer',
                    borderRadius: 1, border: '1px solid',
                    borderColor: loan ? 'primary.main' : 'divider',
                    bgcolor: loan ? 'action.selected' : 'transparent',
                    '&:hover': { bgcolor: 'action.hover' },
                  }}
                >
                  <Checkbox checked={loan} size="small" sx={{ p: 0.5 }} />
                  <AccountBalance sx={{ mr: 1, color: 'text.secondary' }} fontSize="small" />
                  <Typography variant="body2" sx={{ flex: 1, fontWeight: 500 }}>商业贷款</Typography>
                  <Chip label="紧急周转" size="small" variant="outlined" />
                </Box>
              </Box>
            )}

            {ctx.available_funding.length === 0 && !ctx.can_take_loan && (
              <Typography color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>
                本学期无可用财务选项
              </Typography>
            )}
          </Box>
        )}
      </Box>

      <Divider sx={{ my: 1 }} />

      {/* Footer: cost summary + execute */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box>
          <Typography variant="body2" color="text.secondary">
            本期花费：<strong style={{ color: canAfford ? '#10b981' : '#ef4444' }}>{formatCash(totalCost)}</strong>
            {' / '}剩余：<strong>{formatCash(ctx.cash - totalCost)}</strong>
          </Typography>
          {!canAfford && (
            <Typography variant="caption" color="error">
              ⚠️ 现金不足，请减少选择
            </Typography>
          )}
        </Box>
        <Button
          variant="contained"
          color="primary"
          size="large"
          startIcon={<PlayArrow />}
          disabled={!canAfford || isExecuting}
          onClick={handleExecute}
        >
          {isExecuting ? '执行中...' : '执行本学期'}
        </Button>
      </Box>
    </Paper>
  );
}
