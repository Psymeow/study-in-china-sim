import { Card, CardContent, Typography, Box } from '@mui/material';

const BAR_HEIGHT = 14;

function MoneyBar({ label, value, max, color }) {
  const pct = max > 0 ? Math.min(100, (Math.abs(value) / max) * 100) : 0;
  const sign = value < 0 ? '-' : '';
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
      <Typography variant="caption" sx={{ width: 80, textAlign: 'right', flexShrink: 0 }}>
        {label}
      </Typography>
      <Box sx={{ flex: 1, bgcolor: '#f3f4f6', borderRadius: 1, overflow: 'hidden', height: BAR_HEIGHT }}>
        <Box sx={{
          width: `${pct}%`, height: '100%', bgcolor: color,
          borderRadius: 1, transition: 'width 0.5s ease',
        }} />
      </Box>
      <Typography variant="caption" sx={{ width: 90, flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}>
        {sign}¥{Math.abs(value).toLocaleString()}
      </Typography>
    </Box>
  );
}

export default function FinancePanel({ finance }) {
  if (!finance) return null;

  const { revenue, costs, profit } = finance;
  const maxVal = Math.max(
    ...Object.values(revenue || {}),
    ...Object.values(costs || {}),
    Math.abs(profit || 0)
  );

  return (
    <Card>
      <CardContent>
        <Typography variant="subtitle2" color="text.secondary" gutterBottom>
          财务明细
        </Typography>

        <Typography variant="caption" sx={{ fontWeight: 600, color: '#10b981' }}>
          收入
        </Typography>
        <MoneyBar label="服务费" value={revenue?.service ?? 0} max={maxVal} color="#10b981" />
        <MoneyBar label="大学佣金" value={revenue?.commission ?? 0} max={maxVal} color="#34d399" />

        <Typography variant="caption" sx={{ fontWeight: 600, color: '#ef4444', mt: 1, display: 'block' }}>
          成本
        </Typography>
        <MoneyBar label="办公+薪资" value={-((costs?.office_overhead ?? 0) + (costs?.consultant_salaries ?? 0) + (costs?.staff_salaries ?? 0))} max={maxVal} color="#fca5a5" />
        <MoneyBar label="渠道运营" value={-(costs?.channel_costs ?? 0)} max={maxVal} color="#fca5a5" />
        <MoneyBar label="服务+管理" value={-((costs?.admin_cost ?? 0) + (costs?.service_cost ?? 0))} max={maxVal} color="#fca5a5" />
        <MoneyBar label="其他" value={-((costs?.tech_maintenance ?? 0) + (costs?.loan_payments ?? 0) + (costs?.negotiation_cost ?? 0))} max={maxVal} color="#fca5a5" />

        <Box sx={{ mt: 1.5, pt: 1, borderTop: '2px solid', borderColor: 'divider' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="body2" sx={{ fontWeight: 700 }}>
              学期利润
            </Typography>
            <Typography
              variant="body2"
              sx={{ fontWeight: 700, color: profit >= 0 ? '#10b981' : '#ef4444' }}
            >
              ¥{profit?.toLocaleString()}
            </Typography>
          </Box>
        </Box>
      </CardContent>
    </Card>
  );
}
