(() => {
  'use strict';
  const journeys = (window.PRAYER_JOURNEYS || []).filter(journey => journey.enabled);
  const host = document.getElementById('prayer-journey-banner');
  if (!host || !journeys.length) return;
  const escape = value => String(value).replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
  const dialog = document.createElement('dialog');
  dialog.className = 'journey-dialog';
  dialog.setAttribute('aria-labelledby', 'journey-title');
  document.body.append(dialog);
  let current = journeys[0], dayIndex = 0, view = 'schedule', selectedStop = 0, foodArea = '전체', previousOverflow;
  host.hidden = false;
  host.innerHTML = journeys.map((journey, index) => `<button type="button" class="journey-banner" data-journey="${index}" aria-haspopup="dialog"><span class="journey-banner-label">공동체 기도여정</span><span class="journey-banner-main"><strong>${escape(journey.title)}</strong><span>${escape(journey.location)} · ${escape(journey.dates)}</span></span><span class="journey-banner-action">일정과 방문지 보기 <span aria-hidden="true">↗</span></span></button>`).join('');
  const link = (label, url) => `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(label)} <span aria-hidden="true">↗</span></a>`;
  function stopLinks(stop) {
    // Omitting origin lets Google Maps use the visitor's location or ask for a start point.
    const destination = encodeURIComponent(stop.query);
    return `<div class="journey-map-actions">${link('현재 위치에서 길찾기 (Google 지도)', 'https://www.google.com/maps/dir/?api=1&destination='+destination)}${link('장소 정보 보기', 'https://www.google.com/maps/search/?api=1&query='+destination)}</div><p class="journey-muted">Google 지도에서 이동 수단을 선택하세요. 현재 위치를 찾지 못하면 출발지를 입력해 주세요.</p>`;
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
  function schedule() {
    const day = current.days[dayIndex];
    const items = day.items;
    return `${routeMap()}<div class="journey-days" role="group" aria-label="날짜 선택">${current.days.map((d,i)=>`<button type="button" data-day="${i}" aria-pressed="${i===dayIndex}"><span>${i+1}일차</span><strong>${d.date} ${d.weekday}</strong><span>${escape(d.title)}</span></button>`).join('')}</div>
      <div class="journey-schedule-layout"><section aria-labelledby="journey-day-title"><div class="journey-day-heading"><h3 id="journey-day-title">${escape(day.title)}</h3></div>
      <p class="journey-muted">2·3일차 시간은 예약 요청서 기준이며, 2일차 구간·열차명은 공동체 수정안을 반영했습니다. 예약 확정 전입니다. 1·4일차는 첨부 일정표 기준입니다.</p>
      <ol class="journey-timeline">${items.map(item=>`<li class="journey-event ${item[2]==='기도'?'is-prayer':item[2]==='항공'?'is-flight':''}"><time>${escape(item[0])}</time><div>${item[2]?`<span class="journey-kind">${escape(item[2]==='기도'?'공동 기도':item[2]==='항공'?'항공편':'자유시간')}</span>`:''}<strong>${escape(item[1])}</strong>${item[3]?`<p>${escape(item[3])}</p>`:''}${item[4]?`<button type="button" class="journey-text-button" data-place="${item[4]}">방문지 알아보기 →</button>`:''}</div></li>`).join('')}</ol></section>
      <aside class="journey-aside"><h3>함께 확인해요</h3><p>${escape(current.notice)}</p><dl><dt>숙소</dt><dd>${escape(current.stay)}</dd><dt>일정 안내</dt><dd>항공편은 제공된 예약 일정 기준입니다. 열차·택시·체크인 시간은 현지 상황과 예약에 따라 조정됩니다.</dd></dl></aside></div>`;
  }
  function places() {
    return `<p class="journey-muted">${escape(current.placeSource)}</p>${current.places.map(place=>`<article class="journey-place" id="journey-place-${place.id}" tabindex="-1"><div class="journey-place-heading"><p>${escape(place.area)} · ${escape(place.theme)}</p><h3>${escape(place.name)}</h3><span>${escape(place.japanese)}</span><p>${escape(place.intro)}</p>${link('지도에서 위치 보기','https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(place.map))}</div><div class="journey-place-pending"><p class="journey-muted">추가 예정</p></div></article>`).join('')}`;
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
    dialog.innerHTML = `<div class="journey-dialog-top"><span>P274 · 공동체 기도여정</span><button type="button" data-close aria-label="기도여정 닫기">닫기 <span aria-hidden="true">×</span></button></div><header class="journey-heading"><p>${escape(current.location)} ${escape(current.duration || "")} · ${escape(current.dates)}</p><h2 id="journey-title">${escape(current.title)}</h2></header><nav class="journey-tabs" aria-label="기도여정 정보">${[['schedule','날짜별 일정'],['places','방문지 이야기'],['dining','식당·카페']].map(([key,label])=>`<button type="button" data-view="${key}" aria-pressed="${view===key}">${label}</button>`).join('')}</nav><div class="journey-body">${view==='schedule'?schedule():view==='dining'?dining():places()}</div>`;
    requestAnimationFrame(mountMap);
  }
  host.addEventListener('click', event => {
    const button = event.target.closest('[data-journey]');
    if (!button) return;
    current = journeys[Number(button.dataset.journey)]; dayIndex=0; view='schedule'; selectedStop=0; foodArea='전체'; render();
    previousOverflow=document.body.style.overflow; document.body.style.overflow='hidden'; dialog.showModal(); dialog.scrollTop=0; mountMap();
  });
  dialog.addEventListener('close',()=>{document.body.style.overflow=previousOverflow;});
  dialog.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-close')) {dialog.close();return;}
    let focus;
    if (button.hasAttribute('data-map-all')) {fitMap();return;}
    if (button.dataset.stop!==undefined) {selectStop(Number(button.dataset.stop));return;}
    else if (button.dataset.area) {foodArea=button.dataset.area;focus=`[data-area="${foodArea}"]`;}
    else if (button.dataset.day!==undefined) {dayIndex=Number(button.dataset.day);focus=`[data-day="${dayIndex}"]`;}
    else if (button.dataset.view) {view=button.dataset.view;focus=`[data-view="${view}"]`;}
    else if (button.dataset.place) {view='places';focus=`#journey-place-${button.dataset.place}`;}
    else return;
    render(); dialog.querySelector(focus)?.focus({preventScroll:true});
    if (button.dataset.place) dialog.querySelector(focus)?.scrollIntoView({block:'start'});
  });
})();
