import { Box, Button, Slider, Typography, Chip } from '@mui/material';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import NavigateBeforeIcon from '@mui/icons-material/NavigateBefore';
import RestartAltIcon from '@mui/icons-material/RestartAlt';

export default function SemesterControl({
  currentSem, totalSems, loading, isFinished, isGameOver,
  won, loseReason, difficulty,
  onInit, onPrev, onNext, onGoTo, onChangeDifficulty,
}) {
  const marks = totalSems > 0 ? [
    { value: 0, label: 'Y1' },
    { value: Math.floor(totalSems / 4), label: 'Y3' },
    { value: Math.floor(totalSems / 2), label: 'Y5' },
    { value: Math.floor(totalSems * 3 / 4), label: 'Y8' },
    { value: totalSems - 1, label: 'Y10' },
  ] : [];

  return (
    <Box sx={{ mb: 3 }}>
      {/* Top bar with init + difficulty */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2, flexWrap: 'wrap' }}>
        <Button
          variant="contained"
          startIcon={<PlayArrowIcon />}
          onClick={() => onInit(difficulty)}
          disabled={loading}
          size="small"
        >
          {loading ? '模拟中...' : '开始新模拟'}
        </Button>

        {['beginner', 'standard', 'hard', 'nightmare'].map(d => (
          <Chip
            key={d}
            label={d === 'beginner' ? '新手' : d === 'standard' ? '标准' : d === 'hard' ? '困难' : '噩梦'}
            variant={difficulty === d ? 'filled' : 'outlined'}
            color={difficulty === d ? 'primary' : 'default'}
            onClick={() => onChangeDifficulty(d)}
            size="small"
            sx={{ cursor: 'pointer' }}
          />
        ))}

        {totalSems > 0 && (
          <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', gap: 1 }}>
            {isGameOver ? (
              <Chip label={`失败: ${loseReason}`} color="error" size="small" />
            ) : isFinished ? (
              won ? (
                <Chip label="胜利!" color="success" size="small" />
              ) : (
                <Chip label="时间耗尽" color="warning" size="small" />
              )
            ) : null}
          </Box>
        )}
      </Box>

      {/* Navigation slider (only when we have data) */}
      {totalSems > 0 && (
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
            <Button size="small" onClick={onPrev} disabled={currentSem === 0}>
              <NavigateBeforeIcon />
            </Button>

            <Slider
              value={currentSem}
              min={0}
              max={totalSems - 1}
              step={1}
              onChange={(_, v) => onGoTo(v)}
              marks={marks}
              valueLabelDisplay="auto"
              valueLabelFormat={(v) => `S${v + 1}`}
              sx={{ mx: 2 }}
            />

            <Button size="small" onClick={onNext} disabled={currentSem >= totalSems - 1}>
              <NavigateNextIcon />
            </Button>

            <Typography variant="body2" color="text.secondary" sx={{ minWidth: 100, textAlign: 'center' }}>
              学期 {currentSem + 1} / {totalSems}
            </Typography>
          </Box>
        </Box>
      )}
    </Box>
  );
}
