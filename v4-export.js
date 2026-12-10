(() => {
  'use strict';
  const button = document.getElementById('btn-export-for-v4');
  const status = document.getElementById('v4-export-status');
  if (!button || !status) return;

  button.addEventListener('click', () => {
    try {
      const state = JSON.parse(localStorage.getItem('parashat_tracker_state') || 'null');
      if (!state || typeof state !== 'object' || Array.isArray(state)) {
        status.textContent = '이 브라우저에 내보낼 V3 기록이 없습니다.';
        return;
      }
      const progress = state.progress && typeof state.progress === 'object' && !Array.isArray(state.progress) ? state.progress : {};
      const events = Array.isArray(state.events) ? [...state.events] : [];
      for (const [date, titles] of Object.entries(state.customEvents || {})) {
        if (!Array.isArray(titles)) continue;
        for (const title of titles) events.push({ title, startDate: date, endDate: date, color: 'gold' });
      }
      if (!Object.keys(progress).length && !events.length) {
        status.textContent = '이 브라우저에 내보낼 V3 기록이 없습니다.';
        return;
      }
      const url = URL.createObjectURL(new Blob([JSON.stringify({
        format: 'p274-reading-calendar-v1', progress, events
      })], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'P274-v3-reading-calendar.json';
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      status.textContent = '다운로드한 파일을 V4 설정의 ‘V3 백업 불러오기’에서 선택하세요.';
    } catch (_) {
      status.textContent = '이 브라우저에서 V3 기록을 읽거나 내보내지 못했습니다.';
    }
  });
})();
