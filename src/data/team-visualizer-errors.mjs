/** Plain-language error formatting for team visualizer API and session states. */

export function formatTeamError({ status = 0, code = '', error = '', opaqueRedirect = false } = {}) {
  if (opaqueRedirect || status === 401) {
    return {
      message: 'Your staff sign-in expired. Reload the page to sign in again.',
      reload: true,
    };
  }
  if (code === 'quota_paused' || code === 'budget') {
    return {
      message: 'Room previews are temporarily paused. Please try again later or check with the store admin.',
      reload: false,
    };
  }
  if (code === 'daily_limit') {
    return {
      message: "Your staff account reached today's render limit. Try again tomorrow.",
      reload: false,
    };
  }
  if (code === 'daily_cap') {
    return {
      message: "Today's team render limit is reached. Try again tomorrow.",
      reload: false,
    };
  }
  if (code === 'concurrent_cap') {
    return {
      message: 'Several team renders are running right now. Wait a few seconds and click Render again.',
      reload: false,
    };
  }
  if (code === 'disabled') {
    return {
      message: 'Room previews are temporarily turned off.',
      reload: false,
    };
  }
  if (status === 413) {
    return {
      message: 'That photo is too large (over 4 MB). Choose a smaller photo and try again.',
      reload: false,
    };
  }
  if (status === 504 || code === 'timeout') {
    return {
      message: 'The preview took too long and timed out. Your photo and table are still selected — click Render to try again.',
      reload: false,
    };
  }
  return {
    message: String(error || '').trim() || 'We could not generate that preview. Your photo and table are still selected — please try again.',
    reload: false,
  };
}
