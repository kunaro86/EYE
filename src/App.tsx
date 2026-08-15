import { useEffect } from 'react';
import { useAppStore } from './store/useAppStore';
import { RecoveryDialog } from './components/RecoveryDialog';
import { ImportView } from './features/import/ImportView';
import { TestingView } from './features/testing/TestingView';
import { GradingView } from './features/grading/GradingView';
import { FinishedView } from './features/finished/FinishedView';

export default function App() {
  const phase = useAppStore((state) => state.phase);

  useEffect(() => {
    const handleVisibilityChange = () => {
      // visibilitychange 只触发结算/重新同步，不直接改变暂停状态
      useAppStore.getState().settleNow();
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  return (
    <>
      <RecoveryDialog />
      {phase === 'idle' && <ImportView />}
      {phase === 'testing' && <TestingView />}
      {phase === 'grading' && <GradingView />}
      {phase === 'finished' && <FinishedView />}
    </>
  );
}
