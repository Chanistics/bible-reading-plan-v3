(() => {
  'use strict';
  const journeys = window.PRAYER_JOURNEYS || [];
  const host = document.getElementById('prayer-journey-banner');
  if (!host || !journeys.length) return;
  const escape = value => String(value).replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
  const dialog = document.createElement('dialog');
  dialog.className = 'journey-dialog';
  dialog.setAttribute('aria-labelledby', 'journey-title');
  document.body.append(dialog);
  let current = journeys[0], dayIndex = 0, view = 'schedule', selectedStop = 0, foodArea = '전체', guidePage = 4, guideSection = 0, noticeIndex = 0, previousOverflow;
  host.hidden = !journeys.some(journey=>journey.enabled);
  host.innerHTML = journeys.map((journey, index) => !journey.enabled ? '' : `<button type="button" class="journey-banner" data-journey="${index}" aria-haspopup="dialog"><span class="journey-banner-label">공동체 기도여정</span><span class="journey-banner-main"><strong>${escape(journey.title)}</strong><span>${escape(journey.location)} · ${escape(journey.dates)}</span></span><span class="journey-banner-action">일정과 방문지 보기 <span aria-hidden="true">↗</span></span></button>`).join('');
  const link = (label, url) => `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(label)} <span aria-hidden="true">↗</span></a>`;
  function stopLinks(stop) {
    // Omitting origin lets Google Maps use the visitor's location or ask for a start point.
    const destination = encodeURIComponent(stop.query);
    return `${stop.address?`<div class="journey-address"><label for="journey-address-text">현지 주소 · 日本語</label><textarea id="journey-address-text" readonly rows="2" lang="ja">${escape(stop.address)}</textarea><button type="button" data-copy-address>주소 복사</button><span class="journey-copy-status" role="status"></span>${link('주소 출처',stop.addressSource)}</div>`:''}<div class="journey-map-actions">${link('현재 위치에서 길찾기 (Google 지도)', 'https://www.google.com/maps/dir/?api=1&destination='+destination)}${link('장소 정보 보기', 'https://www.google.com/maps/search/?api=1&query='+destination)}</div><p class="journey-muted">Google 지도에서 이동 수단을 선택하세요. 현재 위치를 찾지 못하면 출발지를 입력해 주세요.</p>`;
  }
  let journeyMap, mapMarkers = [], mapResize;
  function routeMap() {
    const stop = current.mapStops[selectedStop];
    return `<section class="journey-route" aria-labelledby="journey-route-title"><div class="journey-route-title"><h3 id="journey-route-title">한눈에 보는 여정</h3><p class="journey-muted">나고야 · 이세 · 도코나메 / 지도를 확대하거나 장소를 선택해 보세요.</p></div><div class="journey-route-layout"><div><div id="journey-live-map" class="journey-map" role="region" aria-label="전체 방문지 지도"></div><p id="journey-map-status" class="journey-muted" role="status"></p><button type="button" class="journey-text-button" data-map-all>전체 방문지 보기</button></div><div><div class="journey-map-stops" role="group" aria-label="지도 장소 선택">${current.mapStops.map((p,i)=>`<button type="button" data-stop="${i}" aria-pressed="${selectedStop===i}">${escape(p.name)}</button>`).join('')}</div><div class="journey-map-detail" aria-live="polite"><strong>${escape(stop.name)}</strong><p>${escape(stop.detail)}</p>${stopLinks(stop)}</div><p class="journey-muted">핀은 시설의 대표 위치입니다. 출입구·택시 승하차 지점은 별도로 확인해 주세요. 지도 배경을 보려면 인터넷 연결이 필요합니다.</p></div></div></section>`;
  }
  function selectStop(index, zoom = true) {
    selectedStop = index;
    const stop = current.mapStops[index];
    dialog.querySelectorAll('[data-stop]').forEach(button=>button.setAttribute('aria-pressed', String(Number(button.dataset.stop)===index)));
    dialog.querySelector('.journey-map-detail').innerHTML = `<strong>${escape(stop.name)}</strong><p>${escape(stop.detail)}</p>${stopLinks(stop)}`;
    if (journeyMap && zoom) { journeyMap.setView([stop.lat,stop.lng],14); mapMarkers[index].openPopup(); }
  }
  function fitMap() {
    if (journeyMap) journeyMap.fitBounds(current.mapStops.map(stop=>[stop.lat,stop.lng]), {padding:[30,30],maxZoom:12});
  }
  function mountMap() {
    const element = dialog.querySelector('#journey-live-map');
    if (!element || !dialog.open || journeyMap) return;
    const status = dialog.querySelector('#journey-map-status');
    if (!window.L) {status.textContent='지도를 불러오지 못했습니다. 장소별 실제 지도 링크를 이용해 주세요.';return;}
    journeyMap = L.map(element, {scrollWheelZoom:false});
    const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom:19, attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'}).addTo(journeyMap);
    tiles.on('tileerror',()=>{status.textContent='지도 배경을 불러오지 못했습니다. 인터넷 연결을 확인하거나 장소별 실제 지도 링크를 이용해 주세요.';});
    mapMarkers = current.mapStops.map((stop,index)=>L.marker([stop.lat,stop.lng], {title:stop.name,alt:stop.name,icon:L.divIcon({className:'journey-map-pin',html:`<span>${index+1}</span>`,iconSize:[28,28],iconAnchor:[14,14]})}).addTo(journeyMap).bindPopup(`<strong>${escape(stop.name)}</strong><p>${escape(stop.detail)}</p>`).on('click',()=>selectStop(index,false)));
    fitMap();
    mapResize = new ResizeObserver(()=>journeyMap?.invalidateSize()); mapResize.observe(element);
  }
  // Link only the place names, preserving the itinerary wording and layout.
  function itineraryTitle(title) {
    const destinations = {
      '긴테츠 나고야역':'近鉄名古屋駅', '킨테츠나고야역':'近鉄名古屋駅',
      '우지야마다역':'宇治山田駅', '이스즈가와역':'五十鈴川駅',
      '이세신궁 내궁':'伊勢神宮 内宮', '이세신궁':'伊勢神宮 内宮',
      '아쓰타신궁':'熱田神宮 東門', '주부국제공항':'中部国際空港',
      '인천공항':'인천국제공항', '나고야 시내':null, '나고야':'中部国際空港', '인천':'인천국제공항',
      '숙소':current.mapStops.find(stop=>stop.name==='숙소')?.query || current.stay
    };
    const pattern = new RegExp(Object.keys(destinations).sort((a,b)=>b.length-a.length).join('|'), 'g');
    let result='', offset=0;
    for (const match of title.matchAll(pattern)) {
      result+=escape(title.slice(offset,match.index));
      if (destinations[match[0]] === null) {
        result+=escape(match[0]); offset=match.index+match[0].length; continue;
      }
      result+=`<a class="journey-location-link" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(destinations[match[0]])}" target="_blank" rel="noopener noreferrer" aria-label="${escape(match[0])} Google 지도에서 보기">${escape(match[0])}</a>`;
      offset=match.index+match[0].length;
    }
    return result+escape(title.slice(offset));
  }
  function schedule() {
    const day = current.days[dayIndex];
    const items = day.items;
    return `${routeMap()}<div class="journey-days" role="group" aria-label="날짜 선택">${current.days.map((d,i)=>`<button type="button" data-day="${i}" aria-pressed="${i===dayIndex}"><span>${i+1}일차</span><strong>${d.date} ${d.weekday}</strong><span>${escape(d.title)}</span></button>`).join('')}</div>
      <div class="journey-schedule-layout"><section aria-labelledby="journey-day-title"><div class="journey-day-heading"><h3 id="journey-day-title">${escape(day.title)}</h3></div>
      <p class="journey-muted">2·3일차 시간은 예약 요청서 기준이며, 2일차 구간·열차명은 공동체 수정안을 반영했습니다. 예약 확정 전입니다. 1·4일차는 첨부 일정표 기준입니다.</p>
      <ol class="journey-timeline">${items.map(item=>`<li class="journey-event ${item[2]==='기도'?'is-prayer':item[2]==='항공'?'is-flight':''}"><time>${escape(item[0])}</time><div>${item[2]?`<span class="journey-kind">${escape(item[2]==='기도'?'공동 기도':item[2]==='항공'?'항공편':'자유시간')}</span>`:''}<strong>${itineraryTitle(item[1])}</strong>${item[3]?`<p>${escape(item[3])}</p>`:''}${item[4]?`<button type="button" class="journey-text-button" data-place="${item[4]}">방문지 알아보기 →</button>`:''}</div></li>`).join('')}</ol></section>
      <aside class="journey-aside"><h3>함께 확인해요</h3><p>${escape(current.notice)}</p><dl><dt>숙소</dt><dd>${escape(current.stay)}</dd><dt>일정 안내</dt><dd>항공편은 제공된 예약 일정 기준입니다. 열차·택시·체크인 시간은 현지 상황과 예약에 따라 조정됩니다.</dd></dl></aside></div>`;
  }
  const guideSections = [
    {title:'메인',start:0,end:2},
    {title:'고대 왕권과 두 신궁',start:2,end:6},
    {title:'종교와 사회',start:6,end:11},
    {title:'유대인과 이스라엘',start:11,end:16},
    {title:'부록',start:16,end:20}
  ];
  function places() {
    const guide=current.guide;
    if (!guide) return '<p class="journey-muted">추가 예정</p>';
    const section=guideSections[guideSection];
    const pages=guide.pages.map((page,i)=>({...page,index:i})).slice(section.start,section.end);
    return `<section class="journey-guide" aria-labelledby="journey-guide-title"><header><p class="journey-muted">${escape(guide.edition)}</p><h3 id="journey-guide-title">${escape(guide.title)}</h3><p class="journey-muted">주제별로 원문을 읽어보세요. 작은 글씨는 페이지를 눌러 크게 보거나 PDF 원문에서 확대할 수 있습니다.</p>${link('PDF 원문 열기 · 확대 및 다운로드','assets/journey-guide/guide.pdf')}</header>
      <nav class="journey-guide-sections" aria-label="사전 자료 주제">${guideSections.map((group,i)=>`<button type="button" data-guide-section="${i}" aria-pressed="${guideSection===i}" aria-controls="journey-guide-content">${group.title}</button>`).join('')}</nav>
      <div id="journey-guide-content" role="region" aria-label="${section.title}"><p class="journey-muted">${section.title} · ${section.start+1}–${section.end}쪽</p><div class="journey-document-pages">${pages.map(page=>`<figure class="journey-document-page" id="journey-document-${page.index}" tabindex="-1"><figcaption>${page.index+1} / ${guide.pages.length} · ${escape(page.title)}</figcaption><div class="journey-page-surface"><a href="${page.image}" target="_blank" rel="noopener noreferrer" aria-label="${page.index+1}쪽 ${escape(page.title)} 크게 보기"><img src="${page.image}" alt="${escape(page.title)} — 원문 ${page.index+1}쪽" loading="${page.index===section.start?'eager':'lazy'}" width="1072" height="1516"></a>${(page.hotspots||[]).map(h=>h.targetPage!==undefined?`<button type="button" class="journey-source-hotspot" data-guide-target="${h.targetPage}" aria-label="${escape(h.label)}" style="left:${h.left}%;top:${h.top}%;width:${h.width}%;height:${h.height}%"></button>`:`<a class="journey-source-hotspot" href="${escape(h.url)}" target="_blank" rel="noopener noreferrer" aria-label="${escape(h.label)}" title="${escape(h.label)}" style="left:${h.left}%;top:${h.top}%;width:${h.width}%;height:${h.height}%"></a>`).join('')}</div>${page.hotspots?.length?`<details class="journey-source-list"><summary>참고자료 링크 목록 · ${page.links.length}개</summary><ul>${page.links.map(l=>`<li>${link(l.label,l.url)}</li>`).join('')}</ul></details>`:''}</figure>`).join('')}</div></div></section>`;

  }
  function notices() {
    const notice=current.notices;
    if (!notice) return '<section><h3>공지사항</h3><p class="journey-muted">등록된 공지사항이 없습니다.</p></section>';
    const page=notice.pages[noticeIndex];
    return `<section class="journey-notices" aria-labelledby="journey-notice-title"><header><p class="journey-muted">함께 준비하는 기도여정</p><h3 id="journey-notice-title">${escape(notice.title)}</h3><p>담당 역할과 모든 팀원의 공동임무를 확인해 주세요.</p></header><nav class="journey-notice-index" aria-label="역할별 공지">${notice.pages.map((p,i)=>`<button type="button" data-notice-page="${i}" aria-pressed="${noticeIndex===i}">${i===0?'전체 안내':escape(p.title)}</button>`).join('')}</nav><article class="journey-notice-content"><h4>${escape(page.title)}${['',' · 2명',' · 3명',' · 1명',' · 모든 팀원'][noticeIndex]}</h4>${page.assignees?`<p class="journey-duty-assignees"><strong>담당</strong> ${escape(page.assignees.join(' · '))}</p>`:''}${page.blocks.map(block=>`<section class="journey-duty-section">${block.heading?`<h5>${escape(block.heading)}</h5>`:''}${block.assignees?`<p class="journey-duty-assignees"><strong>담당</strong> ${escape(block.assignees.join(' · '))}</p>`:''}${block.heading?`<ul>${block.items.map(item=>`<li>${escape(item)}</li>`).join('')}</ul>`:block.items.map(item=>`<p>${escape(item)}</p>`).join('')}</section>`).join('')}</article></section>`;
  }
  function dining() {
    const all = current.dining || [];
    if (!all.length) return '<section class="journey-dining-empty"><h3>식당·카페</h3><p class="journey-muted">추후 추가 예정입니다.</p></section>';
    const areas = ['전체', ...new Set(all.map(item=>item.area))];
    const items = all.filter(item=>foodArea==='전체'||item.area===foodArea);
    return `<h3>여정 사이, 식사와 쉼</h3><p class="journey-muted">방문 후보 · 공동 일정이나 예약이 확정된 장소는 아닙니다. 공식 안내 확인: 2026.12.07. 여행일의 영업시간·휴무·단체 이용 가능 여부는 방문 전 확인해 주세요.</p><div class="journey-food-filters" role="group" aria-label="식당·카페 지역 필터">${areas.map(area=>`<button type="button" data-area="${escape(area)}" aria-pressed="${area===foodArea}">${escape(area)}</button>`).join('')}</div><p class="journey-muted" role="status">${escape(foodArea)} · ${items.length}곳</p><ul class="journey-food-list">${items.map(item=>`<li><div><span class="journey-muted">${escape(item.area)} · ${escape(item.kind)}</span><h3>${escape(item.name)}</h3><p>${escape(item.description)}</p></div><div class="journey-food-links">${link('지도','https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(item.query))}${link('공식 안내',item.url)}</div></li>`).join('')}</ul>${!items.length?'<p>등록된 방문 후보가 없습니다.</p>':''}`;
  }
  function render() {
    mapResize?.disconnect(); journeyMap?.remove(); journeyMap=null; mapMarkers=[];
    dialog.innerHTML = `<div class="journey-dialog-top"><span>P274 · 공동체 기도여정</span><button type="button" data-close aria-label="기도여정 닫기">닫기 <span aria-hidden="true">×</span></button></div><header class="journey-heading"><p>${escape(current.location)} ${escape(current.duration || "")} · ${escape(current.dates)}</p><h2 id="journey-title">${escape(current.title)}</h2></header><nav class="journey-tabs" aria-label="기도여정 정보">${[['notices','공지사항'],['schedule','날짜별 일정'],['places','여정 배경 읽기'],['dining','식당·카페']].map(([key,label])=>`<button type="button" data-view="${key}" aria-pressed="${view===key}">${label}</button>`).join('')}</nav><div class="journey-body">${view==='notices'?notices():view==='schedule'?schedule():view==='dining'?dining():places()}</div>`;
    requestAnimationFrame(mountMap);
  }
  function openJourney(index, day=null) {
    if (!journeys[index]) return;
    current=journeys[index]; dayIndex=Math.max(0,Math.min(day??0,current.days.length-1)); view=day===null?'notices':'schedule'; selectedStop=0; foodArea='전체';guideSection=0;noticeIndex=0;render();
    if (!dialog.open) {previousOverflow=document.body.style.overflow;document.body.style.overflow='hidden';dialog.showModal();}
    dialog.scrollTop=0;mountMap();
  }
  host.addEventListener('click',event=>{const button=event.target.closest('[data-journey]');if(button)openJourney(Number(button.dataset.journey));});
  window.addEventListener('open-community-journey',event=>{const index=journeys.findIndex(j=>j.id===event.detail.id);openJourney(index,event.detail.day||0);});
  const archive=document.getElementById('journey-archive');
  if (archive) {
    const ordered=journeys.map((journey,index)=>({journey,index})).sort((a,b)=>(b.journey.startDate||'').localeCompare(a.journey.startDate||''));
    archive.innerHTML=`<header class="journey-archive-heading"><h3>우리의 여정</h3><p>함께 떠나는 기도여정의 일정과 이야기를 모았습니다.</p></header><div class="journey-archive-list">${ordered.map(({journey:j,index})=>`<article><p>${escape(j.location)} · ${escape(j.dates)}</p><h4>${escape(j.title)}</h4><p>${escape(j.duration||'')} · ${j.days.length}일의 일정</p><button type="button" data-archive-journey="${index}" aria-haspopup="dialog">일정과 방문지 보기 ↗</button></article>`).join('')}</div>`;
    archive.addEventListener('click',event=>{const button=event.target.closest('[data-archive-journey]');if(button)openJourney(Number(button.dataset.archiveJourney));});
  }
  dialog.addEventListener('close',()=>{document.body.style.overflow=previousOverflow;});
  dialog.addEventListener('click',async event=>{
    const button=event.target.closest('button');
    if (!button) return;
    if (button.dataset.noticePage!==undefined) {noticeIndex=Number(button.dataset.noticePage);render();dialog.querySelector('[data-notice-page="'+noticeIndex+'"]').focus({preventScroll:true});return;}
    if (button.hasAttribute('data-close')) {dialog.close();return;}
    if (button.hasAttribute('data-copy-address')) {
      const field=dialog.querySelector('#journey-address-text');const status=dialog.querySelector('.journey-copy-status');
      try {await navigator.clipboard.writeText(field.value);status.textContent='주소를 복사했습니다.';}
      catch {field.focus();field.select();status.textContent='주소를 선택했습니다. 길게 누르거나 복사 메뉴를 이용해 주세요.';}
      return;
    }
    let focus;
    if (button.hasAttribute('data-map-all')) {fitMap();return;}
    if (button.dataset.stop!==undefined) {selectStop(Number(button.dataset.stop));return;}
    else if (button.dataset.area) {foodArea=button.dataset.area;focus=`[data-area="${foodArea}"]`;}
    else if (button.dataset.day!==undefined) {dayIndex=Number(button.dataset.day);focus=`[data-day="${dayIndex}"]`;}
    else if (button.dataset.view) {view=button.dataset.view;focus=`[data-view="${view}"]`;}
    else if (button.dataset.guideTarget!==undefined) {guidePage=Number(button.dataset.guideTarget);guideSection=guideSections.findIndex(s=>guidePage>=s.start && guidePage<s.end);focus='#journey-document-'+guidePage;}
    else if (button.dataset.guideSection!==undefined) {guideSection=Number(button.dataset.guideSection);focus='[data-guide-section="'+guideSection+'"]';}
    else if (button.dataset.place) {view='places';guideSection=1;guidePage=button.dataset.place==='ise'?4:5;focus='#journey-document-'+guidePage;}
    else return;
    render(); dialog.querySelector(focus)?.focus({preventScroll:true});
    if (button.dataset.place || button.dataset.guideTarget!==undefined) dialog.querySelector(focus)?.scrollIntoView({block:'start'});
  });
})();
