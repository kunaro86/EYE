import * as Dialog from '@radix-ui/react-dialog';
import { AlertTriangle } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

export function RecoveryDialog() {
  const hasPendingSnapshot = useAppStore((state) => state.hasPendingSnapshot);
  const phase = useAppStore((state) => state.phase);
  const resumeSnapshot = useAppStore((state) => state.resumeSnapshot);
  const discardSnapshot = useAppStore((state) => state.discardSnapshot);

  return (
    <Dialog.Root open={hasPendingSnapshot}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[90vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-6 shadow-xl">
          <div className="flex items-start gap-3">
            <div className="rounded-full bg-amber-100 p-2 text-amber-600">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <Dialog.Title className="text-lg font-semibold text-slate-900">
                发现未完成的答题快照
              </Dialog.Title>
              <Dialog.Description className="mt-2 text-sm text-slate-500">
                检测到上次{phase === 'testing' ? '答题' : '批改'}进行到一半。是否恢复之前的进度？
                放弃恢复将永久清除该快照。
              </Dialog.Description>
            </div>
          </div>

          <div className="mt-6 flex justify-end gap-3">
            <Dialog.Close asChild>
              <button
                type="button"
                onClick={discardSnapshot}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                放弃快照
              </button>
            </Dialog.Close>
            <Dialog.Close asChild>
              <button
                type="button"
                onClick={resumeSnapshot}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                恢复进度
              </button>
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
