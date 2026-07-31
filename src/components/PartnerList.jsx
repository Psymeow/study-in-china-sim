import {
  Box, Card, CardContent, Typography, Chip, LinearProgress, Tooltip
} from '@mui/material';

const TIER_COLORS = {
  tier1: { bg: '#fef3c7', text: '#92400e', label: '985/双一流', icon: '🥇' },
  tier2: { bg: '#e0e7ff', text: '#3730a3', label: '211/省重点', icon: '🥈' },
  tier3: { bg: '#f3f4f6', text: '#374151', label: '普通本科', icon: '🥉' },
};

const STAGE_LABELS = {
  none: '未接触',
  initial_contact: '初步接触',
  trial: '试合作',
  formal: '正式合作',
  deep: '深度合作',
  strategic: '战略伙伴',
  exclusive: '独家代理',
};

const STAGE_COLORS = {
  none: 'default',
  initial_contact: 'default',
  trial: 'info',
  formal: 'primary',
  deep: 'success',
  strategic: 'warning',
  exclusive: 'error',
};

export default function PartnerList({ universities = [] }) {
  const partners = universities.filter(u => u.stage !== 'none');
  const tier1 = partners.filter(u => u.tier === 'tier1');
  const tier2 = partners.filter(u => u.tier === 'tier2');
  const tier3 = partners.filter(u => u.tier === 'tier3');

  const renderUni = (uni) => {
    const tc = TIER_COLORS[uni.tier];
    return (
      <Tooltip
        key={uni.id}
        title={`意愿: ${uni.willingness} | 容量: ${uni.capacity} | 冷却: ${uni.negotiation_cooldown}`}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            p: 0.75,
            borderRadius: 1,
            bgcolor: tc.bg,
            '&:hover': { filter: 'brightness(0.95)' },
            cursor: 'default',
          }}
        >
          <Typography variant="body2" sx={{ flex: 1, fontWeight: 500, color: tc.text }}>
            {tc.icon} {uni.name}
          </Typography>
          <Chip
            label={STAGE_LABELS[uni.stage]}
            color={STAGE_COLORS[uni.stage]}
            size="small"
            sx={{ height: 20, fontSize: 11 }}
          />
          <Box sx={{ width: 60 }}>
            <LinearProgress
              variant="determinate"
              value={uni.satisfaction}
              sx={{
                height: 6,
                borderRadius: 3,
                bgcolor: 'rgba(0,0,0,0.1)',
                '& .MuiLinearProgress-bar': {
                  bgcolor: uni.satisfaction > 70 ? '#10b981' : uni.satisfaction > 40 ? '#f59e0b' : '#ef4444',
                },
              }}
            />
          </Box>
        </Box>
      </Tooltip>
    );
  };

  if (partners.length === 0) {
    return (
      <Card>
        <CardContent>
          <Typography color="text.secondary" align="center">
            暂无合作伙伴。通过谈判建立大学合作关系。
          </Typography>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent>
          <Typography variant="subtitle2" color="text.secondary" gutterBottom>
            合作大学 ({partners.length}/{universities.length}所)
          </Typography>

        {tier1.length > 0 && (
          <Box sx={{ mb: 1 }}>
            <Typography variant="caption" sx={{ fontWeight: 600, color: TIER_COLORS.tier1.text }}>
              Tier 1 · 985/双一流 ({tier1.length})
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, mt: 0.5 }}>
              {tier1.map(renderUni)}
            </Box>
          </Box>
        )}

        {tier2.length > 0 && (
          <Box sx={{ mb: 1 }}>
            <Typography variant="caption" sx={{ fontWeight: 600, color: TIER_COLORS.tier2.text }}>
              Tier 2 · 211/省重点 ({tier2.length})
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, mt: 0.5 }}>
              {tier2.map(renderUni)}
            </Box>
          </Box>
        )}

        {tier3.length > 0 && (
          <Box>
            <Typography variant="caption" sx={{ fontWeight: 600, color: TIER_COLORS.tier3.text }}>
              Tier 3 · 普通本科 ({tier3.length})
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, mt: 0.5 }}>
              {tier3.map(renderUni)}
            </Box>
          </Box>
        )}
      </CardContent>
    </Card>
  );
}
