export interface WebGLCapabilityReport {
  supported: boolean;
  isSoftwareGl: boolean;
  rendererLabel: string;
}

let cachedReport: WebGLCapabilityReport | null = null;

export function detectWebGLCapabilities(): WebGLCapabilityReport {
  if (cachedReport) return cachedReport;

  if (typeof document === 'undefined') {
    cachedReport = { supported: false, isSoftwareGl: false, rendererLabel: 'Unavailable' };
    return cachedReport;
  }

  try {
    const canvas = document.createElement('canvas');
    const gl =
      (canvas.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (canvas.getContext('webgl') as WebGLRenderingContext | null);

    if (!gl) {
      cachedReport = { supported: false, isSoftwareGl: false, rendererLabel: 'No WebGL' };
      return cachedReport;
    }

    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || 'WebGL Device');
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);

    gl.getExtension('WEBGL_lose_context')?.loseContext();

    cachedReport = {
      supported: true,
      isSoftwareGl,
      rendererLabel: gpu,
    };
    return cachedReport;
  } catch {
    cachedReport = { supported: false, isSoftwareGl: false, rendererLabel: 'WebGL Error' };
    return cachedReport;
  }
}
