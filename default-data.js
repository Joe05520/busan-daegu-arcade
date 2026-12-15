/* TRAVEL ARCADE｜釜山 × 大邱預設資料（12/16 兩人同時出發定案版 + 備案連結 + 小紅書連結 + 超商/OY/超市/市場草莓/咖啡攻略） */
(function (global) {
  'use strict';

  function escXml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function xhsSearch(kw) {
    return 'https://www.xiaohongshu.com/search_result?keyword=' + encodeURIComponent(String(kw || '').trim());
  }

  /**
   * 產生復古街機風像素風景 SVG Data URI（天空藍 + 奶油黃 + 黑色描邊），保證拍立得永不破圖
   */
  function createArcadeArtSvg(theme, title, subtitle) {
    const palettes = {
      airport: { sky: '#7EC8F5', ground: '#FFE57F', accent: '#FF5C77', badge: 'FLY' },
      food: { sky: '#FFE57F', ground: '#F59E0B', accent: '#EF4444', badge: 'FOOD' },
      spaland: { sky: '#93D5FA', ground: '#60A5FA', accent: '#FF5C77', badge: 'SPA' },
      bridge: { sky: '#58B6F0', ground: '#1E3A8A', accent: '#FFD84D', badge: 'SEA' },
      ktx: { sky: '#7EC8F5', ground: '#FFF6D1', accent: '#3B82F6', badge: 'KTX' },
      mushroom: { sky: '#FFF6D1', ground: '#FDE047', accent: '#FF5C77', badge: 'POP!' },
      gopchang: { sky: '#FFD84D', ground: '#FB7185', accent: '#18181B', badge: 'HOT' },
      crab: { sky: '#7EC8F5', ground: '#FFF6D1', accent: '#FF5C77', badge: 'KING' },
      market: { sky: '#FFE57F', ground: '#FBBF24', accent: '#10B981', badge: 'SHOP' },
      olive: { sky: '#EAF7FF', ground: '#FFF6D1', accent: '#10B981', badge: 'OY' }
    };
    const p = palettes[theme] || palettes.bridge;
    const t = escXml(title || 'BUSAN & DAEGU');
    const s = escXml(subtitle || 'ARCADE MEMORY');

    let art = '';
    if (theme === 'bridge') {
      art = `
        <rect x="0" y="132" width="320" height="88" fill="#3D9BE0" stroke="#18181B" stroke-width="3"/>
        <rect x="20" y="148" width="44" height="6" fill="#EAF7FF"/>
        <rect x="190" y="162" width="56" height="6" fill="#EAF7FF"/>
        <path d="M16 132 L68 78 L160 112 L252 78 L304 132" fill="none" stroke="#18181B" stroke-width="5"/>
        <path d="M16 132 L68 78 L160 112 L252 78 L304 132" fill="none" stroke="#FFF6D1" stroke-width="2"/>
        <rect x="64" y="66" width="10" height="66" fill="#FFFDF2" stroke="#18181B" stroke-width="3"/>
        <rect x="246" y="66" width="10" height="66" fill="#FFFDF2" stroke="#18181B" stroke-width="3"/>
        <rect x="12" y="124" width="296" height="10" fill="#FFD84D" stroke="#18181B" stroke-width="3"/>
        <circle cx="256" cy="42" r="16" fill="#FFD84D" stroke="#18181B" stroke-width="3"/>
      `;
    } else if (theme === 'crab') {
      art = `
        <rect x="0" y="150" width="320" height="70" fill="#FFF6D1" stroke="#18181B" stroke-width="3"/>
        <ellipse cx="160" cy="126" rx="54" ry="34" fill="#FF5C77" stroke="#18181B" stroke-width="4"/>
        <rect x="134" y="110" width="10" height="10" fill="#18181B"/>
        <rect x="176" y="110" width="10" height="10" fill="#18181B"/>
        <rect x="137" y="112" width="4" height="4" fill="#FFFDF2"/>
        <rect x="179" y="112" width="4" height="4" fill="#FFFDF2"/>
        <path d="M106 116 L70 90 L86 72 L106 94" fill="#FF5C77" stroke="#18181B" stroke-width="4"/>
        <path d="M214 116 L250 90 L234 72 L214 94" fill="#FF5C77" stroke="#18181B" stroke-width="4"/>
        <path d="M110 138 L70 156 M114 148 L82 172 M210 138 L250 156 M206 148 L238 172" stroke="#18181B" stroke-width="5" stroke-linecap="square"/>
        <rect x="138" y="42" width="44" height="18" fill="#FFD84D" stroke="#18181B" stroke-width="3"/>
        <text x="160" y="55" text-anchor="middle" font-size="10" font-weight="900" fill="#18181B">STEAM!</text>
      `;
    } else if (theme === 'ktx') {
      art = `
        <rect x="0" y="148" width="320" height="72" fill="#FFF6D1" stroke="#18181B" stroke-width="3"/>
        <rect x="0" y="142" width="320" height="8" fill="#18181B"/>
        <path d="M40 142 L76 88 L268 88 L268 142 Z" fill="#FFFDF2" stroke="#18181B" stroke-width="4"/>
        <rect x="84" y="102" width="32" height="20" fill="#4AA8E8" stroke="#18181B" stroke-width="3"/>
        <rect x="128" y="102" width="32" height="20" fill="#4AA8E8" stroke="#18181B" stroke-width="3"/>
        <rect x="172" y="102" width="32" height="20" fill="#4AA8E8" stroke="#18181B" stroke-width="3"/>
        <rect x="216" y="102" width="32" height="20" fill="#4AA8E8" stroke="#18181B" stroke-width="3"/>
        <rect x="64" y="126" width="204" height="8" fill="#3D9BE0"/>
      `;
    } else if (theme === 'mushroom') {
      art = `
        <rect x="0" y="156" width="320" height="64" fill="#FFD84D" stroke="#18181B" stroke-width="3"/>
        <path d="M96 116 C96 64 224 64 224 116 Z" fill="#FF8A65" stroke="#18181B" stroke-width="4"/>
        <circle cx="132" cy="92" r="10" fill="#FFFDF2" stroke="#18181B" stroke-width="3"/>
        <circle cx="186" cy="86" r="12" fill="#FFFDF2" stroke="#18181B" stroke-width="3"/>
        <rect x="126" y="116" width="68" height="44" fill="#FFF6D1" stroke="#18181B" stroke-width="4"/>
        <rect x="142" y="128" width="8" height="10" fill="#18181B"/>
        <rect x="170" y="128" width="8" height="10" fill="#18181B"/>
        <rect x="154" y="140" width="12" height="4" fill="#18181B"/>
      `;
    } else if (theme === 'spaland') {
      art = `
        <rect x="0" y="150" width="320" height="70" fill="#B8E4FF" stroke="#18181B" stroke-width="3"/>
        <circle cx="160" cy="120" r="40" fill="#FFF6D1" stroke="#18181B" stroke-width="4"/>
        <circle cx="114" cy="92" r="22" fill="#FFE57F" stroke="#18181B" stroke-width="4"/>
        <circle cx="206" cy="92" r="22" fill="#FFE57F" stroke="#18181B" stroke-width="4"/>
        <rect x="142" y="116" width="8" height="8" fill="#18181B"/>
        <rect x="170" y="116" width="8" height="8" fill="#18181B"/>
        <rect x="152" y="132" width="16" height="6" fill="#FF5C77"/>
      `;
    } else if (theme === 'airport') {
      art = `
        <rect x="0" y="154" width="320" height="66" fill="#FFE57F" stroke="#18181B" stroke-width="3"/>
        <rect x="26" y="42" width="46" height="18" fill="#FFFDF2" stroke="#18181B" stroke-width="3"/>
        <rect x="220" y="54" width="62" height="20" fill="#FFFDF2" stroke="#18181B" stroke-width="3"/>
        <polygon points="74,108 228,84 246,98 206,118 118,120" fill="#FFFDF2" stroke="#18181B" stroke-width="4"/>
        <polygon points="140,104 114,66 142,66 172,98" fill="#FFD84D" stroke="#18181B" stroke-width="4"/>
        <polygon points="78,108 60,82 82,82 96,104" fill="#FF5C77" stroke="#18181B" stroke-width="3"/>
      `;
    } else {
      art = `
        <rect x="0" y="148" width="320" height="72" fill="${p.ground}" stroke="#18181B" stroke-width="3"/>
        <rect x="64" y="64" width="192" height="96" fill="#FFFDF2" stroke="#18181B" stroke-width="4"/>
        <rect x="64" y="64" width="192" height="28" fill="${p.accent}" stroke="#18181B" stroke-width="4"/>
        <rect x="86" y="108" width="56" height="36" fill="#7EC8F5" stroke="#18181B" stroke-width="3"/>
        <rect x="162" y="108" width="72" height="52" fill="#FFE57F" stroke="#18181B" stroke-width="3"/>
        <circle cx="268" cy="40" r="14" fill="#FFD84D" stroke="#18181B" stroke-width="3"/>
      `;
    }

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 220" width="320" height="220">
      <rect width="320" height="220" fill="${p.sky}"/>
      <rect x="14" y="14" width="66" height="22" fill="#FFFDF2" stroke="#18181B" stroke-width="3"/>
      <text x="47" y="29" text-anchor="middle" font-family="monospace" font-size="12" font-weight="900" fill="#18181B">${p.badge}</text>
      <polygon points="282,16 286,25 296,25 288,31 291,40 282,34 273,40 276,31 268,25 278,25" fill="#FFD84D" stroke="#18181B" stroke-width="2.5"/>
      ${art}
      <rect x="10" y="182" width="300" height="28" fill="#18181B"/>
      <text x="20" y="200" font-family="sans-serif" font-size="13" font-weight="800" fill="#FFF6D1">${t}</text>
      <text x="300" y="200" text-anchor="end" font-family="monospace" font-size="10" font-weight="700" fill="#7EC8F5">${s}</text>
    </svg>`;

    return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
  }

  const DEFAULT_TRIP = {
    presetId: 'together2026',
    presetLabel: '12/16 兩人同時出發定案版 (PDF)',
    meta: {
      tripTitle: '釜山 × 大邱 4D3N 兩人闖關大冒險',
      countryCity: '韓國｜釜山・大邱 (Busan & Daegu, South Korea)',
      startDate: '2026-12-16',
      endDate: '2026-12-19',
      returnArrivalNote: '12/20 00:25 抵桃園',
      daysCount: 4,
      nightsCount: 3,
      travelersCount: 2,
      boyName: '男方',
      girlName: '女方',
      companions: '兩人同行（12/16 一起飛釜山、12/19 一起回台）＋ 12/17 釜山朋友烤肉局',
      exchangeRate: 0.02719,
      totalBudgetTwd: 50000,
      preferences: [
        '12/16 兩人同時出發全程同行',
        '不吃生魚片（海鮮全熟）',
        '12/17 雨天室內彈性（Spa Land＋新世界）',
        '必吃清蒸帝王蟹＆安吉郎烤腸',
        '三晚韓式宵夜外帶（PURADAK／獵奇年糕／No More Pizza）',
        '便利超商・Olive Young・雪香草莓採買',
        '方吉菇菇 15 週年快閃'
      ],
      preferenceNotes: '12/16 兩人同班機飛釜山入住西面 Browndot；12/17 上午泡 Spa Land 室內避雨，下午南川與朋友三人烤肉；海鮮點餐一律先確認含料理費總價且全熟不吃生魚片；兩人先備 ₩80,000–100,000 現金。'
    },
    syncConfig: {
      enabled: false,
      firebaseDbUrl: '',
      roomCode: 'busan-daegu-2026',
      lastSyncedAt: ''
    },
    flights: [
      {
        id: 'flt-1',
        legLabel: '12/16 兩人同行去程',
        carrier: 'Air Busan BX 572',
        route: 'TPE 桃園 13:25 → PUS 金海 17:00',
        pnr: '（請查個人電子機票）',
        bookingRef: '（請查個人訂票確認單）',
        baggage: '每人登機 10 kg ＋ 託運 15 kg',
        notes: '台灣時間 10:25 兩人一起到桃園機場確認航廈報到；行動電源每人最多 2 顆隨身帶。'
      },
      {
        id: 'flt-2',
        legLabel: '12/18 大邱一日 KTX 來回',
        carrier: 'KTX #146 (去) / #357 (回)',
        route: '釜山站 08:05 ↔ 東大邱 08:56｜21:38 ↔ 22:24',
        pnr: '去程備案 #122 (08:20)｜回程備案 #181 (21:33)',
        bookingRef: '一般席單程 ₩15,600／人｜兩人來回估 ₩62,400',
        baggage: '隨身輕裝',
        notes: '去程從西面站 7 號口搭 1 號線往釜山站；回程 20:10 前後從安吉郎搭 1 號線抵東大邱站，搭 21:38 KTX #357（46分直達）22:24 抵釜山站、約 22:55–23:05 回西面飯店。'
      },
      {
        id: 'flt-3',
        legLabel: '12/19 兩人一起回程',
        carrier: 'Eastar Jet ZE 987',
        route: 'PUS 金海 22:10 → TPE 桃園 12/20 00:25',
        pnr: '（請查個人電子機票）',
        bookingRef: '（請查個人訂票確認單）',
        baggage: '每人手提 10 kg (55×20×40cm)｜託運出發前核對',
        notes: '17:50 前從西面飯店帶箱出發，19:00 前抵金海國際線 2F 報到退稅；抵台後搭國光 1819 或叫車。'
      }
    ],
    hotel: {
      name: 'Browndot Business Seomyeon',
      koreanName: '브라운도트 비즈니스 호텔 서면',
      checkIn: '2026-12-16',
      checkOut: '2026-12-19',
      roomType: '豪華雙人房 Deluxe Double (42 m²)',
      bookingId: '（請查個人訂房確認單）',
      address: '부산 부산진구 가야대로756번길 16',
      stationTip: '地鐵 2 號線釜岩站 (부암역) 1 號出口步行約 324 m；1 號線走西面站 7 號口',
      phone: '+82-51-818-6200',
      naverUrl: 'https://map.naver.com/p/entry/place/1447724493',
      lat: 35.1566,
      lng: 129.0518,
      notes: '12/15 23:59 KST 前免費取消。12/16 兩人持護照與訂房單同時入住；12/19 09:45 退房確認寄放行李至 17:30–17:45。',
      taxiCardText: '기사님, 여기로 가주세요.\n브라운도트 비즈니스 호텔 서면\n부산 부산진구 가야대로756번길 16\nTEL: 051-818-6200\nhttps://map.naver.com/p/entry/place/1447724493'
    },
    days: [
      {
        id: 'day-1',
        stageLabel: 'STAGE 01',
        date: '2026-12-16',
        weekday: '週三 WED',
        title: '兩人金海落地，西面吃宵夜採買',
        areaLabel: 'BUSAN · 金海機場 ↔ 釜岩・西面',
        summary: '17:00 兩人同抵金海機場 → Browndot 入住 → 螞蟻家辣炒章魚蝦仁 → 西面市場買雪香草莓 → Olive Young 西面 Town 試色 → 外帶 PURADAK 炸雞回飯店！',
        activeVariant: 'all',
        variants: null,
        stops: [
          {
            id: 'd1-s1',
            time: '10:25 台灣',
            title: '桃園機場・兩人報到出發 BX572',
            koreanName: '타오위안 공항 → 김해국제공항 (BX572)',
            category: 'transit',
            isKey: false,
            isReserved: true,
            cleared: false,
            costKrw: 0,
            notes: '10:25 抵桃園確認航廈，13:25 起飛，17:00 抵達金海國際機場。每人登機 10kg＋託運 15kg。',
            naverUrl: 'https://map.naver.com/p/search/김해국제공항%20국제선',
            menuUrl: '',
            xhsUrl: xhsSearch('釜山航空 BX572 金海機場 入境'),
            xhsLabel: '📕 小紅書攻略',
            backupRefs: [
              { label: '金海機場入境手續＆電子入境卡', naverUrl: 'https://map.naver.com/p/search/김해국제공항%20국제선', lat: 35.1795, lng: 128.9382 }
            ],
            lat: null,
            lng: null,
            focusOnMap: false,
            variantTag: 'all'
          },
          {
            id: 'd1-s2',
            time: '17:00 / 19:00 抵',
            title: '金海國際線 → 沙上轉 2 號線 → Browndot 入住',
            koreanName: '브라운도트 비즈니스 호텔 서면 (부암역 1번출구)',
            category: 'hotel',
            isKey: true,
            isReserved: true,
            cleared: false,
            costKrw: 4400,
            notes: '入境抓 60–85 分。出國際線 1F 搭輕軌往沙上 사상，轉地鐵 2 號線往長山 장산，在釜岩站 1 號出口走約 324 m 抵飯店。',
            naverUrl: 'https://map.naver.com/p/entry/place/1447724493',
            menuUrl: '',
            xhsUrl: xhsSearch('釜山 金海機場 輕軌 西面 Browndot'),
            xhsLabel: '📕 小紅書攻略',
            backupRefs: [
              { label: '備查：金海輕軌國際線站', naverUrl: 'https://map.naver.com/p/search/김해국제공항%20국제선', lat: 35.1795, lng: 128.9382 },
              { label: '備查：釜岩站 1 號出口', naverUrl: 'https://map.naver.com/p/search/부암역%201번출구', lat: 35.1573, lng: 129.0484 }
            ],
            lat: 35.1566,
            lng: 129.0518,
            focusOnMap: true,
            variantTag: 'all'
          },
          {
            id: 'd1-s3',
            time: '19:40',
            title: '螞蟻家西面本店・辣炒章魚牛腸蝦仁',
            koreanName: '개미집 서면본점 (낙곱새)',
            category: 'food',
            isKey: true,
            isReserved: false,
            cleared: false,
            costKrw: 28000,
            notes: '兩人分 낙곱새 約 ₩28,000，先點低辣度。配白飯、海苔與豆芽拌吃最對味！',
            naverUrl: 'https://map.naver.com/p/entry/place/12068144',
            menuUrl: '',
            xhsUrl: xhsSearch('釜山 螞蟻家 西面 낙곱새'),
            xhsLabel: '📕 小紅書攻略',
            backupRefs: [
              { label: '備案：松亭三代豬肉湯飯', backupId: 'd1-b1', naverUrl: 'https://map.naver.com/p/entry/place/11855738', lat: 35.1558, lng: 129.0583 },
              { label: '備案：한끼맛있다 蟹肉奶油麵', backupId: 'd1-b2', naverUrl: 'https://map.naver.com/p/entry/place/37107627', lat: 35.1548, lng: 129.0606 }
            ],
            lat: 35.1544,
            lng: 129.0562,
            focusOnMap: true,
            variantTag: 'all'
          },
          {
            id: 'd1-s4',
            time: '20:45',
            title: '西面市場買雪香草莓 (부성상회)',
            koreanName: '부성상회 (서면시장 과일가게)',
            category: 'shop',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 14000,
            notes: '先找 부성상회，兩人買 250–500 g 即可（500g 約 ₩13,000–16,000），注意盒底有無壓傷積水；收攤就改去 Homeplus 釜田店。',
            naverUrl: 'https://map.naver.com/p/entry/place/19796663',
            menuUrl: '',
            xhsUrl: xhsSearch('釜山 西面 草莓 雪香草莓'),
            xhsLabel: '📕 小紅書攻略',
            backupRefs: [
              { label: '備案：Homeplus Express 釜田店', backupId: 'd1-b3', naverUrl: 'https://map.naver.com/p/entry/place/16399827', lat: 35.1618, lng: 129.0595 }
            ],
            lat: 35.1560,
            lng: 129.0579,
            focusOnMap: true,
            variantTag: 'all'
          },
          {
            id: 'd1-s5',
            time: '21:15',
            title: 'Olive Young 西面 Town 試色＆偵查',
            koreanName: '올리브영 서면타운 (중앙대로 704-1)',
            category: 'shop',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 30000,
            notes: '先試色與比優惠組（週五大邱 Town 再集中採買）。買 VT PDRN 刷頭頭皮精華可拿品號 A000001004351；記得帶護照問即時退稅 즉시환급。順路可逛西面 Musinsa Standard 旗艦店（1–3F 基本款衣褲外套，帶護照現場即時退稅）。',
            naverUrl: 'https://map.naver.com/p/entry/place/20581791',
            menuUrl: '',
            xhsUrl: 'https://www.rednote.com/discovery/item/6b0d65b0000000001802b3a9',
            xhsLabel: '📕 小紅書實測',
            backupRefs: [
              { label: '備案：大邱 Town 旗艦補買', naverUrl: 'https://map.naver.com/p/entry/place/1972119455', lat: 35.8697, lng: 128.5947 },
              { label: '順路：COMPOSE 西面樂天喝拿鐵', naverUrl: 'https://map.naver.com/p/search/컴포즈커피%20서면롯데점', lat: 35.1569, lng: 129.0554 },
              { label: '順逛：Musinsa Standard 西面旗艦店（即時退稅）', naverUrl: 'https://map.naver.com/p/search/무신사스탠다드%20서면', lat: 35.1544, lng: 129.0593 }
            ],
            lat: 35.1552,
            lng: 129.0595,
            focusOnMap: true,
            variantTag: 'all'
          },
          {
            id: 'd1-s6',
            time: '22:00 後',
            title: '第一晚宵夜・PURADAK 西面田浦店',
            koreanName: '푸라닭 부산서면전포점 (블랙마요)',
            category: 'food',
            isKey: true,
            isReserved: false,
            cleared: false,
            costKrw: 23800,
            notes: '點黑蒜醬油＋青辣椒美乃滋半半 블랙마요 ₩23,800（無骨 ₩26,800），外帶回飯店配草莓！電話 051-809-9206 先問備餐時間。',
            naverUrl: 'https://map.naver.com/p/entry/place/959170025',
            menuUrl: 'https://m.place.naver.com/restaurant/959170025/menu/list',
            xhsUrl: xhsSearch('釜山 PURADAK 炸雞 黑蒜 青辣椒'),
            xhsLabel: '📕 小紅書攻略',
            backupRefs: [
              { label: '備案：BHC 釜田店蒜香醬油', backupId: 'd1-b4', naverUrl: 'https://map.naver.com/p/search/BHC%20부전점', lat: 35.1615, lng: 129.0600 },
              { label: '備案：月球炒年糕 釜田洞店', naverUrl: 'https://map.naver.com/p/search/월구떡볶이%20부전동점', lat: 35.1602, lng: 129.0588 },
              { label: '備案：JJANG 西面店', naverUrl: 'https://map.naver.com/p/entry/place/1228244310', lat: 35.1542, lng: 129.0585 }
            ],
            lat: 35.1519,
            lng: 129.0642,
            focusOnMap: true,
            variantTag: 'all'
          }
        ],
        backups: [
          {
            id: 'd1-b1',
            time: '19:40 備案',
            title: '松亭三代豬肉湯飯（不吃辣替換）',
            koreanName: '송정3대국밥 서면본점',
            category: 'food',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 20000,
            notes: '螞蟻家排隊太久或想吃熱湯白切肉時的西面經典老店。',
            naverUrl: 'https://map.naver.com/p/entry/place/11855738',
            menuUrl: '',
            xhsUrl: xhsSearch('釜山 松亭三代 豬肉湯飯'),
            xhsLabel: '📕 小紅書攻略',
            lat: 35.1558,
            lng: 129.0583,
            focusOnMap: true,
            variantTag: 'all'
          },
          {
            id: 'd1-b2',
            time: '19:40 備案',
            title: '한끼맛있다 西面店（蟹肉奶油義麵）',
            koreanName: '한끼맛있다 서면점 (중앙대로692번길 49)',
            category: 'food',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 24900,
            notes: '想吃西式義麵：蟹肉奶油培根 ₩10,900、辣牛腸義麵 ₩14,000。',
            naverUrl: 'https://map.naver.com/p/entry/place/37107627',
            menuUrl: '',
            xhsUrl: xhsSearch('釜山 西面 한끼맛있다 義大利麵'),
            xhsLabel: '📕 小紅書攻略',
            lat: 35.1548,
            lng: 129.0606,
            focusOnMap: true,
            variantTag: 'all'
          },
          {
            id: 'd1-b3',
            time: '20:45 備案',
            title: 'Homeplus Express 釜田店（草莓與超市補貨）',
            koreanName: '홈플러스 익스프레스 부전점',
            category: 'shop',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 15000,
            notes: '西面果攤若已收攤時可來買草莓與飲品零食。',
            naverUrl: 'https://map.naver.com/p/entry/place/16399827',
            menuUrl: '',
            xhsUrl: xhsSearch('釜山 Homeplus 草莓 超市'),
            xhsLabel: '📕 小紅書攻略',
            lat: 35.1618,
            lng: 129.0595,
            focusOnMap: true,
            variantTag: 'all'
          },
          {
            id: 'd1-b4',
            time: '22:00 備案',
            title: 'BHC 炸雞釜田店（近飯店）',
            koreanName: 'BHC치킨 부전점',
            category: 'food',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 21900,
            notes: '就在 Browndot 飯店附近，蒜香醬油 ₩21,900，就近取餐最省腳力。',
            naverUrl: 'https://map.naver.com/p/search/BHC%20부전점',
            menuUrl: 'https://m.place.naver.com/restaurant/1556452883/menu/list',
            xhsUrl: xhsSearch('韓國 BHC 炸雞 蒜香醬油'),
            xhsLabel: '📕 小紅書攻略',
            lat: 35.1615,
            lng: 129.0600,
            focusOnMap: true,
            variantTag: 'all'
          },
          {
            id: 'd1-b5',
            time: '順路點心',
            title: 'OLD MONT 貝果田浦 / Shake Shack 三井塔',
            koreanName: '올드몬트베이글 부산점 / 쉐이크쉑 서면점',
            category: 'cafe',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 18000,
            notes: 'OLD MONT 火腿芝麻葉貝果 ₩8,900；三井塔 1F Shake Shack 漢堡 ₩9,200。',
            naverUrl: 'https://map.naver.com/p/search/올드몬트베이글%20부산점',
            menuUrl: '',
            xhsUrl: xhsSearch('釜山 田浦 OLD MONT 貝果'),
            xhsLabel: '📕 小紅書攻略',
            lat: 35.1540,
            lng: 129.0628,
            focusOnMap: true,
            variantTag: 'all'
          }
        ]
      },
      {
        id: 'day-2',
        stageLabel: 'STAGE 02',
        date: '2026-12-17',
        weekday: '週四 THU',
        title: '上午廣安晨間＆豚笑，下午雙點逛街、16:30 烤肉、晚上 Spa Land',
        areaLabel: 'BUSAN · 廣安里・民樂 ↔ Centum ↔ 南川・大淵',
        summary: '08:30 廣安晨間海灘＆All Sunday 貝果 → 09:35 豚笑現場登記 / 11:00 開吃 → 下午① 廣安里選物＆看海咖啡 → 下午② 新世界百貨 B1/B2 → 16:30 南川 고덕사 三人烤肉 → 18:30 Spa Land 夜間汗蒸洗去油煙 → 回西面買明早 KTX 早餐！',
        activeVariant: 'all',
        variants: null,
        stops: [
          {
            id: 'd2-s1',
            time: '08:30–09:30',
            title: '廣安里晨間海灘＆All Sunday 貝果',
            koreanName: '올선데이 광안점 / 광안리 해변',
            category: 'cafe',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 10000,
            notes: '08:00 開門！趁清晨人少拍廣安大橋海景，兩人分一顆鹽味貝果 ₩3,900 墊胃（留肚子給 11:00 豚笑）；也可改去 08:00 開的 Hytte 手沖或 09:00 開的 Blue Bottle 民樂外帶。09:30 散步去豚笑現場登記！',
            naverUrl: 'https://map.naver.com/p/entry/place/1961227826',
            menuUrl: '',
            xhsUrl: xhsSearch('釜山 廣安里 All Sunday 貝果 早晨海灘'),
            xhsLabel: '📕 小紅書攻略',
            backupRefs: [
              { label: '備案：Hytte 手沖咖啡（08:00 開）', backupId: 'd2-b2', naverUrl: 'https://map.naver.com/p/entry/place/1734422252', lat: 35.1516, lng: 129.1180 },
              { label: '備案：Blue Bottle 釜山民樂（09:00 開）', backupId: 'd2-b3', naverUrl: 'https://map.naver.com/p/search/블루보틀%20부산%20민락', lat: 35.1544, lng: 129.1243 }
            ],
            lat: 35.1530,
            lng: 129.1190,
            focusOnMap: true,
            variantTag: 'all'
          },
          {
            id: 'd2-s4',
            time: '09:35 登記 / 11:00 吃',
            title: '民樂午餐｜豚笑廣安店（等開門順逛 Millac）',
            koreanName: '톤쇼우 광안점',
            category: 'food',
            isKey: true,
            isReserved: true,
            cleared: false,
            costKrw: 33000,
            notes: '09:35 到店門口排現場機台＋10:00 兩人手機同步搶 Catchtable！抽完號先逛旁邊 Millac The Market（10:00 開）或廣安海邊等叫號。11:00 第一批點「巴克夏 K 特選里肌（有炭香）＋菲力（極嫩）」分食最神；沒搶到立刻換隔壁西里丹熱蕎麥麵 ₩10,000！',
            naverUrl: 'https://map.naver.com/p/entry/place/1374328442',
            menuUrl: 'https://www.catchtable.net/zh-TW/shop/tonshou__gwangan',
            xhsUrl: xhsSearch('釜山 豚笑 廣安里 炸豬排'),
            xhsLabel: '📕 小紅書攻略',
            backupRefs: [
              { label: '備案：隔壁西里丹熱蕎麥麵', backupId: 'd2-b1', naverUrl: 'https://map.naver.com/p/entry/place/2011566504', lat: 35.1558, lng: 129.1226 },
              { label: '等叫號順逛：Millac The Market（10:00 開）', backupId: 'd2-b4', naverUrl: 'https://map.naver.com/p/search/밀락더마켓', lat: 35.1541, lng: 129.1246 }
            ],
            lat: 35.1560,
            lng: 129.1229,
            focusOnMap: true,
            variantTag: 'all'
          },
          {
            id: 'd2-s5',
            time: '12:30–14:25',
            title: '下午①｜廣安里選物雜貨店＆看海咖啡',
            koreanName: 'BCBL 커피로스터스 / 분홍이네 / 띵스오브노트',
            category: 'cafe',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 14000,
            notes: '吃完豚笑先在廣安里散步消化：喝 BCBL 2F 整面海景咖啡（或去 Millac The Market 吹冷氣＋逛 2F Olive Young），順逛選物雜貨店（分紅家 분홍이네 / 愛心小熊 Love Is Giving / Things of Note 文具）。14:25 搭 2 號線或叫車 8 分往新世界百貨！',
            naverUrl: 'https://map.naver.com/p/entry/place/1229234311',
            menuUrl: '',
            xhsUrl: xhsSearch('釜山 廣安里 選物店 咖啡廳 Millac The Market'),
            xhsLabel: '📕 小紅書攻略',
            backupRefs: [
              { label: '順逛：分紅家選物店（분홍이네）', naverUrl: 'https://map.naver.com/p/search/분홍이네%20광안', lat: 35.1536, lng: 129.1186 },
              { label: '順逛：Things of Note 廣安文具選物', naverUrl: 'https://map.naver.com/p/search/띵스오브노트%20광안', lat: 35.1532, lng: 129.1182 },
              { label: '備案：Millac The Market', backupId: 'd2-b4', naverUrl: 'https://map.naver.com/p/search/밀락더마켓', lat: 35.1541, lng: 129.1246 },
              { label: '備案：Hytte 手沖咖啡', backupId: 'd2-b2', naverUrl: 'https://map.naver.com/p/entry/place/1734422252', lat: 35.1516, lng: 129.1180 }
            ],
            lat: 35.1462,
            lng: 129.1135,
            focusOnMap: true,
            variantTag: 'all'
          },
          {
            id: 'd2-s3',
            time: '14:40–16:05',
            title: '下午②｜新世界百貨（B2 Hyper Ground 潮牌＆聖誕市集 / B1 K-POP）',
            koreanName: '신세계 센텀시티 몰 B1 / 본관 B2',
            category: 'shop',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 15000,
            notes: '趁週四百貨 20:00 打烊前先逛完！本館 B2 Hyper Ground 必逛韓系潮牌（Wacky WiLLy / emis / Mardi / Marithé / thisisneverthat）＋室內聖誕市集，Mall B1 看 K-POP SQUARE。16:10 搭 2 號線或叫車 8 分往南川吃 16:30 烤肉！',
            naverUrl: 'https://map.naver.com/p/entry/place/1085627599',
            menuUrl: 'https://www.shinsegae.com/store/floor.do?storeCd=SC00008',
            xhsUrl: xhsSearch('釜山 新世界百貨 Centum 逛街'),
            xhsLabel: '📕 小紅書攻略',
            backupRefs: [
              { label: '順路：Olive Young BEXCO 店', naverUrl: 'https://map.naver.com/p/entry/place/1557585506', lat: 35.1699, lng: 129.1328 },
              { label: '必逛：B2 Wacky WiLLy / emis / Mardi（Hyper Ground）', naverUrl: 'https://map.naver.com/p/search/신세계백화점%20센텀시티%20와키윌리', lat: 35.1695, lng: 129.1293 }
            ],
            lat: 35.1695,
            lng: 129.1293,
            focusOnMap: true,
            variantTag: 'all'
          },
          {
            id: 'd2-s6',
            time: '16:30–18:15',
            title: '南川 고덕사｜韓牛＋豬五花三人烤肉',
            koreanName: '고덕사 남천점 (삼겹살 300g + 한우 200g)',
            category: 'food',
            isKey: true,
            isReserved: true,
            cleared: false,
            costKrw: 43500,
            notes: 'Naver 4.96★ 高回訪！16:00 開門、僅 5–6 桌，三人 16:30 準時集合卡第一輪。客製豬五花 300g（₩9,900/100g）＋2mm 韓牛五花 200g（₩13,800/100g）＋黃蟹大醬酒飯 ₩8,000 約 ₩65,300/三人（兩人分攤約 ₩43,500），附免費醃蟹小菜！若想改吃大片厚切烤韓牛橫膈膜，備案切去大淵「梁山泊」。',
            naverUrl: 'https://map.naver.com/p/entry/place/2007671421',
            menuUrl: 'https://m.place.naver.com/restaurant/2007671421/menu/list',
            xhsUrl: xhsSearch('釜山 南川洞 烤肉 고덕사 韓牛'),
            xhsLabel: '📕 小紅書攻略',
            backupRefs: [
              { label: '備案：大淵 梁山泊（大片韓牛＋母豬五花，離機場更近）', backupId: 'd2-b7', naverUrl: 'https://map.naver.com/p/search/대연동%20양산박', lat: 35.1355, lng: 129.0928 },
              { label: '備案：南川朝鮮韓牛', backupId: 'd2-b6', naverUrl: 'https://map.naver.com/p/entry/place/1895436548', lat: 35.1439, lng: 129.1102 },
              { label: '備案：珍味彥陽烤牛肉（專人代烤純韓牛）', naverUrl: 'https://map.naver.com/p/search/진미언양불고기%20광안', lat: 35.1489, lng: 129.1135 }
            ],
            lat: 35.1436,
            lng: 129.1105,
            focusOnMap: true,
            variantTag: 'all'
          },
          {
            id: 'd2-s2',
            time: '18:30–21:20',
            title: '新世界 1F：Spa Land 兩人夜間汗蒸幕',
            koreanName: '스파랜드 센텀시티 (본관 1F 4번 게이트)',
            category: 'spot',
            isKey: true,
            isReserved: false,
            cleared: false,
            costKrw: 52000,
            notes: '吃完烤肉搭 2 號線 3 站或叫車 8 分直奔本館 1F 4 號門！每日 09:00–22:00（最後入場 21:00），現場購票 ₩26,000/人（兩人 ₩52,000，基本 4 小時）。洗去滿身油煙泡滿將近 3 小時超放鬆，因明早 07:00 趕大邱 KTX，建議 21:20 離開回西面！',
            naverUrl: 'https://map.naver.com/p/entry/place/13359851',
            menuUrl: 'https://deptmapp.shinsegae.com/store/entertainment/centum-spaland.do?storeCd=SC00008',
            xhsUrl: xhsSearch('釜山 Spa Land 汗蒸幕 新世界'),
            xhsLabel: '📕 小紅書攻略',
            backupRefs: [
              { label: '備案：MUSEUM 1 室內展覽', backupId: 'd2-b5', naverUrl: 'https://map.naver.com/p/search/뮤지엄원%20부산', lat: 35.1675, lng: 129.1286 }
            ],
            lat: 35.1689,
            lng: 129.1297,
            focusOnMap: true,
            variantTag: 'all'
          },
          {
            id: 'd2-s7',
            time: '21:45 回西面',
            title: '回西面超商買明早 KTX 早餐（選配獵奇年糕）',
            koreanName: '서면 GS25 / 동대문엽기떡볶이 서면점',
            category: 'food',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 16000,
            notes: '從 Centum City 搭 2 號線回西面／釜岩（約 25–30 分），順便在超商買好明早 07:00 出門趕 08:05 KTX 的飯捲/飯糰與優格！如果還吃得下再外帶獵奇年糕玫瑰奶油微辣 착한맛 ₩16,000，記得早點睡。',
            naverUrl: 'https://map.naver.com/p/entry/place/37541952',
            menuUrl: 'https://m.place.naver.com/restaurant/37541952/menu/list',
            xhsUrl: xhsSearch('韓國 獵奇年糕 玫瑰奶油年糕'),
            xhsLabel: '📕 小紅書攻略',
            backupRefs: [
              { label: '順路：西面 GS25/CU 買明天早餐', naverUrl: 'https://map.naver.com/p/search/서면역%20GS25', lat: 35.1575, lng: 129.0592 },
              { label: '備案：廣安民樂 Luce Festa 山茶花燈節', naverUrl: 'https://map.naver.com/p/search/민락수변공원', lat: 35.1551, lng: 129.1268 }
            ],
            lat: 35.1546,
            lng: 129.0597,
            focusOnMap: true,
            variantTag: 'all'
          }
        ],
        backups: [
          {
            id: 'd2-b1',
            time: '11:00 備案',
            title: '西里丹 廣安里店（豚笑排不到立刻換這家）',
            koreanName: '서리단 광안리점',
            category: 'food',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 22000,
            notes: '就在豚笑廣安店隔壁，熱蕎麥麵 ₩10,000，免久候。',
            naverUrl: 'https://map.naver.com/p/entry/place/2011566504',
            menuUrl: 'https://m.place.naver.com/restaurant/2011566504/menu/list',
            xhsUrl: xhsSearch('釜山 廣安里 西里丹 蕎麥麵'),
            xhsLabel: '📕 小紅書攻略',
            lat: 35.1558,
            lng: 129.1226,
            focusOnMap: true,
            variantTag: 'all'
          },
          {
            id: 'd2-b2',
            time: '08:00 晨間備案',
            title: 'Hytte Roastery（廣安里手沖咖啡）',
            koreanName: '히떼로스터리 광안',
            category: 'cafe',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 13000,
            notes: '廣安里海邊北歐風高分精品手沖，每日 08:00 開門。',
            naverUrl: 'https://map.naver.com/p/entry/place/1734422252',
            menuUrl: '',
            xhsUrl: xhsSearch('釜山 廣安里 Hytte 咖啡'),
            xhsLabel: '📕 小紅書攻略',
            lat: 35.1516,
            lng: 129.1180,
            focusOnMap: true,
            variantTag: 'all'
          },
          {
            id: 'd2-b3',
            time: '09:00 晨間備案',
            title: 'Blue Bottle 藍瓶咖啡 釜山民樂店',
            koreanName: '블루보틀 부산 민락 카페',
            category: 'cafe',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 13000,
            notes: '每日 09:00 開門，3–4 樓俯瞰水營江與廣安大橋，可外帶咖啡去排豚笑或抽號後喝。',
            naverUrl: 'https://map.naver.com/p/search/블루보틀%20부산%20민락',
            menuUrl: '',
            xhsUrl: xhsSearch('釜山 藍瓶咖啡 民樂'),
            xhsLabel: '📕 小紅書攻略',
            lat: 35.1544,
            lng: 129.1243,
            focusOnMap: true,
            variantTag: 'all'
          },
          {
            id: 'd2-b4',
            time: '雨天室內',
            title: 'Millac The Market（室內看海＋2F Olive Young）',
            koreanName: '밀락더마켓',
            category: 'spot',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 0,
            notes: '每日 10:00 開門，雨天＆等豚笑最佳室內去處，大片落地窗看廣安大橋、2F 有 Olive Young。',
            naverUrl: 'https://map.naver.com/p/search/밀락더마켓',
            menuUrl: '',
            xhsUrl: xhsSearch('釜山 Millac The Market'),
            xhsLabel: '📕 小紅書攻略',
            lat: 35.1541,
            lng: 129.1246,
            focusOnMap: true,
            variantTag: 'all'
          },
          {
            id: 'd2-b5',
            time: '雨天備案',
            title: 'MUSEUM 1 室內 LED 當代藝術館',
            koreanName: '뮤지엄 원 (센텀서로 20)',
            category: 'spot',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 36000,
            notes: '成人 ₩18,000/人，若臨時不想泡 Spa Land 的雨天室內展覽替換案。',
            naverUrl: 'https://map.naver.com/p/search/뮤지엄원%20부산',
            menuUrl: '',
            xhsUrl: xhsSearch('釜山 Museum 1 展覽'),
            xhsLabel: '📕 小紅書攻略',
            lat: 35.1675,
            lng: 129.1286,
            focusOnMap: true,
            variantTag: 'all'
          },
          {
            id: 'd2-b6',
            time: '16:30 備案',
            title: '南川朝鮮韓牛（高德寺備案）',
            koreanName: '남천 조선한우',
            category: 'food',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 50000,
            notes: '有韓牛肋條與帶皮豬五層，就在高德寺同生活圈。',
            naverUrl: 'https://map.naver.com/p/entry/place/1895436548',
            menuUrl: '',
            xhsUrl: xhsSearch('釜山 南川洞 朝鮮韓牛'),
            xhsLabel: '📕 小紅書攻略',
            lat: 35.1439,
            lng: 129.1102,
            focusOnMap: true,
            variantTag: 'all'
          },
          {
            id: 'd2-b7',
            time: '16:30 烤肉備案',
            title: '大淵洞 梁山泊（大片烤韓牛＋母豬五花，無午休）',
            koreanName: '대연동 양산박 (대연역 6번 출구)',
            category: 'food',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 78000,
            notes: '11:30–22:40 無午休、大淵站 6 號口 210m（離金海機場比南川近 2 站）。韓牛橫膈膜 ₩35,000＋國產母豬五花 ₩12,000，須自己烤。',
            naverUrl: 'https://map.naver.com/p/search/대연동%20양산박',
            menuUrl: '',
            xhsUrl: xhsSearch('釜山 大淵 梁山泊 韓牛 五花肉'),
            xhsLabel: '📕 小紅書攻略',
            lat: 35.1355,
            lng: 129.0928,
            focusOnMap: true,
            variantTag: 'all'
          }
        ]
      },
      {
        id: 'day-3',
        stageLabel: 'STAGE 03',
        date: '2026-12-18',
        weekday: '週五 FRI',
        title: '一起去大邱吃烤腸＆方吉菇菇快閃',
        areaLabel: 'DAEGU · 東大邱 ↔ 西門 ↔ 半月堂 ↔ 安吉郎',
        summary: '07:00 搭 KTX #146 赴大邱 → 東元燉排骨 → 西門市場＆桂山聖堂 → The Hyundai 方吉菇菇快閃 → 中華飯店炒烏龍 → 午茶 → 15:00–17:45 東城路＆Olive Young 慢慢逛（可選配前山夜景／金光石路）→ 18:15–19:55 安吉郎錢博士烤腸 → 21:38 KTX #357 回釜山！',
        activeVariant: 'all',
        variants: null,
        stops: [
          {
            id: 'd3-s1',
            time: '07:00 / 08:56 抵',
            title: '釜山站 KTX #146 → 東大邱站',
            koreanName: '부산역 KTX → 동대구역',
            category: 'transit',
            isKey: true,
            isReserved: true,
            cleared: false,
            costKrw: 62400,
            notes: '07:00 西面 7 號口搭 1 號線往釜山站，KTX #146 (08:05–08:56)，備案 #122 (08:20–09:06)。兩人來回估 ₩62,400。',
            naverUrl: 'https://map.naver.com/p/search/동대구역%20KTX',
            menuUrl: '',
            xhsUrl: xhsSearch('釜山到大邱 KTX 東大邱站'),
            xhsLabel: '📕 小紅書攻略',
            backupRefs: [
              { label: '備查：釜山 KTX 站入口', naverUrl: 'https://map.naver.com/p/search/부산역%20KTX', lat: 35.1152, lng: 129.0422 }
            ],
            lat: 35.8797,
            lng: 128.6285,
            focusOnMap: true,
            variantTag: 'all'
          },
          {
            id: 'd3-s2',
            time: '10:00–10:55',
            title: '東仁洞・東元燉排骨＋扁餃',
            koreanName: '동원찜갈비 (동인동 찜갈비골목)',
            category: 'food',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 50500,
            notes: '東大邱搭 1 號線到七星市場站 3 號口步行 11 分。澳洲牛 ₩24,000/人＋扁餃 5 片 ₩2,500（約 ₩50,500）；想提早開吃換鳳山。',
            naverUrl: 'https://map.naver.com/p/entry/place/1342161450',
            menuUrl: '',
            xhsUrl: xhsSearch('大邱 東仁洞 燉排骨 東元'),
            xhsLabel: '📕 小紅書攻略',
            backupRefs: [
              { label: '備案：鳳山燉排骨（開門較早）', backupId: 'd3-b1', naverUrl: 'https://map.naver.com/p/entry/place/37797335', lat: 35.8698, lng: 128.6059 }
            ],
            lat: 35.8705,
            lng: 128.6064,
            focusOnMap: true,
            variantTag: 'all'
          },
          {
            id: 'd3-s3',
            time: '11:15–12:15',
            title: '西門市場 2 區 → 桂山聖堂',
            koreanName: '대구 서문시장 → 계산성당',
            category: 'spot',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 8000,
            notes: '從東仁洞叫車約 20 分逛西門市場 2 區到 11:45，12:10 沿大路走到桂山聖堂拍教堂外觀，再散步到現代百貨。',
            naverUrl: 'https://map.naver.com/p/search/대구%20서문시장',
            menuUrl: '',
            xhsUrl: xhsSearch('大邱 西門市場 桂山聖堂'),
            xhsLabel: '📕 小紅書攻略',
            backupRefs: [
              { label: '順路：桂山聖堂定位', backupId: 'd3-b2', naverUrl: 'https://map.naver.com/p/search/대구%20계산성당', lat: 35.8686, lng: 128.5877 },
              { label: '雨天備案：藥令市韓醫藥博物館', backupId: 'd3-b3', naverUrl: 'https://map.naver.com/p/search/대구약령시한의약박물관', lat: 35.8675, lng: 128.5914 }
            ],
            lat: 35.8691,
            lng: 128.5806,
            focusOnMap: true,
            variantTag: 'all'
          },
          {
            id: 'd3-s4',
            time: '12:25–13:05',
            title: 'The Hyundai 大邱 B2・方吉菇菇 15 週年快閃',
            koreanName: '더현대 대구 B2 나메코 팝업',
            category: 'shop',
            isKey: true,
            isReserved: false,
            cleared: false,
            costKrw: 40000,
            notes: '開幕日預留充裕時間逛 B2 PEER 旁快閃區！因回程改搭 21:38 KTX #357 多出 2 小時緩衝，即使排隊也不用趕著砍掉紅豆麵包或下午茶。',
            naverUrl: 'https://map.naver.com/p/entry/place/20392932',
            menuUrl: '',
            xhsUrl: xhsSearch('大邱 The Hyundai 方吉菇菇 快閃'),
            xhsLabel: '📕 小紅書攻略',
            backupRefs: [
              { label: '備案：香村文化館（雨天室內 ₩1,000）', naverUrl: 'https://map.naver.com/p/search/대구%20향촌문화관', lat: 35.8732, lng: 128.5931 }
            ],
            lat: 35.8667,
            lng: 128.5906,
            focusOnMap: true,
            variantTag: 'all'
          },
          {
            id: 'd3-s5',
            time: '13:20–13:50',
            title: '中華飯店・大邱名物炒烏龍',
            koreanName: '중화반점 (대구 야끼우동)',
            category: 'food',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 13000,
            notes: '一盤 야끼우동 ₩13,000 兩人分（確認低消），午休前先下單。有時間才去近代胡同紅豆麵包。',
            naverUrl: 'https://map.naver.com/p/entry/place/13572015',
            menuUrl: '',
            xhsUrl: xhsSearch('大邱 中華飯店 炒烏龍 야끼우동'),
            xhsLabel: '📕 小紅書攻略',
            backupRefs: [
              { label: '順路：近代胡同紅豆麵包', naverUrl: 'https://map.naver.com/p/entry/place/37069804', lat: 35.8682, lng: 128.5904 }
            ],
            lat: 35.8696,
            lng: 128.5919,
            focusOnMap: true,
            variantTag: 'all'
          },
          {
            id: 'd3-s6',
            time: '14:05–14:35',
            title: '美都茶房（或 CAFE DEUN 甜點午茶）',
            koreanName: '미도다방 / 카페든(DEUN)',
            category: 'cafe',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 12000,
            notes: '想喝傳統熱茶選復古老店美都茶房，想吃韓系甜點拍碎石庭院選 CAFE DEUN。',
            naverUrl: 'https://map.naver.com/p/entry/place/15954867',
            menuUrl: '',
            xhsUrl: xhsSearch('大邱 美都茶房 CAFE DEUN'),
            xhsLabel: '📕 小紅書攻略',
            backupRefs: [
              { label: '備案：CAFE DEUN 東城路', backupId: 'd3-b3', naverUrl: 'https://map.naver.com/p/entry/place/2050558048', lat: 35.8673, lng: 128.5998 }
            ],
            lat: 35.8693,
            lng: 128.5931,
            focusOnMap: true,
            variantTag: 'all'
          },
          {
            id: 'd3-s7',
            time: '15:00–17:45',
            title: '東城路逛街｜Olive Young 大邱 Town＆One Figure＆Musinsa',
            koreanName: '올리브영 대구타운 (동성로5길 33)',
            category: 'shop',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 80000,
            notes: '傍晚東城路點燈最有氣氛！慢慢採買 Olive Young 大邱 Town（帶護照即時退稅 즉시환급）、One Figure 選物、Musinsa Standard（即時退稅）、拍貼機與 SPARK LAND 摩天輪；想加景點可選配 16:45 前山纜車夜景或金光石路。',
            naverUrl: 'https://map.naver.com/p/entry/place/1972119455',
            menuUrl: '',
            xhsUrl: 'https://www.rednote.com/discovery/item/6b0d65b0000000001802b3a9',
            xhsLabel: '📕 小紅書實測',
            backupRefs: [
              { label: '順路：One Figure 選物店', naverUrl: 'https://map.naver.com/p/entry/place/1096162068', lat: 35.8689, lng: 128.5968 },
              { label: '順逛：Musinsa Standard 大邱東城路店（即時退稅）', naverUrl: 'https://map.naver.com/p/search/무신사스탠다드%20동성로', lat: 35.8693, lng: 128.5952 },
              { label: '傍晚選配A：前山展望台夜景（纜車，近安吉郎）', backupId: 'd3-b5', naverUrl: 'https://map.naver.com/p/search/대구%20앞산케이블카', lat: 35.8295, lng: 128.5877 },
              { label: '傍晚選配B：金光石路壁畫街散步', backupId: 'd3-b6', naverUrl: 'https://map.naver.com/p/search/대구%20김광석다시그리기길', lat: 35.8599, lng: 128.6066 }
            ],
            lat: 35.8697,
            lng: 128.5947,
            focusOnMap: true,
            variantTag: 'all'
          },
          {
            id: 'd3-s8',
            time: '18:15–19:55',
            title: '安吉郎・錢博士烤腸（大邱主戰場）',
            koreanName: '돈박사곱창막창 (안지랑 곱창골목)',
            category: 'food',
            isKey: true,
            isReserved: false,
            cleared: false,
            costKrw: 41000,
            notes: '天黑點燈烤腸街最有氣氛、肚子也剛好餓！安吉郎站 2 號口 386 m，點 4 號豬末腸＋豬小腸拼盤 ₩41,000。20:00–20:10 離店搭 1 號線約 20:55 抵東大邱站，從容搭 21:38 KTX #357（22:24 抵釜山站）。',
            naverUrl: 'https://map.naver.com/p/entry/place/16324589',
            menuUrl: 'https://m.place.naver.com/restaurant/16324589/menu/list',
            xhsUrl: xhsSearch('大邱 安吉郎 烤腸 錢博士'),
            xhsLabel: '📕 小紅書攻略',
            backupRefs: [
              { label: '備案：연막창 烤腸', backupId: 'd3-b4', naverUrl: 'https://map.naver.com/p/entry/place/2014703119', lat: 35.8388, lng: 128.5739 },
              { label: '備案：出勤路烤腸', naverUrl: 'https://map.naver.com/p/entry/place/1400280954', lat: 35.8381, lng: 128.5731 }
            ],
            lat: 35.8384,
            lng: 128.5734,
            focusOnMap: true,
            variantTag: 'all'
          },
          {
            id: 'd3-s9',
            time: '23:00 回西面（選配）',
            title: '第三晚選配宵夜・No More Pizza 或超商點心',
            koreanName: '노모어피자 부산서면점',
            category: 'food',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 20800,
            notes: '22:24 抵釜山站轉 1 號線約 22:55–23:05 回西面。因 18:15–19:55 剛吃完烤腸且時間較晚，視肚子與店家最後點餐時間決定是否外帶雙拼 R ₩20,800，或改在超商買點心／草莓牛奶回飯店早點休息！不納入大邱地圖預設縮放。',
            naverUrl: 'https://map.naver.com/p/entry/place/1371481460',
            menuUrl: 'https://m.place.naver.com/restaurant/1371481460/menu/list',
            xhsUrl: xhsSearch('韓國 No More Pizza 玉米蝦 披薩'),
            xhsLabel: '📕 小紅書攻略',
            backupRefs: [
              { label: '備案：BHC 釜田店外帶', naverUrl: 'https://map.naver.com/p/search/BHC%20부전점', lat: 35.1615, lng: 129.0600 }
            ],
            lat: 35.1534,
            lng: 129.0604,
            focusOnMap: false,
            variantTag: 'all'
          }
        ],
        backups: [
          {
            id: 'd3-b1',
            time: '10:00 備案',
            title: '鳳山燉排骨（東元排隊時替換）',
            koreanName: '봉산찜갈비',
            category: 'food',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 48000,
            notes: '同樣位於東仁洞燉排骨巷，較早開門。',
            naverUrl: 'https://map.naver.com/p/entry/place/37797335',
            menuUrl: '',
            xhsUrl: xhsSearch('大邱 鳳山燉排骨'),
            xhsLabel: '📕 小紅書攻略',
            lat: 35.8698,
            lng: 128.6059,
            focusOnMap: true,
            variantTag: 'all'
          },
          {
            id: 'd3-b2',
            time: '12:00 順路',
            title: '桂山聖堂 & 近代胡同紅豆麵包',
            koreanName: '대구 계산성당 / 근대골목단팥빵',
            category: 'spot',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 6000,
            notes: '西門市場往現代百貨必經地標與排隊伴手禮。',
            naverUrl: 'https://map.naver.com/p/search/대구%20계산성당',
            menuUrl: '',
            xhsUrl: xhsSearch('大邱 桂山聖堂 近代胡同紅豆麵包'),
            xhsLabel: '📕 小紅書攻略',
            lat: 35.8686,
            lng: 128.5877,
            focusOnMap: true,
            variantTag: 'all'
          },
          {
            id: 'd3-b3',
            time: '14:10 備案',
            title: 'CAFE DEUN / 藥令市韓醫藥博物館',
            koreanName: '카페든(DEUN) / 대구약령시한의약박물관',
            category: 'cafe',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 14000,
            notes: 'DEUN 東城路開到凌晨；韓醫藥博物館常設展免費（下雨取代戶外散步）。',
            naverUrl: 'https://map.naver.com/p/entry/place/2050558048',
            menuUrl: '',
            xhsUrl: xhsSearch('大邱 藥令市 韓醫藥博物館'),
            xhsLabel: '📕 小紅書攻略',
            lat: 35.8673,
            lng: 128.5998,
            focusOnMap: true,
            variantTag: 'all'
          },
          {
            id: 'd3-b4',
            time: '18:15 備案',
            title: '安吉郎烤腸備案（연막창 / 出勤路）',
            koreanName: '연막창 / 출근길곱창막창',
            category: 'food',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 40000,
            notes: '錢博士若客滿時的同條街備案烤腸。',
            naverUrl: 'https://map.naver.com/p/entry/place/2014703119',
            menuUrl: '',
            xhsUrl: xhsSearch('大邱 安吉郎 烤腸一條街'),
            xhsLabel: '📕 小紅書攻略',
            lat: 35.8388,
            lng: 128.5739,
            focusOnMap: true,
            variantTag: 'all'
          },
          {
            id: 'd3-b5',
            time: '16:45 夜景選配',
            title: '前山展望台夜景（前山纜車，就在安吉郎旁）',
            koreanName: '앞산케이블카 / 앞산전망대',
            category: 'spot',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 24000,
            notes: '12 月大邱約 17:15 天黑，16:45 從東城路叫車約 15 分搭纜車看黃昏轉夜景，下山同區直接接 18:30 安吉郎烤腸！山上風大很冷注意保暖。',
            naverUrl: 'https://map.naver.com/p/search/대구%20앞산케이블카',
            menuUrl: '',
            xhsUrl: xhsSearch('大邱 前山展望台 纜車 夜景'),
            xhsLabel: '📕 小紅書攻略',
            lat: 35.8295,
            lng: 128.5877,
            focusOnMap: true,
            variantTag: 'all'
          },
          {
            id: 'd3-b6',
            time: '16:30 傍晚選配',
            title: '金光石路（壁畫街傍晚散步＆咖啡）',
            koreanName: '김광석다시그리기길',
            category: 'spot',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 10000,
            notes: '離東城路很近，傍晚點燈配街頭壁畫與小店很好拍；逛完搭 1 號線去安吉郎吃 18:30 烤腸。',
            naverUrl: 'https://map.naver.com/p/search/대구%20김광석다시그리기길',
            menuUrl: '',
            xhsUrl: xhsSearch('大邱 金光石路 壁畫街'),
            xhsLabel: '📕 小紅書攻略',
            lat: 35.8599,
            lng: 128.6066,
            focusOnMap: true,
            variantTag: 'all'
          }
        ]
      },
      {
        id: 'day-4',
        stageLabel: 'STAGE 04',
        date: '2026-12-19',
        weekday: '週六 SAT',
        title: '南浦帝王蟹午餐，晚上一起回台灣',
        areaLabel: 'BUSAN · 西面 ↔ 南浦・札嘎其 ↔ 金海機場',
        summary: '09:45 Browndot 退房寄箱（可切換方案B機張線）→ ISAAC 西面樂天＆SISIHOSI → 新東亞市場 85/87 號清蒸帝王蟹 → BIFF 糖餅＆國際市場 → 十二點手沖 → 樂天光復超市＆古來思魚糕 → 富平草莓＆牛腸 → 金海 ZE987 回台！',
        activeVariant: 'A',
        variants: [
          { id: 'A', label: '方案A：南浦新東亞市場＋BIFF 逛街線（預設）' },
          { id: 'B', label: '方案B：機張名品大蟹＋西面採買線' }
        ],
        stops: [
          {
            id: 'd4-s1',
            time: '09:45',
            title: 'Browndot 退房寄箱（早起可選配虛心廳）',
            koreanName: '브라운도트 서면 체크아웃 짐보관',
            category: 'hotel',
            isKey: true,
            isReserved: true,
            cleared: false,
            costKrw: 0,
            notes: '退房確認可寄放到 17:30–17:45 並拍寄物憑證。若要早起去虛心廳東萊溫泉（06:30 出門），09:45 前回飯店寄箱即可。',
            naverUrl: 'https://map.naver.com/p/entry/place/1447724493',
            menuUrl: '',
            xhsUrl: xhsSearch('釜山 西面 飯店 寄放行李 虛心廳'),
            xhsLabel: '📕 小紅書攻略',
            backupRefs: [
              { label: '早起選配：虛心廳東萊溫泉', backupId: 'd4-b4', naverUrl: 'https://map.naver.com/p/search/허심청%20동래온천', lat: 35.2206, lng: 129.0825 },
              { label: '早起選配：釜田市場（08:00 開，釜山最大傳統市場）', backupId: 'd4-b6', naverUrl: 'https://map.naver.com/p/search/부전시장', lat: 35.1626, lng: 129.0604 }
            ],
            lat: 35.1566,
            lng: 129.0518,
            focusOnMap: true,
            variantTag: 'all'
          },
          {
            id: 'd4-s2a',
            time: '10:05–11:15',
            title: 'ISAAC 西面樂天店 → 樂天 B1 SISIHOSI',
            koreanName: '이삭토스트 서면롯데점 / 시시호시',
            category: 'food',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 7700,
            notes: '外帶火腿起司＋特製火腿共 ₩7,700；10:30 去樂天百貨 B1 SISIHOSI 找 Joguman 周邊，11:25 搭 1 號線往札嘎其。',
            naverUrl: 'https://map.naver.com/p/entry/place/20532066',
            menuUrl: '',
            xhsUrl: xhsSearch('釜山 西面 樂天百貨 SISIHOSI Joguman'),
            xhsLabel: '📕 小紅書攻略',
            backupRefs: [
              { label: '順路：樂天百貨 SISIHOSI 選物', naverUrl: 'https://map.naver.com/p/entry/place/1916556169', lat: 35.1570, lng: 129.0564 },
              { label: '備案：濟州家鮑魚粥（樂天後方 07:30 開）', backupId: 'd4-b5', naverUrl: 'https://map.naver.com/p/entry/place/16409300', lat: 35.1554, lng: 129.0569 },
              { label: '同棟 7F：Wacky WiLLy 樂天西面店', naverUrl: 'https://map.naver.com/p/search/롯데백화점%20부산본점%20와키윌리', lat: 35.1569, lng: 129.0562 }
            ],
            lat: 35.1568,
            lng: 129.0558,
            focusOnMap: true,
            variantTag: 'A'
          },
          {
            id: 'd4-s3a',
            time: '11:55–13:15',
            title: '新東亞市場 1F 85/87 號・清蒸帝王蟹',
            koreanName: '신동아수산물종합시장 85호 보배상회',
            category: 'food',
            isKey: true,
            isReserved: false,
            cleared: false,
            costKrw: 180000,
            notes: '兩人抓 ₩150,000–200,000 找 1.5–1.8kg 活蟹清蒸剪腳＋熟鮑魚 2–3 顆。先出示韓文卡不吃生魚片、全熟，請店家寫明含上桌與料理費總價！',
            naverUrl: 'https://map.naver.com/p/search/신동아수산물종합시장',
            menuUrl: '',
            xhsUrl: xhsSearch('釜山 新東亞市場 帝王蟹 85號'),
            xhsLabel: '📕 小紅書攻略',
            backupRefs: [
              { label: '比價備案：札嘎其 100 號白虎商會', backupId: 'd4-b1', naverUrl: 'https://map.naver.com/p/entry/place/37879422', lat: 35.0966, lng: 129.0306 },
              { label: '不吃蟹替換：18 號餛飩屋', backupId: 'd4-b2', naverUrl: 'https://map.naver.com/p/entry/place/11576166', lat: 35.0985, lng: 129.0285 },
              { label: '不吃蟹替換：厚切起司豬排', naverUrl: 'https://map.naver.com/p/entry/place/2075664303', lat: 35.0989, lng: 129.0298 }
            ],
            lat: 35.0972,
            lng: 129.0315,
            focusOnMap: true,
            variantTag: 'A'
          },
          {
            id: 'd4-s4a',
            time: '13:15–14:00',
            title: 'BIFF 堅果糖餅 → 國際市場 → 光復路',
            koreanName: 'BIFF광장 씨앗호떡 / 국제시장',
            category: 'spot',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 6000,
            notes: '堅果糖餅分食，13:40 逛 모음집 角色周邊、BIG SHOP 雜貨。',
            naverUrl: 'https://map.naver.com/p/search/BIFF광장',
            menuUrl: '',
            xhsUrl: xhsSearch('釜山 BIFF廣場 堅果糖餅 國際市場'),
            xhsLabel: '📕 小紅書攻略',
            backupRefs: [
              { label: '順路：모음집 雜貨周邊', backupId: 'd4-b3', naverUrl: 'https://map.naver.com/p/entry/place/1016719010', lat: 35.1008, lng: 129.0281 },
              { label: '雨天備案：釜山近現代歷史館金庫特展', naverUrl: 'https://map.naver.com/p/search/부산근현대역사관', lat: 35.1023, lng: 129.0320 }
            ],
            lat: 35.0987,
            lng: 129.0289,
            focusOnMap: true,
            variantTag: 'A'
          },
          {
            id: 'd4-s5a',
            time: '14:15–14:35',
            title: '光復洞・十二點手沖咖啡',
            koreanName: '12시 광복점 (열두시)',
            category: 'cafe',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 11000,
            notes: '沒座位就換南浦站星巴克；採買時間緊也可省略這站。',
            naverUrl: 'https://map.naver.com/p/entry/place/1145791761',
            menuUrl: '',
            xhsUrl: xhsSearch('釜山 南浦洞 光復路 咖啡'),
            xhsLabel: '📕 小紅書攻略',
            backupRefs: [
              { label: '備案：南浦站星巴克', naverUrl: 'https://map.naver.com/p/search/스타벅스%20남포역점', lat: 35.0980, lng: 129.0348 }
            ],
            lat: 35.0996,
            lng: 129.0322,
            focusOnMap: true,
            variantTag: 'A'
          },
          {
            id: 'd4-s6a',
            time: '14:45–15:25',
            title: '樂天超市光復店＆古來思魚糕最後補貨',
            koreanName: '롯데마트 광복점 / 고래사어묵',
            category: 'shop',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 40000,
            notes: '超市補海苔脆片與迷你藥菓（抓 30 分），再到同棟 Aqua Mall B1 古來思魚糕；留意回程行李公斤數。',
            naverUrl: 'https://map.naver.com/p/search/롯데마트%20광복점',
            menuUrl: '',
            xhsUrl: xhsSearch('釜山 南浦 樂天超市 必買 古來思魚糕'),
            xhsLabel: '📕 小紅書攻略',
            backupRefs: [
              { label: '同棟：古來思魚糕 Aqua Mall B1', naverUrl: 'https://map.naver.com/p/entry/place/37568577', lat: 35.0982, lng: 129.0362 },
              { label: '同棟 1F / 光復路：Wacky WiLLy 樂天光復店', naverUrl: 'https://map.naver.com/p/search/와키윌리%20광복', lat: 35.0982, lng: 129.0365 }
            ],
            lat: 35.0984,
            lng: 129.0366,
            focusOnMap: true,
            variantTag: 'A'
          },
          {
            id: 'd4-s7a',
            time: '15:35–16:45',
            title: '富平市場・看雪香草莓＆鹽烤牛腸',
            koreanName: '부평깡통시장 / 양곱창',
            category: 'food',
            isKey: true,
            isReserved: false,
            cleared: false,
            costKrw: 42000,
            notes: '先看草莓價格（₩9,900/10,000 先問是否 500g，務必韓國吃完）。餓了加吃鹽烤牛腸小盤＋兩碗飯約 ₩42,000；16:45 搭 1 號線回西面取箱。',
            naverUrl: 'https://map.naver.com/p/entry/place/13491723',
            menuUrl: '',
            xhsUrl: xhsSearch('釜山 富平罐頭市場 草莓 烤牛腸'),
            xhsLabel: '📕 小紅書攻略',
            backupRefs: [
              { label: '點位：富平鹽烤牛腸', naverUrl: 'https://map.naver.com/p/entry/place/13001506', lat: 35.1022, lng: 129.0266 }
            ],
            lat: 35.1020,
            lng: 129.0260,
            focusOnMap: true,
            variantTag: 'A'
          },
          {
            id: 'd4-s2b',
            time: '10:00 機張線',
            title: '國鐵釜田站搭東海線 → 機張站',
            koreanName: '부전역 동해선 → 기장역 1번출구',
            category: 'transit',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 4000,
            notes: '退房寄箱後往釜田站搭東海線，車程約 35 分；機張站 1 號口步行 426 m 到市場。',
            naverUrl: 'https://map.naver.com/p/search/기장역%20동해선',
            menuUrl: '',
            xhsUrl: xhsSearch('釜山 機張市場 東海線 交通'),
            xhsLabel: '📕 小紅書攻略',
            backupRefs: [
              { label: '起點：國鐵釜田站', naverUrl: 'https://map.naver.com/p/search/부전역%20동해선', lat: 35.1646, lng: 129.0602 }
            ],
            lat: 35.2442,
            lng: 129.2185,
            focusOnMap: true,
            variantTag: 'B'
          },
          {
            id: 'd4-s3b',
            time: '11:30–13:30',
            title: '機張名品大蟹・清蒸帝王蟹大餐',
            koreanName: '기장명품대게 (차성동로73번길 5)',
            category: 'food',
            isKey: true,
            isReserved: false,
            cleared: false,
            costKrw: 185000,
            notes: '門牌 5 號。先問活蟹重量、當日總價及上桌費，清蒸配熟鮑魚。14:00 前搭東海線回西面逛街。',
            naverUrl: 'https://m.place.naver.com/restaurant/1353245262/home',
            menuUrl: 'https://m.place.naver.com/restaurant/1353245262/home',
            xhsUrl: xhsSearch('釜山 機張市場 帝王蟹 名品大蟹'),
            xhsLabel: '📕 小紅書攻略',
            backupRefs: [
              { label: '方案A替代：南浦新東亞市場', naverUrl: 'https://map.naver.com/p/search/신동아수산물종합시장', lat: 35.0972, lng: 129.0315 }
            ],
            lat: 35.2447,
            lng: 129.2145,
            focusOnMap: true,
            variantTag: 'B'
          },
          {
            id: 'd4-s4b',
            time: '14:40–17:15',
            title: '西面 Olive Young Town＆果攤最後採買',
            koreanName: '올리브영 서면타운 / 부성상회',
            category: 'shop',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 45000,
            notes: '補齊保養品與鮮草莓，17:30 回 Browndot 領箱。',
            naverUrl: 'https://map.naver.com/p/entry/place/20581791',
            menuUrl: '',
            xhsUrl: 'https://www.rednote.com/discovery/item/6b0d65b0000000001802b3a9',
            xhsLabel: '📕 小紅書實測',
            backupRefs: [
              { label: '西面草莓果攤 부성상회', naverUrl: 'https://map.naver.com/p/entry/place/19796663', lat: 35.1560, lng: 129.0579 }
            ],
            lat: 35.1552,
            lng: 129.0595,
            focusOnMap: true,
            variantTag: 'B'
          },
          {
            id: 'd4-s8',
            time: '17:50 帶箱 / 22:10 飛',
            title: 'Browndot 領箱 → 釜岩 → 金海國際線 ZE987 回台',
            koreanName: '김해국제공항 국제선 출발 (ZE987)',
            category: 'transit',
            isKey: true,
            isReserved: true,
            cleared: false,
            costKrw: 4400,
            notes: '19:00 前抵金海 2F 報到退稅（退稅品先告知櫃檯）。管制區 K 拉麵 20:30 前點餐，21:00 後可找 2F CU；12/20 00:25 抵桃園。',
            naverUrl: 'https://map.naver.com/p/search/김해국제공항%20국제선%20출발',
            menuUrl: '',
            xhsUrl: xhsSearch('釜山 金海機場 退稅 出境 CU拉麵'),
            xhsLabel: '📕 小紅書攻略',
            backupRefs: [
              { label: '出發前先回：Browndot 飯店領箱', naverUrl: 'https://map.naver.com/p/entry/place/1447724493', lat: 35.1566, lng: 129.0518 }
            ],
            lat: 35.1795,
            lng: 128.9382,
            focusOnMap: true,
            variantTag: 'all'
          }
        ],
        backups: [
          {
            id: 'd4-b1',
            time: '12:00 比價',
            title: '札嘎其主樓 1F 100 號・白虎商會（比價備案）',
            koreanName: '자갈치시장 100호 백호상회',
            category: 'food',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 180000,
            notes: '新東亞 85 號比價用，先談妥二樓料理費與上桌費總價再上樓。',
            naverUrl: 'https://map.naver.com/p/entry/place/37879422',
            menuUrl: '',
            xhsUrl: xhsSearch('釜山 札嘎其市場 白虎 100號 帝王蟹'),
            xhsLabel: '📕 小紅書攻略',
            lat: 35.0966,
            lng: 129.0306,
            focusOnMap: true,
            variantTag: 'all'
          },
          {
            id: 'd4-b2',
            time: '午餐備案',
            title: '18 號餛飩屋 / 厚切起司豬排（不吃蟹替換）',
            koreanName: '18번완당집 / 돈카츠',
            category: 'food',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 22000,
            notes: '12:15 蟹價不合可吃 18 號餛飩兩人約 ₩22,000（15:45–16:15 午休），或厚切豬排。',
            naverUrl: 'https://map.naver.com/p/entry/place/11576166',
            menuUrl: '',
            xhsUrl: xhsSearch('釜山 南浦 18號餛飩屋'),
            xhsLabel: '📕 小紅書攻略',
            lat: 35.0985,
            lng: 129.0285,
            focusOnMap: true,
            variantTag: 'all'
          },
          {
            id: 'd4-b3',
            time: '13:40 逛街',
            title: '모음집 韓系文創雜貨 / 釜山近現代歷史館',
            koreanName: '모음집 / 부산근현대역사관',
            category: 'shop',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 20000,
            notes: '國際市場周邊質感小店；遇雨可免費進近現代歷史館 B1 金庫特展。',
            naverUrl: 'https://map.naver.com/p/entry/place/1016719010',
            menuUrl: '',
            xhsUrl: xhsSearch('釜山 國際市場 모음집 釜山近現代歷史館'),
            xhsLabel: '📕 小紅書攻略',
            lat: 35.1008,
            lng: 129.0281,
            focusOnMap: true,
            variantTag: 'all'
          },
          {
            id: 'd4-b4',
            time: '06:30 早起選配',
            title: '虛心廳東萊溫泉（需 09:45 前回飯店退房）',
            koreanName: '허심청 (부산 동래구 온천장로107번길 32)',
            category: 'spot',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 44000,
            notes: '06:30–06:40 離開西面，08:55 前從溫泉回飯店，週六溫泉加汗蒸約 ₩22,000/人。',
            naverUrl: 'https://map.naver.com/p/search/허심청%20동래온천',
            menuUrl: '',
            xhsUrl: xhsSearch('釜山 虛心廳 東萊溫泉'),
            xhsLabel: '📕 小紅書攻略',
            lat: 35.2206,
            lng: 129.0825,
            focusOnMap: false,
            variantTag: 'all'
          },
          {
            id: 'd4-b5',
            time: '08:30 早餐備案',
            title: '濟州家西面店｜鮑魚粥（想喝熱粥選配）',
            koreanName: '제주가 서면점 (전복죽)',
            category: 'food',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 24000,
            notes: '樂天百貨後方，週六約 07:30 開門，小碗 ₩12,000／大碗 ₩17,000，吃完剛好順逛樂天 B1。',
            naverUrl: 'https://map.naver.com/p/entry/place/16409300',
            menuUrl: 'https://m.place.naver.com/restaurant/16409300/menu/list',
            xhsUrl: xhsSearch('釜山 西面 濟州家 鮑魚粥'),
            xhsLabel: '📕 小紅書攻略',
            lat: 35.1554,
            lng: 129.0569,
            focusOnMap: true,
            variantTag: 'all'
          },
          {
            id: 'd4-b6',
            time: '08:30 早起選配',
            title: '釜田市場（釜山最大在地傳統市場，08:00 開）',
            koreanName: '부전시장 (서면 인접)',
            category: 'spot',
            isKey: false,
            isReserved: false,
            cleared: false,
            costKrw: 15000,
            notes: '離西面飯店步行約 12 分／地鐵 1 站，早上 08:00 就超熱鬧！買鮮草莓、現做魚糕、紫菜飯捲最道地便宜，09:30 回飯店退房寄箱。',
            naverUrl: 'https://map.naver.com/p/search/부전시장',
            menuUrl: '',
            xhsUrl: xhsSearch('釜山 釜田市場 傳統市場 草莓'),
            xhsLabel: '📕 小紅書攻略',
            lat: 35.1626,
            lng: 129.0604,
            focusOnMap: true,
            variantTag: 'all'
          }
        ]
      }
    ],
    /* 便利超商、Olive Young、樂天/Emart 超市、市場＆草莓、連鎖咖啡＆ISAAC 完整攻略 */
    guides: [
      {
        id: 'gd-cvs-1',
        category: 'cvs',
        title: 'YOZM 藍莓／原味希臘乾優格 (130g)',
        koreanName: '요즘 그릭요거트 블루베리 / 플레인',
        store: 'GS25 / 7-ELEVEN 冷藏櫃',
        price: '₩4,900–5,000',
        tip: '首買一盒！藍莓款果醬不死甜、先拌半份果醬最剛好，質地超濃稠。',
        naverUrl: 'https://map.naver.com/p/search/서면역%20GS25',
        xhsUrl: 'https://www.rednote.com/discovery/item/6b003d7d000000002c00f39d',
        lat: 35.1575,
        lng: 129.0592,
        checked: false
      },
      {
        id: 'gd-cvs-2',
        category: 'cvs',
        title: 'Maeil Bio 希臘優格擠袋 (原味／蜂蜜 120g)',
        koreanName: '매일바이오 그릭요거트 to go 플레인／허니',
        store: 'GS25 / CU 冷藏櫃',
        price: '約 ₩3,400',
        tip: '趕 08:05 大邱 KTX 早班車時超好拿的一袋！可直接吸食免湯匙。',
        naverUrl: 'https://map.naver.com/p/search/서면역%20GS25',
        xhsUrl: xhsSearch('韓國 超商 優格擠袋 Maeil'),
        lat: 35.1575,
        lng: 129.0592,
        checked: false
      },
      {
        id: 'gd-cvs-3',
        category: 'cvs',
        title: '韓貞仙優格麻糬 (80g)',
        koreanName: '한정선 요거트 찹쌀떡',
        store: 'GS25 冷凍櫃（可用 우리동네GS 查庫存）',
        price: '₩3,900',
        tip: '買一顆先試！照包裝室溫回溫約 5 分鐘外皮 Q 彈、抹茶或優格內餡最推。',
        naverUrl: 'https://map.naver.com/p/search/서면역%20GS25',
        xhsUrl: 'https://www.rednote.com/discovery/item/6b023b30000000000f039246',
        lat: 35.1575,
        lng: 129.0592,
        checked: false
      },
      {
        id: 'gd-cvs-4',
        category: 'cvs',
        title: '香蕉牛奶 ＋ 冰杯 ＋ Cantata 榛果袋咖啡 DIY',
        koreanName: '빙그레 바나나맛우유 + 얼음컵 + 칸타타 헤이즐넛',
        store: 'GS25 / CU / 7-ELEVEN',
        price: '約 ₩4,000 組',
        tip: '小紅書經典超商神仙喝法：冰杯倒入半瓶香蕉牛奶＋袋裝榛果黑咖啡，秒變香蕉冰拿鐵。',
        naverUrl: 'https://map.naver.com/p/search/서면역%20CU',
        xhsUrl: 'https://www.rednote.com/discovery/item/6b066aef000000001803b414',
        lat: 35.1570,
        lng: 129.0586,
        checked: false
      },
      {
        id: 'gd-cvs-5',
        category: 'cvs',
        title: '超商早餐：鮪魚美乃滋三角飯糰＋飯捲＋感動蛋',
        koreanName: '참치마요 삼각김밥 / 참치김밥 + 감동란',
        store: 'GS25 / CU',
        price: '₩1,200–3,500',
        tip: '鮪魚 mayo 最溫和不辣、全州拌飯微辣；感動蛋是半熟濕潤口感，趕 KTX 時配白牛奶最省時。',
        naverUrl: 'https://map.naver.com/p/search/부산역%20GS25',
        xhsUrl: xhsSearch('韓國 便利商店 早餐 三角飯糰 感動蛋'),
        lat: 35.1152,
        lng: 129.0422,
        checked: false
      },
      {
        id: 'gd-cvs-6',
        category: 'cvs',
        title: '宵夜泡麵＆微波餐：Omori 泡菜鍋杯麵／真拉麵溫和味',
        koreanName: '오모리김치찌개라면 / 오뚜기 진라면 순한맛 / 혜자도시락',
        store: 'GS25 專屬 PB / 各大超商',
        price: '₩1,300–6,500',
        tip: 'Omori 泡菜鍋酸香微辣、不倒翁藍標真拉麵溫和版不吃辣首選；想吃整份便當找 GS25 惠子系列醬油烤肉。',
        naverUrl: 'https://map.naver.com/p/search/서면역%20GS25',
        xhsUrl: 'https://www.rednote.com/discovery/item/6a2b8c97000000002202010b',
        lat: 35.1575,
        lng: 129.0592,
        checked: false
      },
      {
        id: 'gd-oy-1',
        category: 'oliveyoung',
        title: 'VT PDRN 刷頭頭皮精華 (100ml)｜品號 A000001004351',
        koreanName: 'VT 피디알엔 리들샷 브러쉬 헤어세럼',
        store: 'Olive Young 西面 Town / 大邱 Town',
        price: '特價約 ₩20,900（原 ₩26,000）',
        tip: '找淺藍一體刷頭！把品號直接給店員查最快；約 ₩21,000 內可入手，帶護照結帳喊 즉시환급 即時退稅。',
        naverUrl: 'https://map.naver.com/p/entry/place/1972119455',
        xhsUrl: 'https://www.rednote.com/discovery/item/6b0d65b0000000001802b3a9',
        lat: 35.8697,
        lng: 128.5947,
        checked: false
      },
      {
        id: 'gd-oy-2',
        category: 'oliveyoung',
        title: 'AESTURA 365 保濕霜 ＆ beplain 綠豆弱酸性洗面乳',
        koreanName: '에스트라 아토베리어 365 크림 / 비플레인 녹두 약산성 클렌징폼',
        store: 'Olive Young 各旗艦店',
        price: '約 ₩16,000–28,000',
        tip: 'AESTURA 冬天乾冷超滋潤（油肌先試質地）；beplain 綠豆洗面乳洗完溫和不刺眼，小紅書高回購。',
        naverUrl: 'https://map.naver.com/p/entry/place/20581791',
        xhsUrl: 'https://www.rednote.com/discovery/item/6af58689000000002b02b0f9',
        lat: 35.1552,
        lng: 129.0595,
        checked: false
      },
      {
        id: 'gd-oy-3',
        category: 'oliveyoung',
        title: 'Anua PDRN 玻尿酸精華 / SKIN1004 積雪草水感防曬',
        koreanName: '아누아 피디알엔 100 세럼 / 스킨1004 워터핏 선세럼',
        store: 'Olive Young 西面/大邱 Town',
        price: '₩25,850 補充組 / ₩15,000 左右',
        tip: 'Anua 30+30ml 補充組 CP 值高；SKIN1004 藍蓋水感防曬偏水潤有光澤，先試手背再拿。',
        naverUrl: 'https://map.naver.com/p/entry/place/1972119455',
        xhsUrl: 'https://www.rednote.com/discovery/item/6b0d65b0000000001802b3a9',
        lat: 35.8697,
        lng: 128.5947,
        checked: false
      },
      {
        id: 'gd-oy-4',
        category: 'oliveyoung',
        title: 'So Natural FIXX 定妝噴霧 / Fillimilli 加熱睫毛器',
        koreanName: '쏘내추럴 픽서 / 필리밀리 히팅뷰러',
        store: 'Olive Young 美妝區',
        price: '約 ₩16,000 / ₩18,900',
        tip: 'FIXX 粉瓶偏水光奶油肌妝感；Fillimilli 注意區分充電式 충전 타입 與電池式。避雷提醒：Numbuzin 3 號部分人敷會微刺。',
        naverUrl: 'https://map.naver.com/p/entry/place/20581791',
        xhsUrl: 'https://www.rednote.com/discovery/item/6b06d9470000000023012d80',
        lat: 35.1552,
        lng: 129.0595,
        checked: false
      },
      {
        id: 'gd-oy-5',
        category: 'oliveyoung',
        title: 'ILLIYOON 神經醯胺乳液組 / Delight Project 披薩貝果脆片',
        koreanName: '일리윤 세라마이드 아토 로션 / 딜라이트 프로젝트 리얼피자 베이글칩',
        store: 'Olive Young 零食＆身體乳區',
        price: '₩24,500 大組 / ₩3,700 小包',
        tip: '注意 ILLIYOON 934ml 約 1kg 需算入回程行李重量；貝果脆片推薦披薩口味小包好分食。',
        naverUrl: 'https://map.naver.com/p/entry/place/1972119455',
        xhsUrl: xhsSearch('Olive Young 貝果脆片 ILLIYOON'),
        lat: 35.8697,
        lng: 128.5947,
        checked: false
      },
      {
        id: 'gd-mart-1',
        category: 'mart',
        title: '樂天光復店：Today’s Good 海苔脆片＆大川海苔鬆',
        koreanName: '오늘좋은 김부각 구운마늘&새우 / 대천 김자반',
        store: '南浦 樂天超市光復店 B1',
        price: '₩1,990 (50g) / ₩4,990',
        tip: '烤蒜蝦味海苔脆片小包輕巧超涮嘴！另有原味與青陽辣椒美乃滋口味；最後 10 分鐘去結帳。',
        naverUrl: 'https://map.naver.com/p/search/롯데마트%20광복점',
        xhsUrl: xhsSearch('釜山 樂天超市 光復店 海苔脆片'),
        lat: 35.0984,
        lng: 129.0366,
        checked: false
      },
      {
        id: 'gd-mart-2',
        category: 'mart',
        title: '樂天光復店：Bibigo / Today’s Good 迷你藥菓 & 古來思魚糕',
        koreanName: '비비고 미니약과 (90g) / 고래사어묵',
        store: '樂天光復店 ＆ Aqua Mall B1',
        price: '₩2,000–4,990',
        tip: '怕太甜先拿 Bibigo 90g (₩2,000) 試吃，要分送親友選 Today’s Good 500g 獨立小包裝；古來思魚糕可買真空包。',
        naverUrl: 'https://map.naver.com/p/entry/place/37568577',
        xhsUrl: xhsSearch('釜山 古來思魚糕 樂天超市 藥菓'),
        lat: 35.0982,
        lng: 129.0362,
        checked: false
      },
      {
        id: 'gd-mart-3',
        category: 'mart',
        title: 'Emart No Brand 必掃：紫地瓜脆片・糖面薄脆餅・大麥茶',
        koreanName: '노브랜드 자색고구마칩 / 슈가크래커 / 보리차',
        store: 'Emart 文峴店 2F No Brand（備選）',
        price: '₩980–1,980',
        tip: '紫地瓜脆片 160g ₩1,480、酸奶油洋芋片 ₩1,480、大麥茶 500ml ₩980；茶包避開人蔘/紅蔘 인삼·홍삼 字樣。',
        naverUrl: 'https://map.naver.com/p/search/이마트%20문현점',
        xhsUrl: xhsSearch('韓國 Emart No Brand 紫地瓜脆片 必買'),
        lat: 35.1445,
        lng: 129.0645,
        checked: false
      },
      {
        id: 'gd-mkt-1',
        category: 'market',
        title: '雪香草莓採買攻略：西面 부성상회 vs 富平市場 vs Homeplus',
        koreanName: '설향 딸기 (부성상회 / 부평깡통시장)',
        store: '西面市場 / 富平市場 / Homeplus 釜田',
        price: '500g 約 ₩13,000–16,000（特價 ₩10,000）',
        tip: '買前必看盒底有無壓傷積水、確認是 250g 還是 500g！兩人先買 1 盒回飯店洗來吃，鮮果嚴禁帶回台灣。',
        naverUrl: 'https://map.naver.com/p/entry/place/19796663',
        xhsUrl: xhsSearch('釜山 買草莓 西面市場 富平市場 雪香'),
        lat: 35.1560,
        lng: 129.0579,
        checked: false
      },
      {
        id: 'gd-mkt-2',
        category: 'market',
        title: '帝王蟹實戰攻略：新東亞 85/87 號 vs 札嘎其 100 號 vs 機張',
        koreanName: '신동아시장 85호 보배상회 / 자갈치 100호 백호상회',
        store: '南浦新東亞市場 / 札嘎其 / 機張名品大蟹',
        price: '兩人 1.5–1.8kg 預留 ₩150,000–200,000',
        tip: '選活蟹清蒸剪腳＋2–3 顆熟鮑魚，不吃生魚片！請店家白紙寫明每公斤價、上桌費、料理費總價再決定。',
        naverUrl: 'https://map.naver.com/p/search/신동아수산물종합시장',
        xhsUrl: xhsSearch('釜山 新東亞市場 85號 帝王蟹 避坑'),
        lat: 35.0972,
        lng: 129.0315,
        checked: false
      },
      {
        id: 'gd-mkt-3',
        category: 'market',
        title: 'BIFF 堅果糖餅・富平市場鹽烤牛腸・大邱西門市場 2 區',
        koreanName: '씨앗호떡 / 부평 양곱창 / 대구 서문시장 2지구',
        store: '南浦 BIFF / 富平 / 大邱西門',
        price: '糖餅 ₩2,000 / 烤牛腸 ₩42,000',
        tip: '糖餅排太長就直進國際市場逛 모음집 雜貨；富平鹽烤牛腸小盤配兩碗飯約 ₩42,000。',
        naverUrl: 'https://map.naver.com/p/search/BIFF광장',
        xhsUrl: xhsSearch('釜山 BIFF 堅果糖餅 富平市場 鹽烤牛腸'),
        lat: 35.0987,
        lng: 129.0289,
        checked: false
      },
      {
        id: 'gd-cafe-1',
        category: 'cafe',
        title: 'COMPOSE COFFEE：經典濃郁拿鐵・雲朵拿鐵・紅豆年糕奶昔',
        koreanName: '컴포즈커피 클래식딥라떼 / 구름라떼 / 팥절미 밀크쉐이크',
        store: 'COMPOSE 西面樂天店等韓國門市',
        price: '₩2,900–4,500',
        tip: '經典濃郁拿鐵 ₩2,900（414ml）、青橘薑茶 ₩3,500、泡芙/咖啡雲朵拿鐵奶霜不膩、紅豆年糕奶昔料超多！',
        naverUrl: 'https://map.naver.com/p/search/컴포즈커피%20서면롯데점',
        xhsUrl: 'https://www.rednote.com/discovery/item/6b0d35af000000001f016082',
        lat: 35.1569,
        lng: 129.0554,
        checked: false
      },
      {
        id: 'gd-cafe-2',
        category: 'cafe',
        title: 'ISAAC Toast 西面樂天店：招牌火腿起司蛋＋特製火腿吐司',
        koreanName: '이삭토스트 서면롯데점 (햄치즈 / 햄스페셜)',
        store: 'ISAAC 西面樂天店（12/19 10:05）',
        price: '兩份共 ₩7,700（₩3,600＋₩4,100）',
        tip: '奶油鐵板現煎！一份點純粹火腿起司蛋、一份點特製火腿（多高麗菜絲與酸黃瓜），買完剛接 10:30 樂天百貨開門。',
        naverUrl: 'https://map.naver.com/p/entry/place/20532066',
        xhsUrl: xhsSearch('釜山 西面 ISAAC 吐司 樂天百貨'),
        lat: 35.1568,
        lng: 129.0558,
        checked: false
      }
    ],
    budgetCategories: [
      { id: 'cat-pkg', name: '兩人機票＋Browndot 住宿三晚', estimateTwd: 22000, note: '依兩人實際機加酒另行調整' },
      { id: 'cat-food', name: '餐飲、咖啡與三晚宵夜外帶', estimateTwd: 9100, note: '螞蟻家、鮑魚粥、豚笑、南川烤肉 2/3、東元、錢博士、三晚宵夜' },
      { id: 'cat-crab', name: '新東亞／機張帝王蟹＋熟鮑魚', estimateTwd: 4900, note: '兩人預留 ₩150,000–200,000（NT$4,080–5,440）' },
      { id: 'cat-ktx', name: '大邱 KTX 兩人來回', estimateTwd: 1700, note: '一般席兩人來回估 ₩62,400' },
      { id: 'cat-transit', name: '釜山大邱地鐵、輕軌、短程叫車', estimateTwd: 1850, note: '兩人分攤交通' },
      { id: 'cat-spa', name: '新世界 Spa Land 汗蒸（兩人）', estimateTwd: 1410, note: '₩26,000 × 2 = ₩52,000' },
      { id: 'cat-shop', name: 'Olive Young、快閃周邊、草莓與伴手禮', estimateTwd: 6000, note: '大邱 Town、方吉菇菇、樂天超市、超商' },
      { id: 'cat-misc', name: '台灣機場接駁、網路與保險', estimateTwd: 1800, note: '國光 1819 / eSIM / 旅平險' }
    ],
    expenses: [
      
    ],
    polaroids: [
      {
        id: 'pol-1',
        dayId: 'day-1',
        title: 'BX572 兩人齊飛釜山 ✈️',
        caption: '12/16 13:25 桃園起飛、17:00 抵達金海！一起入住西面 Browndot。',
        dateTag: '2026.12.16',
        sticker: '💖',
        tapeColor: 'sky',
        tilt: -2.0,
        naverUrl: 'https://map.naver.com/p/entry/place/1447724493',
        imageSrc: createArcadeArtSvg('airport', 'BX572 TO BUSAN', '12.16 2 PLAYERS'),
        fallbackTheme: 'airport'
      },
      {
        id: 'pol-2',
        dayId: 'day-1',
        title: '螞蟻家辣炒章魚蝦仁 🐙',
        caption: '落地第一餐衝西面本店 낙곱새，點低辣度拌海苔白飯！',
        dateTag: '2026.12.16',
        sticker: '🔥',
        tapeColor: 'cream',
        tilt: 1.8,
        naverUrl: 'https://map.naver.com/p/entry/place/12068144',
        imageSrc: createArcadeArtSvg('food', 'GAEMIJIP SEOMYEON', '₩28,000'),
        fallbackTheme: 'food'
      },
      {
        id: 'pol-3',
        dayId: 'day-1',
        title: 'PURADAK 黑蒜青辣椒炸雞 🍗',
        caption: '買好西面雪香草莓＋外帶半半炸雞回 42㎡ 豪華大房開吃！',
        dateTag: '2026.12.16',
        sticker: '🪙',
        tapeColor: 'pink',
        tilt: -1.4,
        naverUrl: 'https://map.naver.com/p/entry/place/959170025',
        imageSrc: createArcadeArtSvg('food', 'PURADAK + BERRY', '₩23,800'),
        fallbackTheme: 'food'
      },
      {
        id: 'pol-4',
        dayId: 'day-2',
        title: '新世界 Spa Land 兩人汗蒸 🧖',
        caption: '下雨天首選！10:00 泡湯暖身，11:00 準時 Catchtable 搶豚笑。',
        dateTag: '2026.12.17',
        sticker: '⭐',
        tapeColor: 'sky',
        tilt: 2.1,
        naverUrl: 'https://map.naver.com/p/entry/place/13359851',
        imageSrc: createArcadeArtSvg('spaland', 'SPA LAND CENTUM', '₩52,000 / 2P'),
        fallbackTheme: 'spaland'
      },
      {
        id: 'pol-5',
        dayId: 'day-2',
        title: '廣安里看海＆南川烤肉 🌊',
        caption: 'BCBL 看廣安大橋、16:30 南川 고덕사 韓牛五花三人聚餐！',
        dateTag: '2026.12.17',
        sticker: '💖',
        tapeColor: 'cream',
        tilt: -2.0,
        naverUrl: 'https://map.naver.com/p/entry/place/1229234311',
        imageSrc: createArcadeArtSvg('bridge', 'GWANGALLI SEA', 'BBQ NIGHT'),
        fallbackTheme: 'bridge'
      },
      {
        id: 'pol-6',
        dayId: 'day-3',
        title: 'KTX 衝大邱一日冒險 🚄',
        caption: '08:05 釜山出發、08:56 抵達東大邱，東元燉排骨開局！',
        dateTag: '2026.12.18',
        sticker: '⚡',
        tapeColor: 'sky',
        tilt: 1.5,
        naverUrl: 'https://map.naver.com/p/search/동대구역%20KTX',
        imageSrc: createArcadeArtSvg('ktx', 'KTX TO DAEGU', '08:05-08:56'),
        fallbackTheme: 'ktx'
      },
      {
        id: 'pol-7',
        dayId: 'day-3',
        title: '方吉菇菇 15 週年快閃 🍄',
        caption: 'The Hyundai 大邱 B2 PEER 旁必逛！買完順吃中華飯店炒烏龍。',
        dateTag: '2026.12.18',
        sticker: '⭐',
        tapeColor: 'pink',
        tilt: -1.7,
        naverUrl: 'https://map.naver.com/p/entry/place/20392932',
        imageSrc: createArcadeArtSvg('mushroom', 'NAMEKO 15TH', 'HYUNDAI B2'),
        fallbackTheme: 'mushroom'
      },
      {
        id: 'pol-8',
        dayId: 'day-3',
        title: '安吉郎・錢博士烤腸一條街 🔥',
        caption: '豬末腸＋豬小腸 4 號拼盤配上烤香腸與沾醬，大邱必吃魂！',
        dateTag: '2026.12.18',
        sticker: '🪙',
        tapeColor: 'cream',
        tilt: 2.3,
        naverUrl: 'https://map.naver.com/p/entry/place/16324589',
        imageSrc: './assets/gopchang.jpg',
        fallbackTheme: 'gopchang'
      },
      {
        id: 'pol-9',
        dayId: 'day-4',
        title: '新東亞 85 號清蒸帝王蟹 🦀',
        caption: '兩人不吃生魚片、全數蒸熟剪腳＋熟鮑魚，先談好含料理費總價！',
        dateTag: '2026.12.19',
        sticker: '💖',
        tapeColor: 'sky',
        tilt: -1.9,
        naverUrl: 'https://map.naver.com/p/search/신동아수산물종합시장',
        imageSrc: './assets/crab.jpg',
        fallbackTheme: 'crab'
      },
      {
        id: 'pol-10',
        dayId: 'day-4',
        title: '韓貞仙麻糬 & 雪香草莓 🍓',
        caption: '富平市場買 500g 甜草莓配優格麻糬，記得在韓國吃光不能帶回台！',
        dateTag: '2026.12.19',
        sticker: '🍓',
        tapeColor: 'pink',
        tilt: 1.6,
        naverUrl: 'https://map.naver.com/p/entry/place/13491723',
        imageSrc: './assets/mochi.jpg',
        fallbackTheme: 'market'
      },
      {
        id: 'pol-11',
        dayId: 'day-3',
        title: 'Olive Young 大邱 Town 戰利品 🛍️',
        caption: '鎖定 VT PDRN 刷頭頭皮精華與保濕霜，記得帶護照即時退稅！',
        dateTag: '2026.12.18',
        sticker: '✨',
        tapeColor: 'cream',
        tilt: -1.2,
        naverUrl: 'https://map.naver.com/p/entry/place/1972119455',
        imageSrc: './assets/olive.jpg',
        fallbackTheme: 'olive'
      }
    ],
    koreanCards: [
      {
        id: 'kr-1',
        tag: '12/16 螞蟻家',
        title: '螞蟻家辣炒章魚蝦仁點餐（微辣兩份）',
        korean: '낙곱새 2인분 순한맛으로 주세요. 공깃밥도 두 개 주세요.',
        meaning: '請給我兩人份的辣炒章魚牛腸蝦仁（微辣/不辣），再加兩碗白飯。'
      },
      {
        id: 'kr-2',
        tag: '12/16 宵夜',
        title: 'PURADAK 炸雞外帶（問備餐時間）',
        korean: '블랙마요 한 마리 포장해 주세요. 얼마나 걸려요?',
        meaning: '請幫我外帶一份黑蒜青辣椒半半（블랙마요），請問大概要等多久？'
      },
      {
        id: 'kr-3',
        tag: '12/17 宵夜',
        title: '東大門獵奇玫瑰奶油年糕外帶',
        korean: '엽기 로제떡볶이 착한맛 하나 포장해 주세요. 당면 추가할게요.',
        meaning: '請幫我外帶一份玫瑰奶油年糕（微微辣 착한맛），再加粉條。'
      },
      {
        id: 'kr-4',
        tag: '12/18 Olive Young',
        title: '查 VT 頭皮精華貨號與即時退稅',
        korean: '이 제품 재고 있나요? (A000001004351) 여권 있는데 즉시환급 되나요?',
        meaning: '請問這款商品有貨嗎？我有帶護照，結帳可以即時退稅嗎？'
      },
      {
        id: 'kr-5',
        tag: '12/18 大邱',
        title: '安吉郎錢博士烤腸點餐',
        korean: '4번 돼지막창이랑 소창 반반 세트 하나 주세요. 소스랑 마늘도 조금 더 주실 수 있나요?',
        meaning: '請給我一份 4 號豬末腸＋豬小腸拼盤，可以再多給一點沾醬跟蒜頭嗎？'
      },
      {
        id: 'kr-6',
        tag: '12/19 帝王蟹①',
        title: '兩人不吃生魚片、海鮮請全部做熟',
        korean: '두 명이에요. 저희는 회를 안 먹어요. 서비스로도 회는 주지 마세요. 해산물은 모두 완전히 익혀 주세요.',
        meaning: '我們兩位都不吃生魚片，招待的生魚片也請不要給。海鮮請全部幫我們做熟。'
      },
      {
        id: 'kr-7',
        tag: '12/19 帝王蟹②',
        title: '確認清蒸帝王蟹含料理費總價',
        korean: '킹크랩 1마리랑 전복 3개 찜으로 하면, 상차림비랑 찜비 다 포함해서 총 얼마예요? 먹기 좋게 손질해 주세요.',
        meaning: '請問一隻帝王蟹加三顆熟鮑魚做清蒸，包含上桌費跟蒸煮料理費總共多少錢？請幫我們剪好方便食用。'
      },
      {
        id: 'kr-9',
        tag: '12/19 帝王蟹詢價',
        title: '① 問今日活蟹 1 公斤報價（中/英/韓）',
        korean: '오늘 킹크랩 1kg에 얼마예요?',
        meaning: '中文：請問今天帝王蟹（活蟹）1 公斤多少錢？｜EN: How much is 1 kg of live king crab today?'
      },
      {
        id: 'kr-10',
        tag: '12/19 帝王蟹秤重',
        title: '② 秤重請扣掉籃子與水重（中/英/韓）',
        korean: '무게 잴 때 바구니랑 물 무게는 빼주세요!',
        meaning: '中文：請把塑膠籃和水的重量扣掉再秤喔！｜EN: Please deduct the weight of the basket and water when weighing.'
      },
      {
        id: 'kr-11',
        tag: '12/19 帝王蟹總價',
        title: '③ 含料理與上桌費總價請按計算機（中/英/韓）',
        korean: '찜비랑 상차림비 다 포함해서 최종 총액이 얼마예요? 계산기에 찍어주세요.',
        meaning: '中文：請問包含清蒸料理費和座位／上桌費，最後總共多少錢？請用計算機按出來。｜EN: Including steaming and table fee, what is the final total? Please show it on the calculator.'
      },
      {
        id: 'kr-8',
        tag: '12/19 退房',
        title: 'Browndot 寄放行李到傍晚',
        korean: '체크아웃하려고 하는데, 오늘 오후 5시 45분까지 캐리어를 맡길 수 있을까요?',
        meaning: '我要辦理退房，請問行李箱可以寄放到今天下午 5 點 45 分嗎？'
      }
    ]
  };

  global.createArcadeArtSvg = createArcadeArtSvg;
  global.TRAVEL_ARCADE_DEFAULT = DEFAULT_TRIP;
})(window);
