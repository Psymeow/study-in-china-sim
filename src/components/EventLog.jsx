import { Card, CardContent, Typography, Box, Chip } from '@mui/material';
import BoltIcon from '@mui/icons-material/Bolt';
import WarningIcon from '@mui/icons-material/Warning';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';

const EVENT_LABELS = {
  diplomatic_tension: '国际关系紧张',
  visa_tighten: '签证收紧',
  visa_loosen: '签证放宽',
  exchange_rate: '汇率波动',
  pandemic: '公共卫生事件',
  study_china_brand: '留学中国品牌计划',
  belt_road: '一带一路峰会',
  global_recession: '全球经济衰退',
  competitor_policy: '竞争国留学放宽',
  uni_strategy_shift: '高校战略转向',
};

export default function EventLog({ events }) {
  if (!events) return null;

  const { triggered, active } = events;
  const hasContent = (triggered?.length > 0) || (active?.length > 0);

  return (
    <Card>
      <CardContent>
        <Typography variant="subtitle2" color="text.secondary" gutterBottom>
          外部事件
        </Typography>

        {!hasContent ? (
          <Typography variant="body2" color="text.secondary">
            本学���无特殊事件
          </Typography>
        ) : (
          <>
            {triggered?.length > 0 && (
              <Box sx={{ mb: 1.5 }}>
                <Typography variant="caption" sx={{ fontWeight: 600 }}>
                  ⚡ 新触发
                </Typography>
                {triggered.map((evt, i) => (
                  <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                    <BoltIcon sx={{ fontSize: 16, color: '#f59e0b' }} />
                    <Typography variant="body2">
                      {EVENT_LABELS[evt.key] || evt.key}
                    </Typography>
                    <Chip label={`${evt.duration}学期`} size="small" sx={{ height: 18, fontSize: 10 }} />
                  </Box>
                ))}
              </Box>
            )}

            {active?.length > 0 && (
              <Box>
                <Typography variant="caption" sx={{ fontWeight: 600 }}>
                  🔴 生效中
                </Typography>
                {active.map((evt, i) => (
                  <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                    <WarningIcon sx={{ fontSize: 16, color: '#ef4444' }} />
                    <Typography variant="body2">
                      {EVENT_LABELS[evt.key] || evt.key}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      余{evt.remaining}学期
                    </Typography>
                  </Box>
                ))}
              </Box>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
