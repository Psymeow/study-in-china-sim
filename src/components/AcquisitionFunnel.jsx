import { Card, CardContent, Typography, Box, Chip, Tooltip } from '@mui/material';

const REGION_LABELS = {
  southeast_asia: '东南亚',
  south_asia: '南亚',
  central_asia: '中亚',
  africa: '非洲',
  japan_korea: '日韩',
  europe_americas: '欧美',
};

const CHANNEL_LABELS = {
  agent: '代理',
  online: '线上',
  education_fair: '教育展',
  university_partner: '校际',
  csc: 'CSC',
  referral: '推荐',
};

const REGION_COLORS = {
  southeast_asia: '#10b981',
  south_asia: '#3b82f6',
  central_asia: '#8b5cf6',
  africa: '#f59e0b',
  japan_korea: '#ec4899',
  europe_americas: '#6366f1',
};

export default function AcquisitionFunnel({ acquisition }) {
  if (!acquisition) return null;

  const { funnel, total_leads, total_applicants, total_enrolled, distribution } = acquisition;

  // Flatten funnel data for display
  const rows = [];
  for (const [region, channels] of Object.entries(funnel || {})) {
    for (const [ch, data] of Object.entries(channels)) {
      if (data.applicants > 0) {
        rows.push({ region, channel: ch, ...data });
      }
    }
  }

  // Sort by applicants desc
  rows.sort((a, b) => b.applicants - a.applicants);

  const tierLabels = { tier1: '985/双一流', tier2: '211/省重点', tier3: '普通本科' };

  return (
    <Card>
      <CardContent>
        <Typography variant="subtitle2" color="text.secondary" gutterBottom>
          获客漏斗
        </Typography>

        {/* Funnel summary */}
        <Box sx={{ display: 'flex', gap: 2, mb: 2, flexWrap: 'wrap' }}>
          <Box sx={{ flex: 1, minWidth: 80, textAlign: 'center', p: 1, bgcolor: '#eff6ff', borderRadius: 1 }}>
            <Typography variant="h5" sx={{ fontWeight: 700, color: '#3b82f6' }}>
              {(total_leads / 100).toFixed(0)}百
            </Typography>
            <Typography variant="caption" color="text.secondary">触达</Typography>
          </Box>
          <Box sx={{ flex: 1, minWidth: 80, textAlign: 'center', p: 1, bgcolor: '#fef3c7', borderRadius: 1 }}>
            <Typography variant="h5" sx={{ fontWeight: 700, color: '#d97706' }}>
              {total_applicants}
            </Typography>
            <Typography variant="caption" color="text.secondary">申请人</Typography>
          </Box>
          <Box sx={{ flex: 1, minWidth: 80, textAlign: 'center', p: 1, bgcolor: '#ecfdf5', borderRadius: 1 }}>
            <Typography variant="h5" sx={{ fontWeight: 700, color: '#059669' }}>
              {total_enrolled}
            </Typography>
            <Typography variant="caption" color="text.secondary">入学</Typography>
          </Box>
        </Box>

        {/* Tier distribution */}
        {distribution && (
          <Box sx={{ mb: 1.5 }}>
            <Typography variant="caption" sx={{ fontWeight: 600 }}>
              大学层级分布
            </Typography>
            <Box sx={{ display: 'flex', gap: 1, mt: 0.5 }}>
              {['tier1', 'tier2', 'tier3'].map(tier => (
                <Chip
                  key={tier}
                  label={`${tierLabels[tier]}: ${distribution[`${tier}_enrolled`] ?? 0}人`}
                  size="small"
                  sx={{
                    bgcolor: tier === 'tier1' ? '#fef3c7' : tier === 'tier2' ? '#e0e7ff' : '#f3f4f6',
                    color: tier === 'tier1' ? '#92400e' : tier === 'tier2' ? '#3730a3' : '#374151',
                  }}
                />
              ))}
            </Box>
          </Box>
        )}

        {/* Top channels */}
        <Typography variant="caption" sx={{ fontWeight: 600 }}>
          热门渠道 (Top 8)
        </Typography>
        <Box sx={{ mt: 0.5 }}>
          {rows.slice(0, 8).map((row, i) => {
            const maxApplicants = rows[0]?.applicants || 1;
            const pct = (row.applicants / maxApplicants) * 100;
            return (
              <Tooltip key={i} title={`触达: ${row.reach} · 转化: ${row.applicants}`}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.3 }}>
                  <Typography variant="caption" sx={{ width: 100, textAlign: 'right', flexShrink: 0 }}>
                    {REGION_LABELS[row.region]} · {CHANNEL_LABELS[row.channel]}
                  </Typography>
                  <Box sx={{ flex: 1, bgcolor: '#f3f4f6', borderRadius: 0.5, height: 10, overflow: 'hidden' }}>
                    <Box sx={{
                      width: `${pct}%`, height: '100%',
                      bgcolor: REGION_COLORS[row.region],
                      borderRadius: 0.5, transition: 'width 0.5s ease',
                    }} />
                  </Box>
                  <Typography variant="caption" sx={{ width: 35, flexShrink: 0 }}>
                    {row.applicants}
                  </Typography>
                </Box>
              </Tooltip>
            );
          })}
        </Box>
      </CardContent>
    </Card>
  );
}
