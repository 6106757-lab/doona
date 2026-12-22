import {useCallback, useState} from 'react';
import {getApi} from '../../api/index';
import {useT} from '../../i18n';
import {toast, toastFailure} from '../../ui/ui';

// Restart asks the engine to shut down for its service manager, then polls until the new
// process answers and reloads the page so every resource is read from it. Bounded so a
// failed restart does not spin forever.
export function useRestart() {
  const t = useT();
  const [restarting, setRestarting] = useState(false);
  const restart = useCallback(() => {
    setRestarting(true);
    void (async () => {
      const api = getApi();
      try {
        await api.restartEngine();
      } catch (error) {
        setRestarting(false);
        toastFailure(error, t, t('ov.restartFailed'));
        return;
      }
      toast('positive', t('ov.restarting'));
      for (let attempt = 0; attempt < 60; attempt++) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        try {
          await api.version();
          globalThis.location.reload();
          return;
        } catch {
          // Still down; keep waiting.
        }
      }
      setRestarting(false);
      toast('negative', t('ov.restartFailed'));
    })();
  }, [t]);
  return {restarting, restart};
}
