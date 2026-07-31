import { useState } from 'react';
import {
  Container, Typography, Box, Grid, Paper, ThemeProvider, createTheme, CssBaseline,
  Button, Chip, ToggleButtonGroup, ToggleButton, Divider, Alert
} from '@mui/material';
import {
  SportsEsports, SmartToy, EmojiEvents, SentimentDissatisfied, RestartAlt
} from '@mui/icons-material';
import { useSimulation } from './hooks/useSimulation';
import Dashboard from './components/Dashboard';
import PartnerList from './components/PartnerList';
import FinancePanel from './components/FinancePanel';
import EventLog from './components/EventLog';
import AcquisitionFunnel from './components/AcquisitionFunnel';
import SemesterControl from './components/SemesterControl';
import DecisionPanel from './components/DecisionPanel';

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#1e40af' },
    secondary: { main: '#0d9488' },
    background: { default: '#f8fafc', paper: '#ffffff' },
  },
  typography: {
    fontFamily: '"Inter", "Noto Sans SC", "Roboto", sans-serif',
  },
  shape: { borderRadius: 10 },
  components: {
    MuiCard: {
      styleOverrides: {
        root: {
          boxShadow: '0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)',
        },
      },
    },
  },
});

const DIFF_LABELS = {
  beginner: '新手',
  standard: '标准',
  hard: '困难',
  nightmare: '噩梦',
};

