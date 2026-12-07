# 공동체 기도여정 배너

`prayer-journeys.js`의 `PRAYER_JOURNEYS` 배열에서 여정을 관리합니다. `enabled: true`인 여정마다 최상단 배너가 나타나며, 모두 false이면 숨겨집니다. 새 여정은 기존 항목을 복사하고 고유 id, 제목, 기간, 숙소, 날짜별 items, 방문지 및 출처를 수정합니다. 종료 후 enabled를 변경해 배너를 내립니다.

일정 행은 `[시간, 제목, 종류, 보충 설명, 방문지 id]`입니다. 종류는 `기도`, `항공`, `자유` 또는 빈 문자열입니다.

현재 여정은 2027.01.09–12 나고야입니다. 사용자 요청에 따라 2·3일차 시간은 예약 요청서를 따르고, 2일차 구간과 열차명은 사용자의 후속 수정안(시마카제 살롱석 예약 예정 / 복귀 이세라이너)을 반영했으며, 1·4일차는 첨부 일정표를 따릅니다. 요청서에 없는 기도·점심 시간은 확정 시각을 만들지 않고 현지 일정으로 표시합니다. 예약·결제를 실행하거나 예약이 확정됐다고 표시하지 않습니다.

화면은 날짜별 일정, 방문지 이야기, 식당·카페 세 탭입니다. 날짜별 일정 위의 실제 지도는 Leaflet 1.9.4와 OpenStreetMap 표준 타일로 렌더링합니다. mapStops의 위도·경도로 대표 위치를 표시하며 길찾기 경로는 제공하지 않습니다. 타일은 화면에 필요한 것만 요청하고 오프라인 저장하거나 미리 내려받지 않습니다. 지도 오류 시 장소 목록과 외부 지도 링크는 유지합니다. dining은 사용자가 나중에 목록을 추가할 수 있도록 빈 배열로 두었습니다. 목록이 없으면 식당·카페 탭에 추후 추가 예정 안내를 표시합니다. 원본 자료 탭과 방문 전 함께 읽기 영역은 제거했습니다. 방문지별 상세 설명과 보고서 링크는 추가 예정으로 대체했습니다. 원본은 `assets/journeys/nagoya-2027/`에 로컬로 보존하며 배포 저장소에서는 제외합니다.

일정·방문지 텍스트와 UI는 PWA 셸에 포함됩니다. 약 37MB인 연구 보고서를 포함한 원본 파일은 자동 캐시하지 않습니다.

변경 후 `npm run build:release`로 PWA 무결성 목록을 갱신하고 `npm test`로 검증합니다. 열린 기도여정 화면에서는 앱 자동 업데이트를 보류합니다.

## 로컬 수정 미리보기

`python3 tools/preview-server.py` 실행 후 `http://localhost:8765/preview.html`을 엽니다. 이 주소는 매 요청마다 현재 index.html을 읽고 CSS·JS에 내용 해시를 붙여 기존 서비스 워커 셸 캐시와 분리합니다. 미리보기에서는 자동 업데이트 스크립트를 로드하지 않습니다. 파일 수정 후 새로고침하면 바로 반영됩니다. 사용자 저장 데이터나 기존 배포 캐시는 삭제하지 않습니다. `/`는 기존 PWA 동작 검증용으로 유지합니다.


## 테스트 공유

`python3 tools/preview-server.py --port 8766 --share-only`와 터널을 함께 실행합니다. 공유 모드는 앱 셸·성경 데이터·브랜딩·Leaflet·방문지 보고서만 제공합니다. 디렉터리 목록, `.git`, 개발 도구, 교통 요청서 PDF는 차단합니다. 임시 링크는 터널 프로세스 종료/컴퓨터 절전/네트워크 단절 시 사용할 수 없습니다. 정식 배포와 별개입니다.

지도 라이선스: Leaflet BSD-2-Clause는 `assets/vendor/leaflet/LICENSE`에 보존. 지도 내 OpenStreetMap 저작자 표시를 유지합니다. 라이브 타일 정책: https://operations.osmfoundation.org/policies/tiles/

대표 좌표 확인 출처(2026-12-07):
- 숙소: https://map.yahoo.co.jp/v3/place/LpC7FB53SrY
- 긴테츠 나고야역: https://en.wikipedia.org/wiki/Kintetsu_Nagoya_Station
- 아쓰타신궁: https://mapcarta.com/25736416
- 주부국제공항: https://www.getty.edu/vow/TGNFullDisplay?subjectid=9138776
- 우지야마다역: https://en.wikipedia.org/wiki/Ujiyamada_Station
- 이스즈가와역: https://en.wikipedia.org/wiki/Isuzugawa_Station
- 이세신궁: https://en.wikipedia.org/wiki/Ise_Shrine

좌표는 시설 대표 위치이며 특정 출입구나 택시 픽업 지점을 확정하지 않습니다.

장소 선택 후 현재 위치에서 길찾기 버튼은 Google Maps의 `/maps/dir/?api=1&destination=...` URL을 엽니다. origin을 생략해 Google 지도에서 사용자의 현재 위치 또는 직접 입력한 출발지를 사용하도록 합니다. 앱 자체는 위치 권한을 요청하거나 좌표를 수집하지 않습니다. 이동 수단은 Google 지도에서 선택합니다. 초기 숙소 선택, 목록 선택, 지도 핀 선택 모두 같은 링크 생성 함수를 사용합니다.

## 여정 보관함과 달력

`startDate` / `endDate`는 ISO 날짜(`YYYY-MM-DD`)로 입력합니다. `days`는 시작일부터 하루씩 순서대로 달력에 표시됩니다. 일정 데이터는 개인 저장소에 복사하지 않으므로 재접속해도 중복 등록되지 않습니다. 날짜별 상세 일정의 ‘여정 일정 보기’는 해당 일차를 엽니다.

`enabled`는 상단 배너만 제어합니다. 종료된 여정은 배열에서 지우지 않고 `enabled: false`로 바꾸면 ‘우리의 여정’과 달력에는 계속 남습니다. 보관함은 시작일이 최신인 순으로 정렬됩니다.

부록 17–20쪽의 `hotspots`에는 PDF 링크 위치를 백분율로 저장합니다. 외부 자료는 `url`, 문서 내부 차례 이동은 `targetPage`(0부터 시작)를 사용합니다. 모바일용 참고자료 링크 목록도 함께 제공합니다. 원문 PDF 교체 시 페이지 이미지와 링크 좌표를 함께 갱신해야 합니다.
