import { httpsCallable } from 'firebase/functions';
import { functions } from './firebase';

export const NVIDIA_NIM_API_KEY = '';

export async function requestDesktopSummary(payload, forceRefresh) {
  const request = httpsCallable(functions, 'generateFitnessSummary', { timeout: 45000 });
  const { data } = await request({ payload: { ...payload, weightHistory: payload.weightHistory.slice(-7) }, forceRefresh });
  const summary = data.summary ?? data;
  return {
    progressSummary: summary.progressSummary,
    insights: summary.insights ?? [...(summary.performance ?? []), ...(summary.recommendations ?? [])],
    provider: summary.provider ?? 'nvidia',
  };
}