export default function App() {
  const sim = useSimulation();
  const [gameMode, setGameMode] = useState('player'); // 'player' | 'ai'
  const [selectedDiff, setSelectedDiff] = useState('standard');

  const handleStartGame = () => {
    if (gameMode === 'player') {
      sim.startGame(selectedDiff);
    } else {
      sim.init(selectedDiff);
    }
  };

  const uniSnapshot = sim.currentTrace?.universities || [];

  // ===== Game Over Screen =====
  const renderGameOver = () => (
    <Paper sx={{ p: 4, textAlign: 'center', mt: 2 }}>
      {sim.won ? (
        <>
          <EmojiEvents sx={{ fontSize: 64, color: '#f59e0b' }} />
          <Typography variant="h4" sx={{ fontWeight: 700, color: 'success.main', mt: 1 }}>
            胜利！
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mt: 1 }}>
            {sim.loseReason === null && sim.won ? '你成功达成了所有胜利条件' : ''}
          </Typography>
        </>
      ) : (
        <>
          <SentimentDissatisfied sx={{ fontSize: 64, color: 'text.secondary' }} />
          <Typography variant="h4" sx={{ fontWeight: 700, color: 'error.main', mt: 1 }}>
            游戏结束
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mt: 1 }}>
            {sim.loseReason === 'bankruptcy' ? '公司破产了' :
             sim.loseReason === 'time_expired' ? '十年任期结束，未能达成胜利条件' :
             sim.loseReason === 'partners_lost' ? '核心合作伙伴全部流失' :
             sim.loseReason}
          </Typography>
        </>
      )}

      {sim.summary && (
        <Box sx={{ mt: 3, display: 'inline-block', textAlign: 'left' }}>
          <Typography variant="subtitle2" gutterBottom>📊 最终统计</Typography>
          <Grid container spacing={2} sx={{ maxWidth: 600 }}>
            <Grid size={6}><Typography variant="body2">总营收: ¥{(sim.summary.total_revenue / 10000).toFixed(0)}万</Typography></Grid>
            <Grid size={6}><Typography variant="body2">总成本: ¥{(sim.summary.total_cost / 10000).toFixed(0)}万</Typography></Grid>
            <Grid size={6}><Typography variant="body2">峰值声誉: {sim.summary.peak_reputation}</Typography></Grid>
            <Grid size={6}><Typography variant="body2">峰值伙伴: {sim.summary.max_partners}所</Typography></Grid>
            <Grid size={6}><Typography variant="body2">单期最高入学: {sim.summary.max_enrolled_single_sem}人</Typography></Grid>
            <Grid size={6}><Typography variant="body2">盈利学期: {sim.summary.total_profitable_semesters}/{sim.summary.total_semesters}</Typography></Grid>
          </Grid>
        </Box>
      )}

      <Box sx={{ mt: 3, display: 'flex', gap: 2, justifyContent: 'center' }}>
        <Button
          variant="contained"
          startIcon={<RestartAlt />}
          onClick={handleStartGame}
          size="large"
        >
          再来一局
        </Button>
        <Button
          variant="outlined"
          onClick={() => sim.reset()}
          size="large"
        >
          返回主菜单
        </Button>
      </Box>
    </Paper>
  );

  // ===== Start Screen =====
  const renderStartScreen = () => (
    <Paper sx={{ p: 4, textAlign: 'center', mt: 2 }}>
      <Typography variant="h5" sx={{ fontWeight: 700, mb: 2 }}>
        🌏 华桥国际留学中国 v2.0
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        B2B2C 留学服务模拟经营 · 你是华桥国际教育CEO
      </Typography>

      {/* Mode toggle */}
      <Box sx={{ mb: 3 }}>
        <ToggleButtonGroup
          value={gameMode}
          exclusive
          onChange={(_, v) => v && setGameMode(v)}
          size="small"
        >
          <ToggleButton value="player">
            <SportsEsports sx={{ mr: 0.5 }} fontSize="small" />
            玩家模式
          </ToggleButton>
          <ToggleButton value="ai">
            <SmartToy sx={{ mr: 0.5 }} fontSize="small" />
            AI演示
          </ToggleButton>
        </ToggleButtonGroup>
      </Box>

      {/* Difficulty */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="subtitle2" gutterBottom>选择难度</Typography>
        <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center', flexWrap: 'wrap' }}>
          {Object.entries(DIFF_LABELS).map(([key, label]) => (
            <Chip
              key={key}
              label={label}
              variant={selectedDiff === key ? 'filled' : 'outlined'}
              color={selectedDiff === key ? 'primary' : 'default'}
              onClick={() => setSelectedDiff(key)}
              sx={{ cursor: 'pointer', minWidth: 70 }}
            />
          ))}
        </Box>
      </Box>

      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
        {gameMode === 'player'
          ? '每学期手动决策：选择谈判目标、激活渠道、招聘顾问、投资技术'
          : 'AI自动完成20学期运营，可拖动时间轴浏览结果'}
      </Typography>

      <Button
        variant="contained"
        size="large"
        startIcon={<SportsEsports />}
        onClick={handleStartGame}
        disabled={sim.loading}
      >
        {sim.loading ? '初始化中...' : '开始游戏'}
      </Button>
    </Paper>
  );

  // ===== Main render =====
  const showStartScreen = !sim.loading && !sim.currentTrace && !sim.decisionContext;
  const showGameOver = sim.isGameOver && sim.mode === 'player';

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Container maxWidth="xl" sx={{ py: 3 }}>
        {/* Header */}
        <Box sx={{ mb: 2, textAlign: 'center' }}>
          <Typography variant="h5" sx={{ fontWeight: 700, color: 'primary.main' }}>
            🌏 华桥国际留学中国 v2.0
          </Typography>
          <Typography variant="caption" color="text.secondary">
            B2B2C 留学服务模拟引擎 · {sim.mode === 'player' ? '玩家模式' : 'AI演示'}
          </Typography>
        </Box>

        {/* Error display */}
        {sim.error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => sim.reset()}>
            引擎错误：{sim.error}
          </Alert>
        )}

        {/* Start screen */}
        {showStartScreen && !sim.error && renderStartScreen()}

        {/* Loading */}
        {sim.loading && (
          <Box sx={{ textAlign: 'center', py: 8 }}>
            <Typography variant="h6" color="text.secondary">
              引擎运转中...
            </Typography>
          </Box>
        )}

        {/* ===== PLAYER MODE ===== */}
        {!sim.loading && sim.mode === 'player' && (sim.decisionContext || showGameOver) && (
          <>
            {/* Top bar: restart + difficulty chips */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2, flexWrap: 'wrap' }}>
              <Button
                size="small"
                startIcon={<RestartAlt />}
                onClick={() => { sim.startGame(sim.difficulty); }}
                variant="outlined"
              >
                重新开始
              </Button>
              <Button
                size="small"
                onClick={() => sim.reset()}
                variant="text"
              >
                返回主菜单
              </Button>
              <Chip label={DIFF_LABELS[sim.difficulty] || sim.difficulty} color="primary" size="small" />
              <Box sx={{ ml: 'auto' }}>
                {sim.isGameOver ? (
                  sim.won ? (
                    <Chip label="胜利!" color="success" />
                  ) : (
                    <Chip label={`游戏结束: ${sim.loseReason}`} color="error" />
                  )
                ) : (
                  <Chip label={`第 ${sim.decisionContext?.semester || '?'} 学期`} color="info" />
                )}
              </Box>
            </Box>

            {/* Game over screen */}
            {showGameOver ? (
              renderGameOver()
            ) : (
              <>
                {/* Decision Panel */}
                <DecisionPanel
                  ctx={sim.decisionContext}
                  onExecute={sim.executeTurn}
                  isExecuting={sim.isExecuting}
                />

                {/* Results from last semester (if any) */}
                {sim.currentTrace && (
                  <Box sx={{ mt: 2 }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>
                      📊 第 {sim.currentTrace.sem} 学期结果
                    </Typography>
                    <Grid container spacing={2}>
                      <Grid size={12}>
                        <Dashboard kpis={sim.currentTrace.kpis} />
                      </Grid>
                      <Grid size={{ xs: 12, md: 4 }}>
                        <PartnerList universities={uniSnapshot} />
                      </Grid>
                      <Grid size={{ xs: 12, md: 4 }}>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                          <AcquisitionFunnel acquisition={sim.currentTrace.acquisition} />
                          <FinancePanel finance={sim.currentTrace.finance} />
                        </Box>
                      </Grid>
                      <Grid size={{ xs: 12, md: 4 }}>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                          <EventLog events={sim.currentTrace.events} />
                          {sim.currentTrace.player_decisions?.decisions?.length > 0 && (
                            <Paper sx={{ p: 2 }}>
                              <Typography variant="subtitle2" gutterBottom>
                                ✅ 本期执行的操作
                              </Typography>
                              {sim.currentTrace.player_decisions.decisions.map((d, i) => (
                                <Typography key={i} variant="caption" display="block">
                                  • {d.action}: {d.channel || d.tech || d.type || d.round} {d.cost ? `(¥${(d.cost / 10000).toFixed(1)}万)` : d.cash ? `(¥${(d.cash / 10000).toFixed(1)}万)` : ''}
                                </Typography>
                              ))}
                            </Paper>
                          )}
                        </Box>
                      </Grid>
                    </Grid>
                  </Box>
                )}
              </>
            )}
          </>
        )}

        {/* ===== AI MODE ===== */}
        {!sim.loading && sim.mode === 'ai' && sim.currentTrace && (
          <>
            <SemesterControl
              currentSem={sim.currentSem}
              totalSems={sim.totalSems}
              loading={sim.loading}
              isFinished={sim.isFinished}
              isGameOver={sim.isGameOver}
              won={sim.won}
              loseReason={sim.loseReason}
              difficulty={sim.difficulty}
              onInit={sim.init}
              onPrev={sim.prevSemester}
              onNext={sim.nextSemester}
              onGoTo={sim.goToSemester}
              onChangeDifficulty={(d) => { setSelectedDiff(d); sim.init(d); }}
            />

            <Grid container spacing={2}>
              <Grid size={12}>
                <Dashboard kpis={sim.currentTrace.kpis} />
              </Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                <PartnerList universities={uniSnapshot} />
              </Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <AcquisitionFunnel acquisition={sim.currentTrace.acquisition} />
                  <FinancePanel finance={sim.currentTrace.finance} />
                </Box>
              </Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <EventLog events={sim.currentTrace.events} />
                  {sim.isFinished && sim.summary && (
                    <Paper sx={{ p: 2 }}>
                      <Typography variant="subtitle2" gutterBottom>
                        📊 模拟摘要
                      </Typography>
                      <Typography variant="body2">总营收: ¥{sim.summary.total_revenue?.toLocaleString()}</Typography>
                      <Typography variant="body2">总成本: ¥{sim.summary.total_cost?.toLocaleString()}</Typography>
                      <Typography variant="body2">峰值声誉: {sim.summary.peak_reputation}</Typography>
                      <Typography variant="body2">峰值伙伴: {sim.summary.max_partners}</Typography>
                      <Typography variant="body2">单期最高入学: {sim.summary.max_enrolled_single_sem}人</Typography>
                    </Paper>
                  )}
                  {sim.currentTrace.ai_decisions?.decisions?.length > 0 && (
                    <Paper sx={{ p: 2 }}>
                      <Typography variant="subtitle2" gutterBottom>🤖 AI 决策</Typography>
                      {sim.currentTrace.ai_decisions.decisions.map((d, i) => (
                        <Typography key={i} variant="caption" display="block">
                          • {d.action}: {d.channel || d.tech || d.type || d.round} {d.cost ? `(¥${d.cost.toLocaleString()})` : ''}
                        </Typography>
                      ))}
                    </Paper>
                  )}
                </Box>
              </Grid>
            </Grid>
          </>
        )}

        {/* Back to start button when AI mode is done */}
        {!sim.loading && sim.mode === 'ai' && !sim.currentTrace && !showStartScreen && (
          renderStartScreen()
        )}
      </Container>
    </ThemeProvider>
  );
}
