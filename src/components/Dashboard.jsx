import { Box, Card, CardContent, Typography, Grid } from '@mui/material';
import PeopleIcon from '@mui/icons-material/People';
import SchoolIcon from '@mui/icons-material/School';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import StarIcon from '@mui/icons-material/Star';
import HandshakeIcon from '@mui/icons-material/Handshake';

const KPICard = ({ label, value, unit, icon: Icon, color, subtitle }) => (
  <Card sx={{ height: '100%', transition: 'all 0.2s', '&:hover': { transform: 'translateY(-2px)', boxShadow: 3 } }}>
    <CardContent>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
        {Icon && <Icon sx={{ color, mr: 1, fontSize: 28 }} />}
        <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
          {label}
        </Typography>
      </Box>
      <Typography variant="h4" sx={{ fontWeight: 700, color }}>
        {value?.toLocaleString?.() ?? value ?? '—'}
        {unit && <Typography component="span" variant="body2" color="text.secondary" sx={{ ml: 0.5 }}>{unit}</Typography>}
      </Typography>
      {subtitle && (
        <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
          {subtitle}
        </Typography>
      )}
    </CardContent>
  </Card>
);

export default function Dashboard({ kpis }) {
  if (!kpis) return null;

  const formatCash = (v) => {
    if (v == null) return '—';
    const abs = Math.abs(v);
    if (abs >= 1e7) return `${(v / 1e7).toFixed(1)}千万`;
    if (abs >= 1e4) return `${(v / 1e4).toFixed(0)}万`;
    return v.toLocaleString();
  };

  return (
    <Grid container spacing={2}>
      <Grid size={{ xs: 6, sm: 4, md: 2 }}>
        <KPICard
          label="声誉" value={kpis.reputation?.toFixed(0)} unit="pts"
          icon={StarIcon} color="#f59e0b"
          subtitle={`学期 ${kpis.semester}`}
        />
      </Grid>
      <Grid size={{ xs: 6, sm: 4, md: 2 }}>
        <KPICard
          label="现金" value={formatCash(kpis.cash)} unit=""
          icon={AccountBalanceIcon} color="#3b82f6"
          subtitle={`净利润 ${formatCash(kpis.semester_profit)}`}
        />
      </Grid>
      <Grid size={{ xs: 6, sm: 4, md: 2 }}>
        <KPICard
          label="合作大学" value={kpis.partner_universities} unit="所"
          icon={HandshakeIcon} color="#8b5cf6"
          subtitle={`Tier1: ${kpis.tier1_partners ?? 0} · 深度+: ${kpis.deep_plus_partners ?? 0}`}
        />
      </Grid>
      <Grid size={{ xs: 6, sm: 4, md: 2 }}>
        <KPICard
          label="本学���入学" value={kpis.enrolled_this_sem} unit="人"
          icon={PeopleIcon} color="#10b981"
          subtitle={`年化率 ${kpis.annual_placements_rate}人`}
        />
      </Grid>
      <Grid size={{ xs: 6, sm: 4, md: 2 }}>
        <KPICard
          label="累计学员" value={kpis.cumulative_students} unit="人"
          icon={SchoolIcon} color="#ec4899"
          subtitle={`校友 ${kpis.alumni_total}人`}
        />
      </Grid>
      <Grid size={{ xs: 6, sm: 4, md: 2 }}>
        <KPICard
          label="服务质量" value={kpis.avg_quality_score?.toFixed(1)} unit="分"
          icon={TrendingUpIcon} color="#ef4444"
          subtitle={`投诉率 ${(kpis.complaint_rate * 100).toFixed(1)}%`}
        />
      </Grid>
    </Grid>
  );
}
