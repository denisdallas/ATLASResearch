import type { AerialAnalysisResult, AiBackendStatus } from '../types/atlas';

export async function fetchAiBackendStatus(): Promise<AiBackendStatus> {
  try {
    const res = await fetch('/api/ai/status');
    if (!res.ok) {
      return {
        checked: true,
        connected: false,
        provider: 'Google Gemini API',
        model: 'gemini-4-hydrogen',
        message: `Backend status check returned HTTP ${res.status}.`,
      };
    }
    const data = (await res.json()) as {
      connected: boolean;
      provider: string;
      model: string;
      message: string;
    };
    return {
      checked: true,
      connected: Boolean(data.connected),
      provider: data.provider || 'Google Gemini API',
      model: data.model || 'gemini-4-hydrogen',
      message: data.message || '',
    };
  } catch {
    return {
      checked: true,
      connected: false,
      provider: 'Google Gemini API',
      model: 'gemini-4-hydrogen',
      message: 'Unable to reach ATLAS backend API.',
    };
  }
}

export interface AnalyzeAerialImageResponse {
  model: string;
  analyzedAt: string;
  result: AerialAnalysisResult;
}

export async function analyzeAerialImage(params: {
  imageBase64: string;
  mimeType: string;
  focusPrompt?: string;
}): Promise<AnalyzeAerialImageResponse> {
  const res = await fetch('/api/ai/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const payload = await res.json().catch(() => ({}));

  if (!res.ok) {
    const msg =
      typeof payload?.message === 'string'
        ? payload.message
        : `Analysis request failed (HTTP ${res.status}).`;
    throw new Error(msg);
  }

  return payload as AnalyzeAerialImageResponse;
}
