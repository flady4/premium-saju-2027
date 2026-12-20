"use strict";
/* ============================================================
   홍연(紅緣) 프리미엄 전생애 만세력 사주 (app.js)
   - 만세력 계산은 engine.js (검증 엔진 + 대운 계산) 사용
   - 개인정보 하드코딩 없음: 입력값은 브라우저 localStorage 에만 저장 (키 prefix 'prem.')
   - 12장 구성: 1장 무료 + 2~12장 유료 (열람코드 해금)
   ============================================================ */

/* ============================================================
   0. 결제 설정
   ------------------------------------------------------------
   · price / originalPrice / discount : 화면 표시 복채(원) — 12월 한정 특가 19,900원 (정가 39,900원, -20,000원)
   · links.bank        : 계좌이체 정보 {bank, account, holder}
   · links.instagramDm : 입금 확인 DM을 받는 인스타그램 주소
   · unlockCodes       : 입금 확인 후 DM으로 보내는 열람코드 (공백 제거·대소문자 무시)
   ============================================================ */
const PAYMENT_CONFIG = {
  price: 19900,
  originalPrice: 39900,
  discount: 20000,
  promoLabel: '12월 한정 특가',
  promoPeriod: '12월 31일까지만 19,900원 · 1월 1일부터 정가 39,900원',
  productName: '홍연(紅緣) 프리미엄 전생애 만세력 사주 [전체 12장]',
  links: {
    bank: { bank: 'KB국민은행', account: '097602-04-194109', holder: '김*현' },
    instagramDm: 'https://www.instagram.com/somethingnews1110/'
  },
  unlockCodes: ['PREMIUM2027']
};

/* ============================================================
   1. 공통 유틸
   ============================================================ */
const $ = id => document.getElementById(id);
function ss(k, v){ try{ localStorage.setItem(k, v); }catch(e){} }
function gs(k, d){ try{ const v = localStorage.getItem(k); return v === null ? d : v; }catch(e){ return d; } }
function esc(s){
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function won(n){ return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '원'; }
function hasJong(s){ const c = (s || ' ').charCodeAt((s || ' ').length - 1); if(c < 0xAC00 || c > 0xD7A3) return false; return (c - 0xAC00) % 28 !== 0; }
function JW(s){ return hasJong(s) ? '과' : '와'; }
function JRO(s){ const c = (s || ' ').charCodeAt((s || ' ').length - 1); const j = (c >= 0xAC00 && c <= 0xD7A3) ? (c - 0xAC00) % 28 : -1; return (j === -1 || j === 0 || j === 8) ? '로' : '으로'; }
function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }
function listJoin(arr){ return arr.join(' · '); }
function uniq(a){ const o = []; a.forEach(x => { if(o.indexOf(x) < 0) o.push(x); }); return o; }

/* ============================================================
   2. 평생 사주 콘텐츠 테이블
   ============================================================ */
const TG_GROUP = { 비견:'비겁', 겁재:'비겁', 식신:'식상', 상관:'식상', 정재:'재성', 편재:'재성', 정관:'관성', 편관:'관성', 정인:'인성', 편인:'인성' };
const SIPSIN_H = { 정관:'正官', 편관:'偏官', 정재:'正財', 편재:'偏財', 식신:'食神', 상관:'傷官', 비견:'比肩', 겁재:'劫財', 정인:'正印', 편인:'偏印' };
const ZHI_MAIN = [9, 5, 0, 1, 4, 2, 3, 5, 6, 7, 4, 8];   // 子丑寅卯辰巳午未申酉戌亥 지장간 본기
const EL_COL = ['#8fd3ae', '#ff6b81', '#e2b56c', '#d3d8d2', '#7fb0e0'];

/* --- 일간(日干) 10종 — 평생의 기질 --- */
const STEM_LIFE = [
 { img:'큰 나무', kw:'성장 · 리더십 · 책임',
   core:'곧게 하늘로 뻗는 큰 나무처럼, 스스로 기준을 세우고 앞에 서는 기질이야. “내가 해야 한다”는 책임감이 뼈에 배어 있어, 남이 지나갈 길을 먼저 닦아.',
   strength:'추진력과 신뢰. 한번 약속한 일은 끝까지 가고, 위기 앞에서 오히려 중심을 잡아.',
   weak:'고집과 융통성. 내 기준에 맞지 않으면 쉽게 지치고, 도움을 청하는 대신 혼자 짊어지려 해.',
   theme:'“세우고 이끄는 평생” — 조직이든 개인 사업이든, 내 이름이 걸린 자리에서 빛나.',
   money:'큰돈은 한 번에 긁어모으기보다 오래 쌓는 쪽. 땅·부동산·장기 자산처럼 시간을 두고 키우는 재물과 인연이 깊어.',
   career:'기획·경영·건축·교육·공직·플랫폼 리더. 남 밑에 있기보다 방향을 정하는 자리에서 능력이 살아나.',
   love:'한번 정하면 책임지는 사랑. 다만 상대를 “내가 이끌 사람”으로 대하지 말고 동반자로 대할 때 오래가.',
   health:'간·담·눈·근육. 분노와 과로가 쌓이면 편두통·눈 피로·어깨 결림으로 와.',
   quote:'너는 바람에 흔들리는 나무가 아니라, 바람의 방향을 알려주는 나무야.' },
 { img:'덩굴과 꽃', kw:'유연 · 섬세 · 적응',
   core:'바위 틈에서도 꽃 피우는 덩굴처럼, 환경에 맞춰 유연하게 뻗으며 사람들 사이를 부드럽게 잇는 사람이야.',
   strength:'눈치와 감각. 분위기를 읽고 관계를 이어 붙이는 힘이 탁월해 어디서든 필요한 사람이 돼.',
   weak:'거절과 우유부단. 남을 배려하다 내 몫을 잃기 쉽고, 결정을 미루다 기회를 놓쳐.',
   theme:'“이어주고 피워내는 평생” — 사람과 사람, 사람과 일을 연결하는 자리에서 복이 커.',
   money:'인맥·협업·중개에서 들어오는 재물. 혼자 크게 벌기보다 함께 나누며 오래 버는 쪽이 맞아.',
   career:'마케팅·상담·디자인·교육·의료·서비스·콘텐츠. 감각과 섬세한 조율이 곧 돈이 돼.',
   love:'상대에게 맞춰주다 지치는 사랑. 원하는 것을 먼저 말하는 연습이 평생의 숙제야.',
   health:'간·신경·수면·근육. 스트레스를 속으로 삭이면 불면·소화불량·눈밑 떨림으로 와.',
   quote:'휘어지는 건 약한 게 아니야. 부러지지 않고 꽃까지 피우는 거니까.' },
 { img:'태양', kw:'열정 · 표현 · 영향력',
   core:'만물을 비추는 태양처럼 밝고 열정적이며 숨김없이 표현해. 존재 자체로 분위기를 데우고 사람을 움직여.',
   strength:'크게 웃고 크게 말하는 에너지, 밀어붙이는 추진력, 사람에게 믿음을 주는 화사함.',
   weak:'기복과 조급함. 시작은 화끈하지만 식는 속도도 빠르고, 감정을 숨기지 못해 손해를 볼 때가 있어.',
   theme:'“비추고 태우는 평생” — 무대 위에서, 사람 앞에서 존재가 살아나는 사람.',
   money:'목돈이 크게 들어왔다 크게 나가는 쪽. 과시 소비와 충동 투자가 최대의 새는 구멍이야. 재산은 “묶어두는 장치”로 지켜.',
   career:'영업·방송·강연·마케팅·정치·프리랜서·요식업. 이름을 알리는 일이 곧 재물이 돼.',
   love:'뜨겁게 빠르게 타오르는 사랑. 상대의 식은 온도를 의심하지 말고, 불을 낮춰 오래 태우는 법을 배우면 오래가.',
   health:'심장·혈압·눈·피부. 흥분과 과로가 쌓이면 두근거림·불면·피부 열로 와.',
   quote:'태양도 지는 시간이 있어. 식는 게 아니라, 쉬는 거야.' },
 { img:'촛불', kw:'집중 · 직관 · 따뜻함',
   core:'어둠 속 촛불처럼 한 곳을 깊이 비추는 사람. 겉은 조용하지만 안으로는 누구보다 뜨거운 불을 지켜.',
   strength:'집중력과 직관. 한 우물을 오래 파서 전문성이 깊어지고, 상대의 마음을 읽는 눈이 밝아.',
   weak:'불안과 의심. 혼자 생각이 꼬리를 물고, 마음을 닫아버리면 상대는 이유를 몰라.',
   theme:'“깊이 비추는 평생” — 좁고 깊은 전문성, 한 사람을 향한 오랜 정성이 무기야.',
   money:'작게 꾸준히 불어나는 재물. 확실한 것에 투자하고, 불안해서 흔드는 실수를 줄이면 오래 유지돼.',
   career:'연구·의료·회계·법무·기술·디자인·상담. 전문 자격과 한 분야의 깊이가 곧 밥그릇이야.',
   love:'한 사람에게 오래 진심을 쓰는 사랑. 의심이 올라올 때 혼자 결론 내리지 말고 직접 물어.',
   health:'심장·신경·눈·수면·소화. 빈혈·불면·손발 냉증을 조심하고 밤을 너무 깊이 쓰지 마.',
   quote:'촛불은 바람이 두려워서 꺼지는 게 아니야. 손으로 가리고 태우면 돼.' },
 { img:'큰 산', kw:'안정 · 포용 · 신뢰',
   core:'우직한 큰 산처럼 묵직하고 흔들림이 적어. 말수는 적어도 한번 품은 사람과 일은 끝까지 책임져.',
   strength:'신용과 지속력, 위기에서 버티는 힘, 사람을 담아내는 큰 그릇.',
   weak:'변화에 느리고 속을 잘 안 보여 무관심처럼 비치기도 해. 고집이 한번 굳으면 꿈쩍하지 않아.',
   theme:'“지키고 품는 평생” — 큰 조직의 기둥, 땅과 사람을 다스리는 자리, 오래 쌓아 부동산·사업으로 결실을 맺어.',
   money:'부동산·터·저축·실물 자산과 인연이 깊어. 느리지만 한번 모으면 남들이 잘 못 흔들어.',
   career:'부동산·건설·농업·유통·행정·중간관리·제조업. 큰 판을 안정적으로 굴리는 자리가 맞아.',
   love:'표현보다 행동으로 지키는 사랑. 마음을 말로 꺼내는 연습이 관계의 열쇠야.',
   health:'위·비장·소화기·근육·비만. 앉아 있는 시간이 길고 움직임이 적어 대사 질환을 조심해.',
   quote:'산처럼 버티는 것도 사랑이야. 하지만 가끔은 흘러내려와 곁을 기대도 돼.' },
 { img:'기름진 밭', kw:'배려 · 실무 · 현실',
   core:'곡식을 기르는 밭처럼 부드럽고 현실적이며, 사람을 돌보고 실무를 챙기는 데 뛰어난 사람이야.',
   strength:'꼼꼼한 집행력, 사람을 챙기는 배려, 재산을 실속 있게 늘리는 감각.',
   weak:'걱정이 많고 남의 짐을 자기 등에 지기 쉬워. 속으로 삭히다가 몸이 먼저 신호를 보내.',
   theme:'“가꾸고 챙기는 평생” — 큰 욕심보다 차곡차곡 쌓아 안정된 중산층의 그릇, 전문 자격·중개·서비스에서 빛나.',
   money:'생활 밀착형 재물 — 장사·중개·임대·소규모 사업. 새는 돈은 가족·지인 부탁과 보증이야.',
   career:'부동산·회계·유통·요식업·복지·교육·영양·농림. 현실을 아는 실무 전문직이 맞아.',
   love:'상대를 자녀처럼 챙기다 정작 내 마음은 말하지 못해. 나도 챙김받아야 한다는 걸 잊지 마.',
   health:'소화기·비위·당뇨·혈압·관절·피부. 스트레스성 위장병과 체중 변화를 조심해.',
   quote:'좋은 밭은 모든 씨앗을 품지만, 스스로를 쉬게 할 줄도 알아야 해.' },
 { img:'단단한 쇠', kw:'결단 · 원칙 · 의리',
   core:'단련된 쇠처럼 단호하고 결단이 빨라. 옳고 그름이 분명하고, 한번 한 말은 뒤집지 않아.',
   strength:'추진력·결단력·의리. 어려운 판을 정리하고 기준을 세우는 데 탁월해.',
   weak:'강한 말투와 절단. 참지 못하고 베어버려 사람을 잃기 쉽고, 내 속의 상처는 티 내지 않아.',
   theme:'“베고 세우는 평생” — 규율·기술·권한이 있는 자리, 위기를 기회로 바꾸는 사람.',
   money:'힘으로 버는 재물 — 전문직·기술·사업. 편재가 강하면 크게 벌고 크게 나가니 동업·보증·도박성 투자는 금물이야.',
   career:'기술·엔지니어링·금융·법·군경·수술·제조·영업·스타트업. 책임이 무거운 자리가 오히려 맞아.',
   love:'표현이 직설적이라 다툼이 잦을 수 있어. “이기는 대화”보다 “풀리는 대화”가 필요해.',
   health:'폐·대장·피부·호흡기·뼈. 담배·먼지·건조한 환경을 조심하고, 화를 삭이지 마.',
   quote:'칼은 잘 베는 게 아니라, 베고도 다칠 줄 아는 게 실력이야.' },
 { img:'보석', kw:'정밀 · 품격 · 자존',
   core:'세공된 보석처럼 정밀하고 세련되며, 작은 결점도 용납하지 않는 높은 미적 기준을 지녔어.',
   strength:'디테일·완성도·심미안. 사람과 일을 정확히 가려내고, 높은 품질로 평가받아.',
   weak:'예민함과 자존심. 작은 지적에도 상처받고, 마음에 안 들면 말보다 거리를 둬.',
   theme:'“정교하게 빛나는 평생” — 전문 기술·브랜드·디자인·관리에서 높은 가치를 만들어.',
   money:'적으나 확실한 재물, 높은 단가의 전문성. 남의 말에 흔들려 투자하면 잘 안 맞아.',
   career:'디자인·뷰티·의료·회계·법무·금융·보석·패션·품질관리·교육. 정밀함이 곧 경쟁력이야.',
   love:'상대를 깐깐하게 가려내지만 한번 마음을 열면 섬세하게 챙겨. 완벽한 사람이 없음을 받아들이는 게 숙제야.',
   health:'폐·호흡기·피부·코·장. 건조함과 예민함이 피부와 호흡기 증상으로 와.',
   quote:'보석은 돌을 깎아 빛나. 너의 예민함은 흠이 아니라 세공 도구야.' },
 { img:'큰 바다', kw:'지혜 · 포용 · 큰 그림',
   core:'가두지 못하는 큰 물처럼 생각이 넓고 흐름을 읽어. 크게 받아들이고 크게 밀어붙이는 힘이 있어.',
   strength:'지혜·응용력·포용력·네트워크. 판을 크게 보고 여러 사람을 유영하게 만들어.',
   weak:'변덕과 산만함. 물이 넘치면 통제가 안 되고, 마음이 떠나면 쉽게 정리해버려.',
   theme:'“흐르고 담는 평생” — 사람과 정보가 모이는 자리, 유통·중개·지식·해외·큰 프로젝트에서 성공해.',
   money:'흐름을 타는 재물 — 여러 수입원·중개·유통·글로벌. 새는 구멍은 계획 없는 베풂과 충동 투자야.',
   career:'유통·무역·물류·기획·강연·미디어·법·금융·여행·국제 업무. 사람과 판을 모으는 일이 맞아.',
   love:'파도처럼 밀려왔다 밀려가는 사랑. 상대가 물결에 지치지 않게 속도를 일정하게 유지하는 게 핵심이야.',
   health:'신장·방광·허리·귀·생식기. 냉증·부종·허리 통증, 밤을 새는 습관을 조심해.',
   quote:'큰 물은 거두지 못해. 대신 바다로 가는 길은 알고 있지.' },
 { img:'이슬비', kw:'감수성 · 지혜 · 섬세',
   core:'조용히 내려와 만물을 적시는 이슬비처럼 감수성이 깊고, 말없이 주변을 읽고 챙기는 사람이야.',
   strength:'직관·상상력·배움의 힘. 남이 놓친 것을 알아보고, 꾸준히 배워 전문성으로 바꿔.',
   weak:'과민함과 걱정. 생각이 많아 잠을 놓치고, 속마음을 숨기면 오해를 사.',
   theme:'“배우고 적시는 평생” — 연구·교육·상담·의료·기획·창작, 실력과 진심이 오래 쌓여 빛나.',
   money:'아끼고 계획하는 재물. 정보·기술·지식에서 나오는 수입. 새는 구멍은 지인 대여와 불확실한 투자야.',
   career:'연구·교육·상담·의료·약·심리·IT·기획·번역·콘텐츠·행정. 머리와 섬세함으로 버는 일이 맞아.',
   love:'상대의 한마디에 오래 생각하는 사랑. 추측하는 대신 직접 확인하는 용기를 내.',
   health:'신장·방광·허리·생식기·귀·정신. 수면 부족과 불안, 냉증을 조심해.',
   quote:'이슬비는 소리를 내지 않아도, 하루 지나면 땅이 초록빛으로 변해 있어.' }
];

/* --- 지지(地支) 12종 — 타고난 환경 · 사회성 · 배우자궁 --- */
const BRANCH_LIFE = [
 { sub:'깊은 샘', kw:'지혜 · 감정의 깊이',
   env:'집안 분위기가 유동적이고 정보·학업을 중시하는 환경에서 자랐을 가능성이 커. 어릴 때부터 눈치가 빠르고 머리가 잘 돌아갔어.',
   social:'사람들에게 인기가 많지만 속내는 잘 보여주지 않아. 친구는 많아도 진짜 속을 터놓는 사람은 몇 안 돼.',
   spouse:'배우자는 감정이 깊고 지적인 사람. 대화가 통하는지를 가장 중요하게 봐.',
   tip:'감정을 마음속에 고이지 말고 말로 꺼내는 연습을 해.' },
 { sub:'논밭', kw:'인내 · 실속',
   env:'근검절약하는 집안에서 자랐을 가능성이 커. 어릴 때부터 철이 들고 책임을 짊어지는 편이었어.',
   social:'말수는 적지만 한번 정 들면 끝까지 가는 의리파. 주변에서 든든한 사람으로 불려.',
   spouse:'배우자는 성실하고 현실적이며 집안을 챙기는 사람. 화려함보다 안정감이 매력이야.',
   tip:'느린 것을 답답해하지 말고 꾸준함을 무기로 삼아.' },
 { sub:'새벽 산', kw:'활동 · 출발',
   env:'바쁘고 활동적인 환경에서 자랐고, 어릴 때 이사나 이동이 잦았을 수 있어.',
   social:'먼저 다가가는 개척자형. 사람을 끌어들이는 추진력이 있지만 마무리가 약해질 때가 있어.',
   spouse:'배우자는 활력이 넘치고 앞장서는 사람. 함께 움직일 때 관계가 살아나.',
   tip:'서두르다 시작한 일을 흐지부지하지 않게 마무리를 챙겨.' },
 { sub:'봄꽃', kw:'매력 · 친화',
   env:'분위기가 화사하고 사람이 드나드는 집안에서 자랐을 가능성이 커. 미적 감각이 일찍 깨어났어.',
   social:'어디서든 눈에 띄고 사람들이 따르는 인기형. 다만 사람들의 기대에 지칠 때가 있어.',
   spouse:'배우자는 부드럽고 미적 감각이 있는 사람. 함께 있으면 마음이 화사해져.',
   tip:'인기에 취해 진짜 인연을 놓치지 마.' },
 { sub:'용의 못', kw:'큰 그릇 · 변화',
   env:'집안의 기대가 큰 환경에서 자랐고, 변화와 기회가 많은 유년기였어.',
   social:'속에 큰 꿈을 품은 사람. 겉은 유순해 보여도 한번 마음먹으면 크게 움직여.',
   spouse:'배우자는 포부가 크고 추진력 있는 사람. 둘 사이에 큰 그림을 공유할 수 있어.',
   tip:'이상과 현실 사이에 다리를 놓는 법을 배워.' },
 { sub:'한낮 불', kw:'열정 · 표현',
   env:'표현이 많은 집안에서 자랐고 분위기의 기복이 있었을 수 있어. 어릴 때부터 감정이 솔직했어.',
   social:'모임의 분위기를 끌어올리는 사람. 열정이 통하지만 말이 세지지 않게 조심해야 해.',
   spouse:'배우자는 열정적이고 말이 잘 통하는 사람. 감정 표현이 많은 쪽이 오래 맞아.',
   tip:'화를 내면 이기지만, 한 박자 참으면 이득이 더 커.' },
 { sub:'한낮 태양', kw:'존재감 · 화려',
   env:'눈에 띄는 환경에서 자랐고 기대와 관심을 많이 받았어. 그만큼 책임감도 일찍 생겼지.',
   social:'존재감이 커서 어디에 있어도 주인공이 돼. 다만 남의 시선을 너무 의식하지 않게 해.',
   spouse:'배우자는 화려하고 사교적인 사람. 함께 있을 때 빛이 나는 관계야.',
   tip:'감정의 기복을 다스리는 게 평생 숙제야.' },
 { sub:'여름 밭', kw:'배려 · 온기',
   env:'따뜻하지만 속앓이가 많았던 환경. 집안을 위해 참는 일이 어릴 때부터 있었어.',
   social:'다른 사람의 감정을 잘 헤아리는 다정한 사람. 다만 내 속을 너무 참다가 지쳐.',
   spouse:'배우자는 다정하고 예술적인 결이 있는 사람. 나를 먼저 챙겨주는 사람이 맞아.',
   tip:'남을 챙기다 내 몫을 잃지 마.' },
 { sub:'가을 쇠', kw:'기민 · 재능',
   env:'정보·기술·이동이 많은 환경에서 자랐어. 어릴 때부터 재주가 많고 배우는 속도가 빨랐지.',
   social:'재주와 입담으로 사람을 끌어당겨. 하지만 진득함이 약해 보일 수 있어.',
   spouse:'배우자는 재주 많고 활동적인 사람. 서로의 영역을 존중할 때 잘 맞아.',
   tip:'재주를 한 우물로 모아야 큰 성과가 돼.' },
 { sub:'가을 보석', kw:'심미 · 완벽',
   env:'정리와 규율, 아름다움을 중시하는 환경에서 자랐을 가능성이 커.',
   social:'깔끔하고 예의 바른 인상. 가까워지기 전에 사람을 꼼꼼히 살피는 편이야.',
   spouse:'배우자는 깔끔하고 미적 기준이 높은 사람. 서로를 세련되게 만들어 줘.',
   tip:'완벽주의가 관계의 문을 닫지 않게 여유를 둬.' },
 { sub:'가을 산', kw:'의리 · 수호',
   env:'가족과 전통을 중시하는 든든한 환경에서 자랐어. 어릴 때부터 지키는 사람이었지.',
   social:'의리로 사람을 품지만, 말로 표현하지 않아 오해를 사기도 해.',
   spouse:'배우자는 듬직하고 의리가 강한 사람. 평생 곁을 지켜주는 사람이야.',
   tip:'묵묵함에 표현을 조금 더하면 관계가 훨씬 따뜻해져.' },
 { sub:'큰 물', kw:'포용 · 상상',
   env:'자유롭고 포용적인 환경, 꿈이 큰 집안에서 자랐어. 생각이 많고 상상력이 풍부했지.',
   social:'너그럽게 받아들이는 사람. 다만 마음이 떠나면 누구보다 빠르게 정리해버려.',
   spouse:'배우자는 너그럽고 생각이 깊은 사람. 대화의 깊이가 곧 사랑의 깊이야.',
   tip:'생각만 하다 밤을 새우지 말고 몸을 움직여.' }
];

/* --- 오행 5종 — 체질 · 산업 · 관리 --- */
const EL_LIFE = [
 { kw:'성장 · 기획 · 시작', trait:'나무처럼 뻗고 기획하는 기운',
   organ:'간·담·눈·근육·신경', weakSign:'눈 피로, 근육 뭉침, 잠들기 어려움, 분노가 치밈',
   care:'아침 산책과 스트레칭, 푸른 잎채소, 화는 10분 늦게 표현하기',
   industry:'교육·기획·출판·건축·원예·패션·법무', food:'신맛 · 푸른 잎채소(시금치·브로콜리)', place:'동쪽 · 창가 자리 · 공원 가까이' },
 { kw:'표현 · 열정 · 확산', trait:'불처럼 번지고 표현하는 기운',
   organ:'심장·혈압·눈·피부·소장', weakSign:'두근거림, 불면, 얼굴이 붉어짐, 가슴 답답함',
   care:'과음·카페인·야식 줄이기, 낮에 햇빛 쬐기와 가벼운 유산소',
   industry:'방송·마케팅·영업·미용·요식·에너지·예술', food:'쓴맛 · 토마토·자몽·녹차(과하지 않게)', place:'남쪽 · 햇빛 드는 밝은 자리' },
 { kw:'안정 · 중립 · 저축', trait:'흙처럼 담고 안정시키는 기운',
   organ:'위·비장·소화기·근육', weakSign:'소화불량, 더부룩함, 체중 변화, 만성 피로',
   care:'정시 식사, 천천히 씹어 먹기, 걷기, 생각 과잉 줄이기',
   industry:'부동산·회계·유통·농업·복지·교육·중개', food:'단맛 · 호박·고구마·기장(과하지 않게)', place:'중앙 · 안정된 자리 · 집의 중심 공간' },
 { kw:'결단 · 규칙 · 수확', trait:'쇠처럼 정리하고 결단하는 기운',
   organ:'폐·대장·피부·호흡기·뼈', weakSign:'기침, 건조한 피부, 비염, 변비, 뻣뻣한 관절',
   care:'금연·환기·수분 섭취·호흡 명상·정리정돈',
   industry:'금융·기술·제조·법무·의료·군경·보석·회계', food:'매운맛 · 배·무·도라지·표고(과하지 않게)', place:'서쪽 · 깨끗하고 정돈된 공간' },
 { kw:'지혜 · 유연 · 저장', trait:'물처럼 흐르고 지혜를 담는 기운',
   organ:'신장·방광·허리·귀·생식기', weakSign:'허리 통증, 부종, 냉증, 이명, 잦은 피로',
   care:'따뜻한 물과 반신욕, 허리·복부 보온, 밤새기 금지',
   industry:'유통·무역·물류·금융·미디어·강연·해외·상담', food:'짠맛 · 검은콩·미역·검은깨(과하지 않게)', place:'북쪽 · 조용하고 안정된 공간' }
];

/* --- 십성 5그룹 평생 풀이 --- */
const TG_GROUP_LIFE = {
 비겁:{ kw:'나 · 경쟁 · 동료',
   money:'돈이 들어와도 비겁이 먼저 나눠 쓰는 구조야. 동업·보증·형제자매와의 돈거래, 충동 소비가 돈 새는 구멍이 되기 쉬워. 혼자 결정하고 혼자 버는 방식이 안전해.',
   work:'남 밑에서 오래 있기보다 내 이름을 걸고 독립하거나 전문 영역을 만드는 쪽이 맞아. 경쟁에서 이기면 성과가 크지만, 성과를 함께 나누는 법도 배워야 해.',
   rel:'친구 같은 동료가 많지만 진짜 속마음까지 보여주기까지는 오래 걸려. 가까운 사람일수록 경계를 분명히 해야 서운함이 적어.' },
 식상:{ kw:'재능 · 표현 · 기술',
   money:'아이디어와 기술이 곧 돈이야. “식상생재” 구조면 전문성·콘텐츠·강의·기술로 계속 돈이 들어와. 다만 버는 만큼 씀씀이도 커지니 수입의 20%는 자동 저축으로 묶어둬.',
   work:'틀에 박힌 일은 답답해. 전문직·창작·강의·기획·영업·프리랜서처럼 내 재능이 눈에 보이는 자리에 강해.',
   rel:'말이 앞서 다툼이 잦을 수 있지만 사람을 끄는 힘이 있어. 표현력이 곧 무기야.' },
 재성:{ kw:'현실 · 관리 · 결과',
   money:'돈을 실제로 만지는 손이야. 정재는 꾸준한 월급·저축, 편재는 큰 거래·사업·투자와 인연이 깊어. 자산 관리 능력이 뛰어나 결과를 숫자로 남겨.',
   work:'관리·영업·금융·사업·구매·총무처럼 숫자와 결과로 평가받는 일이 맞아.',
   rel:'주는 만큼 정확히 돌려받고 싶어 하는 계산적 다정함이 있어. 돈 이야기를 너무 직설적으로 하면 관계가 상할 수 있어.' },
 관성:{ kw:'책임 · 조직 · 직함',
   money:'안정된 월급과 직급이 곧 재물이야. 사회적 이름이 돈을 불러. 큰 위험을 감수하는 투자보다 꾸준한 수입과 자격이 맞아.',
   work:'공직·대기업·법무·관리직·금융처럼 규칙과 책임이 있는 조직에서 승진 타이밍을 잘 타면 높이 올라가.',
   rel:'겉은 단정하지만 속은 의외로 외로움을 많이 타. 책임을 혼자 지지 말고 나눠.',
   } ,
 인성:{ kw:'배움 · 보호 · 사고',
   money:'돈보다 지식·자격·부동산처럼 오래 남는 것으로 복이 와. 준비가 길고 수확은 늦지만 한 번 얻으면 오래 가.',
   work:'연구·교육·의료·행정·자문·기획처럼 배움이 곧 시장 가치가 되는 일이 맞아.',
   rel:'마음은 깊지만 표현을 아끼고 보호받고 싶어 해. 도움을 당연시하는 사람을 조심해.' }
};

/* --- 십신 10종 — 대운 한 줄 풀이 --- */
const TG_DW = {
 비견:'내 이름을 걸고 독립하는 기운 — 동료와 경쟁이 늘고 자아가 커지는 시기야.',
 겁재:'경쟁과 지출이 늘는 기운 — 동업·보증·충동을 조심하고 실력으로 이겨야 해.',
 식신:'재능을 꺼내 먹이는 기운 — 새 기술을 배우고 콘텐츠·표현으로 풀어내기 좋은 시기야.',
 상관:'기존 틀을 깨는 기운 — 이직·창업·변화에 강하지만 말과 자존심을 관리해야 해.',
 편재:'큰 돈이 흐르는 기운 — 사업·투자·이동·확장에 유리하고, 욕심이 과하면 나가는 쪽도 커져.',
 정재:'차곡차곡 재산이 쌓이는 기운 — 결혼·집·저축·안정된 수입에 좋은 시기야.',
 편관:'시험이 오는 기운 — 책임과 압박이 크지만 이겨내면 실력과 지위가 올라가.',
 정관:'직함과 명예가 오르는 기운 — 승진·공인·결혼·법적 안정으로 이어지기 좋아.',
 편인:'생각이 깊어지는 기운 — 전문 연구·자격·전환에 좋지만 고립과 우울을 조심해.',
 정인:'보호와 인정을 받는 기운 — 학업·시험·계약·문서·귀인에 유리하고 몸을 돌보기 좋아.'
};

/* --- 십이운성 12종 — 대운 한 줄 풀이 --- */
const SIBI_LIFE = [
 '새로 태어나 자라는 운 — 시작과 배움, 건강과 새 인연이 함께 와.',
 '감정과 매력이 흔들리는 운 — 연애·인기·이동은 좋지만 이성과 소비를 조심해.',
 '옷을 갖춰 입는 운 — 책임과 사회적 위치가 올라가고 결혼·승진에 좋아.',
 '관직에 오르는 운 — 직함·조직·자격운이 가장 좋은 자리 중 하나야.',
 '정점에 오르는 운 — 강한 성취와 명예가 따르지만 독선과 부담을 조심해.',
 '익어서 거두는 운 — 경험과 노련함이 값이 되고, 급한 확장보다 관리가 중요해.',
 '체력과 흐름이 약해지는 운 — 무리하지 말고 건강·관계·재정을 점검해야 해.',
 '정리와 전환의 운 — 놓아줄 것을 놓고 새 판을 준비하는 시기야.',
 '갈무리와 저장의 운 — 재산·가족·내면으로 눈을 돌리면 오히려 안정돼.',
 '끊고 다시 서는 운 — 이사·이직·전환의 분기점, 미련을 버리면 길이 열려.',
 '씨앗이 배어드는 운 — 겉으로 안 보여도 다음 대운의 씨앗을 심는 때야.',
 '자라는 운 — 배움과 준비, 인간관계가 넓어지며 다음 전성기를 준비해.'
];

/* --- 천을귀인 (일간 → 지지 인덱스) --- */
const CHEONEUL = [[1,7],[0,8],[11,9],[11,9],[1,7],[0,8],[1,7],[6,2],[5,3],[5,3]];

/* --- 대운 등급 --- */
function dwGrade(sc){
  if(sc >= 85) return { label:'대길(大吉)', cls:'great', tone:'전성기', short:'대길' };
  if(sc >= 75) return { label:'길(吉)', cls:'great', tone:'상승기', short:'길' };
  if(sc >= 62) return { label:'중길(中吉)', cls:'', tone:'안정 상승기', short:'중길' };
  if(sc >= 50) return { label:'평(平)', cls:'', tone:'평탄기', short:'평' };
  if(sc >= 38) return { label:'주의(注意)', cls:'warn', tone:'정비기', short:'주의' };
  return { label:'험(險)', cls:'warn', tone:'수비기', short:'험' };
}

/* --- 2027 월별 운세 문장 테이블 --- */
const TG_MONTH_WEALTH = {
 비견:'동료·가족과의 돈거래, 충동 소비를 경계. 수입은 고르지만 나가는 문이 넓어요.',
 겁재:'경쟁·지출이 커지는 달. 보증·대여·투자 확대는 한 박자 늦추세요.',
 식신:'전문성·콘텐츠·기술에서 부수입이 움직여요. 작은 재능을 판매해 볼 만한 달.',
 상관:'아이디어로 돈이 오가지만 씀씀이도 날카로워요. 계획 외 결제를 줄이세요.',
 편재:'큰 거래·사업·투자 기회가 보이는 달. 욕심 20%만 줄이면 수익이 남아요.',
 정재:'월급·계약·저축·집안 재물이 단단해지는 달. 안정적인 수입에 좋은 때.',
 편관:'지출 압박과 책임 비용이 생겨요. 세금·고지서·벌금을 미루지 마세요.',
 정관:'직함·계약·승진으로 소득이 오르기 좋은 달. 문서와 서류를 꼼꼼히.',
 편인:'뜻밖의 지출·보험·의료비가 생기기 쉬워요. 고정비를 점검하세요.',
 정인:'계약·문서·복지·집안 도움에서 재물이 들어요. 학업·자격 투자에 좋아요.'
};
const TG_MONTH_WORK = {
 비견:'동료와 협업·경쟁이 동시에 오는 달. 내 역할을 분명히 하세요.',
 겁재:'경쟁이 거세고 인간관계 마찰이 생겨요. 감정 싸움은 이득이 없어요.',
 식신:'기획·발표·새 프로젝트가 열려요. 배운 것을 바로 써먹기 좋은 달.',
 상관:'이직·변화·개편 움직임이 있어요. 말보다 결과로 증명해야 하는 달.',
 편재:'영업·확장·외근·거래처 변화가 바빠요. 큰일을 벌이기 좋은 때.',
 정재:'업무가 안정되고 성과가 수치로 인정받아요. 승진·정착의 달.',
 편관:'압박·평가·감사·책임이 커지는 달. 원칙을 지키면 오히려 인정받아요.',
 정관:'승진·발령·시험·자격·계약에 좋은 달. 윗사람의 신임을 얻으세요.',
 편인:'고민·재정비·전환의 달. 문서·보고서 실수를 조심하세요.',
 정인:'배움·자격·문서·귀인운이 좋은 달. 시험·계약·상담에 유리해요.'
};
const TG_MONTH_LOVE = {
 비견:'친구·동료로 시작되는 인연, 또는 서로 고집이 부딪히는 달.',
 겁재:'질투·경쟁 관계가 생기기 쉬워요. 내 사람을 의심하기 전에 대화하세요.',
 식신:'표현이 자연스러워 매력이 올라가는 달. 데이트·고백에 좋아요.',
 상관:'매력은 넘치지만 말이 세지지 않게. 상대의 자존심을 건드리지 마세요.',
 편재:'설렘과 유혹이 많은 달. 가벼운 인연보다 진심을 가려보세요.',
 정재:'안정된 만남·결혼 이야기·약속에 좋은 달. 진지한 인연이 움직여요.',
 편관:'강한 끌림과 긴장이 함께. 밀어붙이기보다 여유를 두세요.',
 정관:'예의와 신뢰가 통하는 달. 소개·맞선·공식적인 자리에서 인연이 와요.',
 편인:'혼자만의 생각이 길어져요. 추측 대신 직접 물어보세요.',
 정인:'따뜻한 보호와 이해가 오가는 달. 오래된 인연이 깊어져요.'
};
const EL_MONTH_HEALTH = [
 '눈·근육·신경이 피로하기 쉬워요. 스트레칭과 눈 휴식을 챙기세요.',
 '혈압·심장·수면을 조심. 카페인과 야식을 줄이세요.',
 '소화기와 식습관을 챙기세요. 정시 식사와 가벼운 걷기가 좋아요.',
 '호흡기·피부 건조를 조심. 환기하고 물을 자주 드세요.',
 '허리·냉증·수면 부족. 복부를 따뜻하게 하고 밤을 새지 마세요.'
];
const REL_MONTH = {
 육합:'사람 사이에 합이 들어와 관계·계약·인연이 부드럽게 맺어지는 달.',
 삼합:'여러 사람이 한 방향으로 모여 일과 인연이 커지는 달.',
 동일:'내 기운이 겹쳐 자신감이 커지지만 고집과 경쟁도 함께 커져요.',
 충:'이동·변화·마찰이 큰 달. 큰 결정과 계약은 서두르지 마세요.',
 형:'가까운 사이의 긴장이 오르는 달. 말의 온도를 낮추면 풀려요.',
 파:'작은 약속이 어긋나기 쉬워요. 일정과 서류를 두 번 확인하세요.',
 해:'오해와 소문을 조심. 말이 잘못 전달되기 쉬운 달이에요.',
 무난:'잔잔하게 흐르는 달. 큰 사건보다 내 루틴을 지키기 좋아요.'
};

/* --- 잠긴 장 블러 문구 --- */
const LOCKED_BLUR = {
 2:'10대 …세부터 대운이 시작돼 순행으로 흐르는 가운데, …대가 가장 밝고 …대는 정비가 필요한 시기야. …대 대운은 …(…) 십성으로 …',
 3:'어릴 때의 환경은 …했고, 학업은 … 성향이 강했어. 10대 대운 …과 20대 대운 …에서 첫 사회생활의 문이 …',
 4:'30대 …대운과 40대 …대운 사이에 인생 최대의 도약이 와. …대 …년을 전후로 붙잡아야 할 기회는 …',
 5:'50대 이후는 …대운이 이어지며, 노후 자산은 … 방식으로 지키고 …에서 삶의 지혜를 얻어.',
 6:'타고난 재물 그릇은 …형. 돈이 모이는 구조는 …이고, 새는 구멍은 … — 직장과 사업 중 …이 더 맞아.',
 7:'타고난 천직은 … 계열. 승진은 …대, 이직·창업은 …대가 타이밍이야.',
 8:'나를 돕는 귀인은 …한 사람이고, 천을귀인은 …. 조심할 구설은 …',
 9:'배우자궁에는 …한 사람이 앉아 있어. 결혼 적기는 …대, 관계가 흔들리는 때는 …대야.',
 10:'2027년은 …한 해. 재물은 …월, 직장은 …월, 연애는 …월, 건강은 …월을 조심해.',
 11:'타고난 취약 장기는 …. 오행 …이 부족해 …을 조심하고, …대 대운에 체력을 특히 관리해야 해.',
 12:'행운의 색은 …, 방위는 …, 숫자는 … — 평생의 개운 행동은 …. 피해야 할 기운은 …'
};

/* ============================================================
   3. 상태 · 저장소 (localStorage prefix 'prem.')
   ============================================================ */
const LS = {
  name:'prem.name', date:'prem.date', time:'prem.time', noTime:'prem.noTime',
  gender:'prem.gender', cal:'prem.cal', leap:'prem.leap', unlock:'prem.unlock'
};
const form = { name:'', date:'', time:'12:00', noTime:false, gender:'F', cal:'solar', leap:false };
const state = { saju:null, p:null, cal:null, unlock:null, selMonth:0 };

function isUnlocked(){ return !!(state.unlock && state.unlock.mode === 'paid'); }
function normalizeUnlockCode(s){ return String(s == null ? '' : s).replace(/\s+/g, '').toUpperCase(); }
function checkUnlockCode(input){
  const v = normalizeUnlockCode(input);
  if(!v) return false;
  const codes = (PAYMENT_CONFIG.unlockCodes || []).map(normalizeUnlockCode);
  return codes.indexOf(v) >= 0;
}
function displayName(){ return form.name ? esc(form.name) : '당신'; }
function plainName(){ return form.name || '당신'; }

/* ============================================================
   4. 만세력 래퍼 · 평생 사주 분석 (오행·신강신약·용신·대운·2027)
   ============================================================ */
function buildSajuFrom(o){
  const p = String(o.date || '').split('-').map(Number);
  if(p.length !== 3 || !p[0]) return null;
  let y = p[0], m = p[1], d = p[2];
  const inDate = { y:p[0], m:p[1], d:p[2] };
  if(o.cal === 'lunar'){
    const s = lunarToSolar(y, m, d, !!o.leap);
    if(!s) return null;
    y = s.getFullYear(); m = s.getMonth() + 1; d = s.getDate();
  }
  if(y < 1901 || y > 2049) return null;
  const hasTime = !o.noTime;
  const mins = hasTime ? (parseInt(String(o.time || '12:00').slice(0, 2) || '12', 10) * 60 + parseInt(String(o.time || '12:00').slice(3, 5) || '0', 10)) : 720;
  if(isNaN(mins)) return null;
  const s = calcSaju(y, m, d, mins, hasTime);
  s.gender = o.gender || 'F';
  s.solar = { y, m, d };
  s.inDate = inDate;
  s.mins = mins;
  s.cal = o.cal || 'solar';
  s.leap = !!o.leap;
  return s;
}

const ROLE_KO = { yong:'용신(用神)', hui:'희신(喜神)', han:'한신(閑神)', gu:'구신(仇神)', gi:'기신(忌神)' };
const ROLE_S = { yong:1, hui:0.7, han:0, gu:-0.5, gi:-1 };

function pickByWeight(cands, w, pref){
  let bestV = -1;
  cands.forEach(c => { if(w[c] > bestV) bestV = w[c]; });
  const tied = cands.filter(c => w[c] === bestV);
  for(let i = 0; i < pref.length; i++){ if(tied.indexOf(pref[i]) >= 0) return pref[i]; }
  return tied[0];
}

function computeYong(s, w){
  const dayEl = GAN_EL[s.dStem];
  const inEl = (dayEl + 4) % 5;      // 인성 (나를 생하는 오행)
  const sik = (dayEl + 1) % 5;       // 식상 (내가 생하는 오행)
  const jae = (dayEl + 2) % 5;       // 재성 (내가 극하는 오행)
  const gwan = (dayEl + 3) % 5;      // 관성 (나를 극하는 오행)
  const total = w.reduce((a, b) => a + b, 0) || 1;
  const support = w[dayEl] + w[inEl];
  const strong = support * 2 >= total;
  const yong = strong ? pickByWeight([sik, jae, gwan], w, [gwan, jae, sik])
                      : pickByWeight([inEl, dayEl], w, [inEl, dayEl]);
  const hui = (yong + 4) % 5;
  const gi = (yong + 3) % 5;
  const gu = (yong + 1) % 5;
  const han = (yong + 2) % 5;
  return { dayEl, inEl, sik, jae, gwan, total, support, strong, yong, hui, gi, gu, han };
}

function roleOfFactory(y){
  return function(e){
    let key = 'han';
    if(e === y.yong) key = 'yong';
    else if(e === y.hui) key = 'hui';
    else if(e === y.gi) key = 'gi';
    else if(e === y.gu) key = 'gu';
    return { key, name: ROLE_KO[key], s: ROLE_S[key] };
  };
}

function buildDaewoon(s, roleOf, posN){
  const raw = calcDaewoonRaw(s);
  const list = raw.list.map(d => {
    const stemEl = GAN_EL[d.stem], branchEl = ZHI_EL[d.branch];
    const st = roleOf(stemEl), bt = roleOf(branchEl);
    let sc = 50 + st.s * 13 + bt.s * 10 + SIBI_TONE[d.sibiIdx] * 0.8;
    const rels = [];
    s.pillars.forEach((pl, i) => {
      if(pl.unknown) return;
      const r = jiRel(d.branch, pl.branch);
      if(['육합','삼합','충','형','파','해'].indexOf(r.t) >= 0) rels.push({ pos:posN[i], i, b:pl.branch, r });
    });
    rels.forEach(x => { sc += ({ '육합':5, '삼합':4, '충':-7, '형':-3, '파':-2, '해':-2 })[x.r.t]; });
    if(inPairs(GAN_HAP, s.dStem, d.stem)) sc += 4;
    if(inPairs(GAN_CHUNG, s.dStem, d.stem)) sc -= 4;
    sc = clamp(Math.round(sc), 15, 98);
    const tg = tenGod(s.dStem, d.stem);
    const tgB = tenGod(s.dStem, ZHI_MAIN[d.branch]);
    return Object.assign({}, d, {
      stemEl, branchEl, st, bt, sc, grade: dwGrade(sc), tg, tgB, rels,
      gz: GAN[d.stem] + ZHI[d.branch], gzH: GAN_H[d.stem] + ZHI_H[d.branch]
    });
  });
  const sorted = list.slice().sort((a, b) => b.sc - a.sc || a.i - b.i);
  const best = sorted[0], worst = sorted[sorted.length - 1];
  list.forEach(d => {
    d.isTop = sorted.slice(0, 2).indexOf(d) >= 0;
    d.isWarn = sorted.slice(-2).indexOf(d) >= 0;
  });
  return { raw, list, best, worst, sorted };
}

function analyze(s){
  const dStem = s.dStem, dBranch = s.dBranch;
  const posN = ['년지', '월지', '일지', '시지'];

  /* 오행 세력 (월지 가중 2) */
  const w = [0, 0, 0, 0, 0];
  s.pillars.forEach((pl, i) => {
    if(pl.unknown) return;
    w[GAN_EL[pl.stem]] += 1;
    w[ZHI_EL[pl.branch]] += (i === 1 ? 2 : 1);
  });
  const total = w.reduce((a, b) => a + b, 0) || 1;
  const pct = w.map(v => Math.round(v / total * 100));
  const yongInfo = computeYong(s, w);
  const roleOf = roleOfFactory(yongInfo);

  const lack = [], over = [];
  s.counts.forEach((v, i) => { if(v === 0) lack.push(i); if(v >= 3) over.push(i); });
  const orderAsc = [0, 1, 2, 3, 4].slice().sort((a, b) => w[a] - w[b]);
  const weakest = orderAsc[0];
  const strongest = orderAsc[orderAsc.length - 1];

  /* 십신 분포 (천간 + 지지 본기) */
  const tgList = [];
  s.pillars.forEach(pl => {
    if(pl.unknown) return;
    tgList.push(tenGod(dStem, pl.stem));
    tgList.push(tenGod(dStem, ZHI_MAIN[pl.branch]));
  });
  const tgCnt = {};
  tgList.forEach(t => { tgCnt[t] = (tgCnt[t] || 0) + 1; });
  const grpCnt = { 비겁:0, 식상:0, 재성:0, 관성:0, 인성:0 };
  Object.keys(tgCnt).forEach(t => { grpCnt[TG_GROUP[t]] += tgCnt[t]; });
  const domGroup = Object.keys(grpCnt).sort((a, b) => grpCnt[b] - grpCnt[a])[0] || '식상';
  const jaeCnt = (tgCnt['정재'] || 0) + (tgCnt['편재'] || 0);
  const jeongCnt = tgCnt['정재'] || 0, pyeonCnt = tgCnt['편재'] || 0;
  const sikCnt = (tgCnt['식신'] || 0) + (tgCnt['상관'] || 0);
  const biCnt = (tgCnt['비견'] || 0) + (tgCnt['겁재'] || 0);
  const gwanCnt = (tgCnt['정관'] || 0) + (tgCnt['편관'] || 0);
  const inCnt = (tgCnt['정인'] || 0) + (tgCnt['편인'] || 0);

  /* 대운 8구간 */
  const dw = buildDaewoon(s, roleOf, posN);

  /* 2027 정미년(丁未) 세운 */
  const yStem = 3, yBranch = 7;
  const yTG = tenGod(dStem, yStem);
  const yBranchTG = tenGod(dStem, ZHI_MAIN[yBranch]);
  const yRel = jiRel(dBranch, yBranch);
  const yToneS = roleOf(GAN_EL[yStem]), yToneB = roleOf(ZHI_EL[yBranch]);
  let seunScore = 50 + yToneS.s * 12 + yToneB.s * 9;
  seunScore += ({ 육합:9, 삼합:7, 동일:2, 무난:0, 해:-4, 형:-6, 파:-3, 충:-9 })[yRel.t] || 0;
  seunScore += ({ 정관:5, 정재:5, 식신:4, 편재:3, 정인:3, 상관:0, 비견:0, 겁재:-2, 편관:-1, 편인:-1 })[yTG] || 0;
  if(inPairs(GAN_HAP, dStem, yStem)) seunScore += 5;
  seunScore = clamp(Math.round(seunScore), 20, 96);

  /* 천을귀인 */
  const ceArr = CHEONEUL[dStem];
  const cePos = [];
  s.pillars.forEach((pl, i) => { if(!pl.unknown && ceArr.indexOf(pl.branch) >= 0) cePos.push(posN[i]); });

  /* 재물 그릇 점수 */
  let wealthScore = 48 + jaeCnt * 6 + sikCnt * 3 - biCnt * 4
    + roleOf(yongInfo.jae).s * 12 + roleOf(yongInfo.sik).s * 5;
  if(jaeCnt === 0) wealthScore -= 6;
  wealthScore = clamp(Math.round(wealthScore), 24, 96);

  return {
    s, dStem, dBranch, w, pct, total, yongInfo, roleOf, lack, over, weakest, strongest,
    tgCnt, grpCnt, domGroup, jaeCnt, jeongCnt, pyeonCnt, sikCnt, biCnt, gwanCnt, inCnt,
    dw, dwList: dw.list, best: dw.best, worst: dw.worst,
    yStem, yBranch, yTG, yBranchTG, yRel, yToneS, yToneB, seunScore,
    cePos, wealthScore
  };
}

function buildCalendar2027(p){
  const YS27 = mod(2027 - 4, 10);   // 3 → 丁
  const rows = [];
  for(let k = 0; k < 12; k++){
    const ms = mod((YS27 % 5) * 2 + 2 + k, 10);
    const mb = (2 + k) % 12;
    const label = (k + 1) % 12 + 1;
    const tg = tenGod(p.s.dStem, ms);
    const tgB = tenGod(p.s.dStem, ZHI_MAIN[mb]);
    const r = jiRel(p.s.dBranch, mb);
    const stRole = p.roleOf(GAN_EL[ms]);
    const btRole = p.roleOf(ZHI_EL[mb]);
    const stemHap = inPairs(GAN_HAP, p.s.dStem, ms);
    let sc = 50 + stRole.s * 9 + btRole.s * 8;
    sc += ({ 육합:10, 삼합:8, 동일:2, 무난:0, 해:-4, 형:-6, 파:-3, 충:-8 })[r.t] || 0;
    if(stemHap) sc += 7;
    if(['정관','정재','식신','정인'].indexOf(tg) >= 0) sc += 4;
    if(['상관','겁재','편관'].indexOf(tg) >= 0) sc -= 2;
    sc = clamp(Math.round(sc), 20, 96);
    rows.push({
      k, label, ms, mb, tg, tgB, td: termDateOf(k, 2027), r, stemHap, sc,
      wealth: TG_MONTH_WEALTH[tg], work: TG_MONTH_WORK[tg], love: TG_MONTH_LOVE[tg],
      health: EL_MONTH_HEALTH[ZHI_EL[mb]], calRel: REL_MONTH[r.t],
      isDohwa: [0, 3, 6, 9].indexOf(mb) >= 0
    });
  }
  const sorted = rows.slice().sort((a, b) => b.sc - a.sc || a.k - b.k);
  sorted.slice(0, 3).forEach(x => { x.tag = 'top'; });
  sorted.slice(-2).forEach(x => { x.tag = 'warn'; });
  rows.forEach(x => { if(!x.tag) x.tag = 'mid'; });
  return {
    rows,
    top: rows.filter(x => x.tag === 'top').sort((a, b) => a.k - b.k),
    warn: rows.filter(x => x.tag === 'warn').sort((a, b) => a.k - b.k)
  };
}

function computeReading(f){
  const s = buildSajuFrom(f);
  if(!s) return null;
  const p = analyze(s);
  const cal = buildCalendar2027(p);
  return { saju: s, p: p, cal: cal };
}

/* ============================================================
   5. 분석 파생 정보 · 텍스트 조립 헬퍼
   ============================================================ */
function elLabel(e){ return EL[e] + '(' + EL_H[e] + ')'; }
function roleTag(p, e, extraCls){
  const r = p.roleOf(e);
  return `<span class="tag ${extraCls || ''}" style="border-color:var(--line)">${elLabel(e)} · ${r.name.split('(')[0]}</span>`;
}
function moodOf(n, hi, mid, lo){ return n >= hi ? 'high' : (n >= mid ? 'mid' : 'low'); }

function dwRelText(d){
  if(!d.rels.length) return '';
  const good = d.rels.filter(x => ['육합','삼합'].indexOf(x.r.t) >= 0).map(x => `${x.pos} ${ZHI[x.b]}${JW(ZHI[x.b])} ${x.r.t}`);
  const bad = d.rels.filter(x => ['충','형','파','해'].indexOf(x.r.t) >= 0).map(x => `${x.pos} ${ZHI[x.b]}${JW(ZHI[x.b])} ${x.r.t}`);
  const out = [];
  if(good.length) out.push(`원국과 <b>${good.join(', ')}</b> — 사람과 일이 자연스럽게 붙는 힘이 강한 대운이야.`);
  if(bad.length) out.push(`원국과 <b>${bad.join(', ')}</b> — 이동·변화·마찰이 따를 수 있으니 큰 결정은 서두르지 마.`);
  return out.join(' ');
}

function dwCardHtml(d, opts){
  const g = d.grade;
  const cls = g.cls ? ' ' + g.cls : '';
  const tgTxt = TG_DW[d.tg] || '';
  const sibiTxt = SIBI_LIFE[d.sibiIdx] || '';
  const relTxt = dwRelText(d);
  const short = (opts && opts.short) ? true : false;
  return `<div class="dw-card${cls}"${opts && opts.id ? ` id="${opts.id}"` : ''}>
    <div class="dw-h">
      <b>${d.decade}대 · ${d.ageFrom}~${d.ageTo}세 · ${d.gz}(${d.gzH})</b>
      <span class="tag ${g.cls === 'great' ? 'gold' : (g.cls === 'warn' ? 'hot' : '')}">${g.label} · ${d.sc}점</span>
    </div>
    <p><span class="dw-age">대운 십성 ${d.tg}(${SIPSIN_H[d.tg]}) · 십이운성 ${SIBI_NAME[d.sibiIdx]}</span></p>
    <p><b>${d.tg}</b> — ${tgTxt}</p>
    <p><b>${SIBI_NAME[d.sibiIdx]}</b> — ${sibiTxt}${relTxt ? ' ' + relTxt : ''}</p>
    ${short ? '' : `<p>${dwAdviceFor(pState(), d)}</p>`}
  </div>`;
}
function pState(){ return state.p; }
function dwAdviceFor(p, d){
  const g = d.grade;
  const caution = g.cls === 'warn'
    ? ' 다만 이 구간은 등급이 낮아 — 새로 크게 벌이기보다 실력과 체력을 다지고, 계약·지출·인간관계를 신중히 해.'
    : (g.cls === 'great' ? ' 기운이 밀어주는 때이니 망설이지 말고 기회를 잡아.' : '');
  if(d.tg === '정관' || d.tg === '편관') return `이 시기에는 <b>조직·직함·계약</b>처럼 공적인 자리를 잡으려는 움직임이 커져. 책임을 피하지 않으면 자리와 이름이 따라와.${caution}`;
  if(d.tg === '정재' || d.tg === '편재') return `이 시기에는 <b>돈과 자산</b>이 움직여. 수입이 늘 때 저축·부동산처럼 남는 자산으로 묶어두면 오래 남아.${caution}`;
  if(d.tg === '식신' || d.tg === '상관') return `이 시기에는 <b>재능과 표현</b>이 곧 밥벌이가 돼. 배운 것을 밖으로 꺼내 보여줘 — 배우기만 하면 흐름을 놓쳐.${caution}`;
  if(d.tg === '정인' || d.tg === '편인') return `이 시기에는 <b>배움·자격·문서·귀인</b>의 문이 열려. 시험·계약·연구처럼 오래 남는 것에 투자하기 좋아.${caution}`;
  return `이 시기에는 <b>내 이름을 걸고 독립·경쟁</b>하는 기운이 커져. 동업·보증·충동 소비만 피하면 단단해져.${caution}`;
}

function wealthType(p){
  if(p.jaeCnt === 0) return { name:'식상 생재형(재성 부재)', desc:'재성을 직접 타고나지 않았지만, 재능과 기술이 돈으로 바뀌는 구조야. 월급보다 “내 실력이 보이는 일”에서 돈이 따라와.' };
  if(p.pyeonCnt > p.jeongCnt) return { name:'편재형(큰 거래·확장형)', desc:'큰돈은 한 번에 크게 왔다 가는 쪽. 사업·투자·영업처럼 넓게 벌이는 판에서 손이 커지지만, 안전장치가 없으면 한 번에 크게 잃을 수 있어.' };
  if(p.jeongCnt > p.pyeonCnt) return { name:'정재형(안정 축적형)', desc:'돈은 차곡차곡 쌓이고 한번 모으면 잘 흔들리지 않아. 월급·계약·집처럼 정해진 수입과 실물 자산에서 재물이 불어.' };
  return { name:'정·편재 균형형', desc:'안정된 수입과 큰 거래를 모두 다룰 줄 알아. 다만 두 갈래를 동시에 벌이면 에너지가 분산되니 하나를 중심에 두는 게 좋아.' };
}

function moneyHoles(p){
  const holes = [];
  if(p.biCnt >= 2) holes.push('비겁이 강해 <b>동업·보증·지인 대여</b>에서 돈이 샐 수 있어. “함께 벌자”는 말에 계약서 없이 응하지 마.');
  if((p.tgCnt['상관'] || 0) >= 1) holes.push('상관의 <b>과시 소비와 기분파 결제</b>가 새는 구멍이야. 큰 지출은 하루 묵혔다가 결정해.');
  if((p.tgCnt['편인'] || 0) >= 1 || p.roleOf(p.yongInfo.gu).s < 0) holes.push('귀가 얇아 <b>남의 정보에 흔들리는 투자</b>가 위험해. 검증되지 않은 이야기에는 돈을 넣지 마.');
  if(p.lack.length) holes.push(`원국에 ${p.lack.map(e => EL[e]).join('·')} 기운이 비어 있어 그 방향의 <b>충동적인 지출·집중 쏠림</b>을 조심해.`);
  if(!holes.length) holes.push('뚜렷하게 새는 구멍은 적어. 대신 <b>관리하지 않는 구독·소액 결제</b>처럼 보이지 않는 새는 돈을 점검해.');
  return holes;
}

function businessVsJob(p){
  let biz = p.pyeonCnt * 3 + p.sikCnt * 2 + p.roleOf(p.yongInfo.sik).s * 6 + p.biCnt * 1;
  let job = p.gwanCnt * 3 + p.jeongCnt * 2 + p.inCnt * 2 + p.roleOf(p.yongInfo.gwan).s * 5 + p.roleOf(p.yongInfo.in).s * 3;
  biz = Math.round(clamp(50 + (biz - job) * 5, 20, 90));
  job = 100 - biz;
  let verdict, detail;
  if(biz >= 58){
    verdict = '사업·독립 병행형';
    detail = '편재와 식상이 살아 있어 내 판을 벌일 때 수익이 커지는 구조야. 다만 처음부터 큰 빚을 내기보다, <b>작게 검증하고 키우는 사업</b>이 맞아. 직장을 다니며 부업으로 시작해 검증된 뒤 독립하는 순서가 안전해.';
  } else if(biz >= 44){
    verdict = '직장 + 소규모 투자 병행형';
    detail = '안정된 수입(직장)을 기둥으로 세우고, 여유 자금으로 <b>검증된 투자·부업</b>을 얹는 쪽이 맞아. 동업이나 큰 빚을 내는 사업은 체질에 맞지 않아.';
  } else {
    verdict = '직장·전문직 중심형';
    detail = '관성과 인성이 살아 있어 <b>조직·자격·전문직</b>에서 승진과 안정이 오는 구조야. 사업은 리스크가 커. 대신 전문성을 높여 몸값을 올리는 쪽이 훨씬 유리해.';
  }
  return { biz, job, verdict, detail };
}

function spouseElement(p){
  return p.s.gender === 'M' ? p.yongInfo.jae : p.yongInfo.gwan;
}

function marriageWindows(p){
  const good = [], caution = [];
  p.dwList.forEach(d => {
    const midAge = d.ageFrom + 5;
    const sp = (d.branch === p.dBranch) || inPairs(YUKHAP, d.branch, p.dBranch) || inPairs(SAMHAP, d.branch, p.dBranch);
    const tgGood = d.tg === '정관' || d.tg === '정재' || d.tg === '정인';
    if(midAge >= 19 && midAge <= 46 && (sp || (tgGood && d.sc >= 62))) good.push(d);
  });
  p.dwList.forEach(d => {
    const midAge = d.ageFrom + 5;
    if(midAge >= 19 && midAge <= 60 && inPairs(CHUNG, d.branch, p.dBranch)) caution.push(d);
  });
  if(!good.length) good.push(p.best);
  if(!caution.length) caution.push(p.worst);
  return { good, caution };
}

function jobTimings(p){
  const promo = p.dwList.filter(d => ['정관','편관','정인','편인'].indexOf(d.tg) >= 0).sort((a, b) => b.sc - a.sc);
  const jump = p.dwList.filter(d => ['상관','편재','비견','겁재'].indexOf(d.tg) >= 0).sort((a, b) => b.sc - a.sc);
  const study = p.dwList.filter(d => ['정인','편인','식신'].indexOf(d.tg) >= 0).sort((a, b) => b.sc - a.sc);
  return { promo, jump: jump.length ? jump : [p.best], study };
}

/* ============================================================
   6. 렌더 — 결과 헤더 · 원국 차트 · 해금 안내
   ============================================================ */
function renderHead(p){
  const s = p.s, nm = displayName(), y = p.yongInfo;
  const tags = [];
  tags.push(`<span class="tag hot">${GAN_H[s.dStem]}${ZHI_H[s.dBranch]}일주</span>`);
  tags.push(`<span class="tag">${GAN[s.dStem]}${EL[GAN_EL[s.dStem]]} 일간 · ${STEM_LIFE[s.dStem].img}</span>`);
  tags.push(`<span class="tag gold">${y.strong ? '신강(身强)' : '신약(身弱)'}</span>`);
  tags.push(`<span class="tag gold">용신 ${elLabel(y.yong)}</span>`);
  tags.push(`<span class="tag">대운 ${p.dw.raw.forward ? '순행' : '역행'} · ${p.dw.raw.startText} 시작</span>`);
  tags.push(`<span class="tag">2027 ${p.yTG}</span>`);
  $('resHead').innerHTML =
    `<p class="kicker">프리미엄 전생애 만세력 · ${nm}의 평생 사주</p>` +
    `<h2>${nm},<br>네 평생의 지도가<br><span>열두 장</span>으로 펼쳐졌어.</h2>` +
    `<p>${GAN_H[s.dStem]}${ZHI_H[s.dBranch]}일주 · ${y.strong ? '신강' : '신약'} · 평생의 나침반은 <b>용신 ${elLabel(y.yong)}</b>. 1장에서 원국부터 펼쳐줄게.</p>` +
    `<div class="tags">${tags.join('')}</div>`;
}

function renderChart(p){
  const s = p.s;
  const pillarsHtml = s.pillars.map(pl => {
    if(pl.unknown) return `<div class="pillar unk"><span class="pk">시주</span><span class="ps">미상</span></div>`;
    return `<div class="pillar${pl.label === '일' ? ' day' : ''}"><span class="pk">${pl.label}주</span>` +
      `<span class="ph">${GAN_H[pl.stem]}</span><span class="ps">${ZHI_H[pl.branch]}</span>` +
      (pl.label === '일' ? `<span class="me">나</span>` : '') + `</div>`;
  }).join('');
  const mx = Math.max(1, ...s.counts);
  const obars = s.counts.map((v, i) => {
    const r = p.roleOf(i);
    return `<div class="obar"><span class="nm">${EL[i]} ${EL_H[i]}</span><span class="track"><i class="fill" style="width:${Math.round(v / mx * 100)}%;background:${EL_COL[i]}"></i></span><span class="num">${v}개</span></div>`;
  }).join('');
  const de = GAN_EL[s.dStem];
  const t = String(Math.floor(s.mins / 60)).padStart(2, '0') + ':' + String(s.mins % 60).padStart(2, '0');
  $('chartCard').innerHTML =
    `<div class="eyebrow">평생 사주 원국 · 四柱</div>` +
    `<div class="pillars">${pillarsHtml}</div>` +
    `<div class="obars">${obars}</div>` +
    `<div class="chart-foot">` +
      `<span>일간 <b>${GAN[s.dStem]}(${GAN_H[s.dStem]})</b> ${EL[de]}(${EL_H[de]})</span><span class="sep">·</span>` +
      `<span>${s.dStem % 2 === 0 ? '양' : '음'}의 기운</span><span class="sep">·</span>` +
      `<span>${s.animal}띠 · ${gz(s.ys, s.yb)}년</span><span class="sep">·</span>` +
      `<span>${s.cal === 'lunar' ? '음력 → 양력 ' : ''}${s.solar.y}.${String(s.solar.m).padStart(2, '0')}.${String(s.solar.d).padStart(2, '0')}${s.hasTime ? ' ' + t : ' 시간 미상'}</span><span class="sep">·</span>` +
      `<span>용신 <b>${elLabel(p.yongInfo.yong)}</b></span>` +
    `</div>`;
}

function renderUnlockNote(){
  const el = $('unlockNote');
  if(!el) return;
  if(isUnlocked()){
    el.innerHTML = `<span>✨ 복채 확인 완료 — 전체 12장이 열려 있어요.</span>`;
    el.classList.remove('hide');
  } else {
    el.innerHTML = '';
    el.classList.add('hide');
  }
}

/* ============================================================
   7. 렌더 — 1장 (무료 공개)
   ============================================================ */
function dwTimelineHtml(p){
  const bars = p.dwList.map(d => {
    const h = Math.round(22 + (d.sc - 15) * 0.56);
    const cls = d.isTop ? ' top' : (d.isWarn ? ' warn' : '');
    return `<div class="dw-col${cls}"><span class="dw-score">${d.sc}</span><div class="dw-bar" style="height:${h}px"></div><span class="dw-gz">${d.gz}</span><span class="dw-dec">${d.decade}대</span></div>`;
  }).join('');
  return `<div class="dw-timeline">${bars}</div>`;
}

function chapter1Html(p){
  const s = p.s, dStem = p.dStem, dBranch = p.dBranch;
  const stem = STEM_LIFE[dStem], branch = BRANCH_LIFE[dBranch];
  const y = p.yongInfo;
  const nm = displayName();
  const rY = p.roleOf(y.yong), rH = p.roleOf(y.hui), rG = p.roleOf(y.gi), rGu = p.roleOf(y.gu);

  /* 오행 역할 리스트 */
  const elRoles = [0, 1, 2, 3, 4].map(e => {
    const r = p.roleOf(e);
    const flags = [];
    if(p.lack.indexOf(e) >= 0) flags.push('비어 있음');
    if(p.over.indexOf(e) >= 0) flags.push('넘침');
    return `<div class="el-role">
      <span class="erl-n" style="color:${EL_COL[e]}">${EL[e]} ${EL_H[e]}</span>
      <span class="erl-role ${r.key}">${r.name.split('(')[0]}</span>
      <span class="erl-bar"><i style="width:${p.pct[e]}%;background:${EL_COL[e]}"></i></span>
      <span class="erl-txt">${p.w[e]}개 · ${p.pct[e]}%${flags.length ? ' · ' + flags.join('·') : ''}</span>
    </div>`;
  }).join('');

  const overTxt = p.over.length
    ? `${p.over.map(e => EL[e] + '(' + EL_H[e] + ')').join('·')} 기운이 ${p.over.map(e => p.w[e] + '개').join('·')}로 넘쳐. ${EL_LIFE[p.over[0]].trait}이 지나치면 장점이 과해져 고집·불안·과로로 나타날 수 있어. 넘치는 기운을 빼내는 활동(운동·창작·일)이 필요한 사주야.`
    : `뚜렷하게 넘치는 오행은 없어. 균형은 좋지만 중심을 잡아줄 “한 가지”가 약할 수 있어서, 용신을 의식적으로 채우는 게 중요해.`;
  const lackTxt = p.lack.length
    ? `원국에 ${p.lack.map(e => EL[e] + '(' + EL_H[e] + ')').join('·')} 기운이 아예 비어 있어. 이 기운이 들어오는 대운과 해에 인생의 빈자리가 채워지고, 그 방향의 사람·일이 귀인이 돼.`
    : `오행 다섯이 모두 갖춰져 있어. 가장 약한 ${elLabel(p.weakest)}(${p.pct[p.weakest]}%)을 보강하면 훨씬 안정돼.`;

  const luck = EL_LUCK[y.yong];

  return `<article class="chapter" id="ch1">
    <div class="chapter-head">
      <div class="chapter-num">01</div>
      <div class="ct"><p class="ck">CHAPTER 1 · 무료 공개</p><h3>나의 평생 사주 원국과<br>오행·용신 총평</h3></div>
    </div>
    <div class="chapter-body">
      <div class="cblock">
        <span class="ckicker">타고난 평생 원국 — 四柱를 읽다</span>
        <h4>${GAN_H[dStem]}${ZHI_H[dBranch]}일주 — ${stem.img}의 일간, ${branch.sub}의 일지</h4>
        <p><b>${stem.core}</b> ${stem.strength}</p>
        <p>반대로 조심할 점은 <b>${stem.weak}</b> 평생의 주제는 ${stem.theme}</p>
        <div class="hbox"><div class="ht">년주·월주·일지 — 어떤 환경에서 자라 무엇을 지녔나</div>
          <ul>
            <li><b>년지 ${ZHI[s.yb]}(${ZHI_H[s.yb]})</b> — ${BRANCH_LIFE[s.yb].env}</li>
            <li><b>월지 ${ZHI[s.mBranch]}(${ZHI_H[s.mBranch]})</b> — ${BRANCH_LIFE[s.mBranch].env}</li>
            <li><b>일지 ${ZHI[dBranch]}(${ZHI_H[dBranch]}) ${branch.sub}</b> — ${branch.spouse}</li>
          </ul>
        </div>
        <div class="hbox"><div class="ht">일지가 말하는 타고난 사회성</div><p>${branch.social} ${branch.tip}</p></div>
      </div>

      <div class="cblock">
        <span class="ckicker">오행의 균형 — 넘침과 결핍</span>
        <h4>${p.strongest ? '' : ''}오행의 지도 — ${elLabel(y.yong)}이 평생의 귀한 기운</h4>
        <div class="el-role-list">${elRoles}</div>
        <p>${overTxt}</p>
        <p>${lackTxt}</p>
        <p>일간 ${GAN[dStem]}(${EL[GAN_EL[dStem]]})을 돕는 비겁·인성의 세력은 ${y.support} / ${y.total} — 이 사주는 <b>${y.strong ? '신강(身强)' : '신약(身弱)'}</b>이야. ${y.strong ? '기운이 넘쳐 스스로 밀어붙이는 힘이 세지만, 그 기운을 받아낼 식상·재성·관성의 통로가 귀해.' : '그릇이 섬세해 혼자 짊어지면 쉽게 지쳐. 나를 생해주는 인성과 같은 편 비겁의 도움이 힘이 돼.'}</p>
      </div>

      <div class="cblock">
        <span class="ckicker">용신(用神) — 평생의 나침반</span>
        <h4>용신 ${elLabel(y.yong)} — ${EL_LIFE[y.yong].kw}</h4>
        <p>용신은 사주에서 가장 귀하게 쓰이는 기운이야. ${y.strong ? '넘치는 기운을 빼내고 눌러 균형을 잡아주는' : '부족한 뿌리를 채워 나를 살려주는'} <b>${EL[y.yong]}(${EL_H[y.yong]}) 기운</b>이 네 평생의 나침반이야. ${EL_LIFE[y.yong].trait}이 귀하게 쓰이면 사람과 돈, 기회가 그 결을 따라 움직여.</p>
        <ul>
          <li><b>희신 ${elLabel(y.hui)}</b> — ${EL_LIFE[y.hui].kw} 기운으로 용신을 도와. ${EL_LIFE[y.hui].trait}이 함께할 때 일이 풀려.</li>
          <li><b>기신 ${elLabel(y.gi)}</b> — ${EL_LIFE[y.gi].kw} 기운이 과해지면 균형이 무너져. 이 기운의 사람·환경·습관을 조심해.</li>
          <li><b>구신 ${elLabel(y.gu)}</b> — ${EL_LIFE[y.gu].kw} 기운은 용신을 빼앗아 가니 과한 쏠림을 경계해.</li>
        </ul>
        <div class="hbox"><div class="ht">용신이 가리키는 행운의 방향</div>
          <p>행운의 색 <b>${luck.c}</b> · 숫자 <b>${luck.n}</b> · 방위 <b>${luck.d}</b> · 일상 행동 <b>${luck.act}</b>. 자리와 집은 ${EL_LIFE[y.yong].place}이 좋아.</p>
        </div>
        <div class="quote">“${stem.quote}” — 홍연</div>
      </div>

      <div class="cblock">
        <span class="ckicker">전생애 대운 — 10대~80대 한눈에</span>
        <h4>${p.best.decade}대가 가장 밝고, ${p.worst.decade}대는 정비가 필요한 시기</h4>
        <p>대운은 ${p.dw.raw.dirText}, ${p.dw.raw.startText}부터 10년마다 바뀌어. 평생 가장 밝은 시기는 <b>${p.best.decade}대(${p.best.ageFrom}~${p.best.ageTo}세 · ${p.best.gz} · ${p.best.sc}점)</b>, 가장 조심해야 할 시기는 <b>${p.worst.decade}대(${p.worst.ageFrom}~${p.worst.ageTo}세 · ${p.worst.gz} · ${p.worst.sc}점)</b>이야.</p>
        ${dwTimelineHtml(p)}
        <div class="hbox"><div class="ht">12장에서 이어지는 이야기</div>
          <p><b>2장</b> 평생 대운 지도 · <b>3장</b> 초년·20대 · <b>4장</b> 30~40대 황금기 · <b>5장</b> 50대 이후 · <b>6장</b> 평생 재물운 · <b>7장</b> 직업운·천직 · <b>8장</b> 귀인운 · <b>9장</b> 연애·결혼·배우자궁 · <b>10장</b> 2027년 12개월 · <b>11장</b> 타고난 건강 · <b>12장</b> 평생 개운법 총정리.</p>
        </div>
        <div class="quote">“${nm}, 1장은 여기까지야. 다음 장부터는 네 10대부터 80대까지, 한 구간씩 평생을 펼쳐줄게.” — 홍연</div>
      </div>
    </div>
  </article>`;
}

/* ============================================================
   8. 렌더 — 잠긴 장 공통 & 해금 CTA
   ============================================================ */
function chapterShell(num, ck, title, bodyHtml, locked){
  const nn = num < 10 ? '0' + num : String(num);
  return `<article class="chapter${locked ? ' locked' : ''}" id="ch${num}">
    <div class="chapter-head">
      <div class="chapter-num">${nn}</div>
      <div class="ct"><p class="ck">${ck}</p><h3>${title}</h3></div>
    </div>
    <div class="chapter-body">${bodyHtml}</div>
  </article>`;
}

function lockedBody(num){
  const blur = LOCKED_BLUR[num] || '';
  return `<div class="locked-blur" aria-hidden="true"><p>${esc(blur)}</p><p>${esc(blur)}</p><p>${esc(blur.slice(0, 48))}…</p></div>
    <div class="lock-overlay">
      <span class="lock-badge">🔒 第 ${num} 章 잠금</span>
      <p>복채를 확인하면 이 장 전체가 열려요.</p>
      <button class="btn gold js-pay" data-pay type="button">잠금 해제하고 이어보기</button>
    </div>`;
}

function unlockCtaHtml(p){
  return `<div class="unlock-cta" id="unlockCta">
    <p class="kicker">2장 ~ 12장 · 전체 풀버전</p>
    <h3>${displayName()}의 평생 지도,<br><span>열두 장</span>으로 다 펼쳐볼래?</h3>
    <p class="uc-desc">10대~80대 대운 지도 · 초년·청년·황금기·말년 운세 · 평생 재물운 · 직업·천직 · 귀인운 · 연애·결혼·배우자궁 · 2027 월별 운세 · 건강 체질 · 개운법까지 전부.</p>
    <div class="uc-price"><s>${won(PAYMENT_CONFIG.originalPrice)}</s><strong>${won(PAYMENT_CONFIG.price)}</strong><em>-${won(PAYMENT_CONFIG.discount)}</em></div>
    <p class="uc-promo">${esc(PAYMENT_CONFIG.promoLabel)} · ${esc(PAYMENT_CONFIG.promoPeriod)}</p>
    <button class="btn primary js-pay" data-pay type="button">전체 12장 열기 · ${won(PAYMENT_CONFIG.price)}</button>
    <p class="uc-note">계좌이체 후 인스타 DM으로 받은 열람코드를 입력하면 전체 12장이 바로 열려요.</p>
  </div>`;
}

/* ============================================================
   9. 렌더 — 2장 (전생애 대운 지도)
   ============================================================ */
function lifeCurveText(p){
  const ls = p.dwList;
  const early = (ls[0].sc + ls[1].sc) / 2;
  const mid = (ls[2].sc + ls[3].sc + ls[4].sc) / 3;
  const late = (ls[5].sc + ls[6].sc + ls[7].sc) / 3;
  let shape;
  if(late >= early + 6 && late >= mid - 2) shape = `초년(${Math.round(early)}점)보다 말년(${Math.round(late)}점)이 더 높아 — <b>뒤로 갈수록 기운이 깊어지는 늦게 피는 사주</b>야. 젊을 때의 조급함을 내려놓고 오래 쌓는 사람이 결국 이겨.`;
  else if(early >= late + 6) shape = `초년(${Math.round(early)}점)의 기세가 좋고 이후에는 완만하게 흐르는 <b>어린 시절에 씨앗이 배어든 사주</b>야. 초년의 좋은 습관과 인연을 평생 자산으로 지켜야 해.`;
  else if(mid >= early + 4 && mid >= late + 4) shape = `중년(${Math.round(mid)}점)이 가장 높은 <b>한가운데서 크게 피는 사주</b>야. 30~50대에 승부를 걸고, 그때 번 것을 말년까지 지키는 설계가 중요해.`;
  else shape = `초년 ${Math.round(early)}점 · 중년 ${Math.round(mid)}점 · 말년 ${Math.round(late)}점으로 <b>기복이 크지 않은 안정형</b>이야. 급등을 노리기보다 꾸준함으로 격차를 벌리는 쪽이 맞아.`;
  return `${shape} 구간별로 보면 ${ls.map(d => d.decade + '대 ' + d.sc + '점').join(', ')}이야.`;
}

function ch2Html(p){
  const dw = p.dw, raw = dw.raw;
  const sorted = dw.sorted;
  const cards = p.dwList.map(d => dwCardHtml(d)).join('');
  const warns = p.dwList.filter(d => d.isWarn).map(d => `${d.decade}대(${d.ageFrom}~${d.ageTo}세)`).join(' · ');
  return `<div class="cblock">
      <span class="ckicker">전생애 대운 지도 — 大運 8구간</span>
      <h4>${raw.dirText} · ${raw.startText} 시작 — 10년마다 바뀌는 인생의 계절</h4>
      <p>대운은 10년마다 바뀌는 큰 운의 흐름이야. 네 사주는 ${s_genderTxt(p)} ${p.s.ys % 2 === 0 ? '양' : '음'}년생이라 <b>${raw.dirText}</b>으로 흐르고, 출생일에서 가장 가까운 절기까지의 일수를 3일=1년으로 계산하면 대운 시작 나이는 <b>${raw.startText}</b>이야. 그래서 ${p.dwList[0].ageFrom}세부터 10년 단위로 여덟 구간이 펼쳐져.</p>
      ${dwTimelineHtml(p)}
      <div class="dw-summary">
        <div class="ds"><span class="k">평생 전성기</span><b>${p.best.decade}대 · ${p.best.gz}</b><span>${p.best.ageFrom}~${p.best.ageTo}세 · ${p.best.sc}점 · ${p.best.grade.label}</span></div>
        <div class="ds"><span class="k">정비가 필요한 시기</span><b>${p.worst.decade}대 · ${p.worst.gz}</b><span>${p.worst.ageFrom}~${p.worst.ageTo}세 · ${p.worst.sc}점 · ${p.worst.grade.label}</span></div>
        <div class="ds"><span class="k">두 번째로 밝은 시기</span><b>${sorted[1].decade}대 · ${sorted[1].gz}</b><span>${sorted[1].ageFrom}~${sorted[1].ageTo}세 · ${sorted[1].sc}점</span></div>
        <div class="ds"><span class="k">대운의 방향</span><b>${raw.dirText}</b><span>${s_genderTxt(p)} · ${p.s.ys % 2 === 0 ? '양' : '음'}년생 기준</span></div>
      </div>
    </div>
    <div class="cblock">
      <span class="ckicker">평생 운의 리듬 — 한눈에 읽기</span>
      <h4>${p.best.decade}대에 가장 크게 피고, ${p.worst.decade}대에 뿌리를 점검한다</h4>
      <p>${lifeCurveText(p)}</p>
      <p>주의가 필요한 구간은 <b>${warns}</b>이야. 이 시기에는 새로 크게 벌이기보다 이미 가진 것(건강·관계·자산·전문성)을 다지고 지키는 쪽이 이득이야. 반대로 전성기에는 망설이지 말고 판을 키워.</p>
      ${dwCardHtml(p.best, {})}
      ${dwCardHtml(sorted[1], {})}
      ${dwCardHtml(p.worst, {})}
    </div>
    <div class="cblock">
      <span class="ckicker">10대 ~ 80대 대운 상세</span>
      <h4>여덟 구간, 하나씩 펼쳐볼게</h4>
      ${cards}
      <div class="quote">“대운은 좋고 나쁨이 아니라 계절이야. 봄에 심고 가을에 거두듯, 네 계절의 순서를 알면 서두를 이유가 없어져.” — 홍연</div>
    </div>`;
}
function s_genderTxt(p){ return p.s.gender === 'M' ? '남성' : '여성'; }

/* ============================================================
   10. 렌더 — 3장 (초년·20대 운세)
   ============================================================ */
function stageAdvice(d){
  const g = TG_GROUP[d.tg];
  if(g === '관성') return '학교·규율·시험의 틀 안에서 인정받는 법을 배우는 시기야. 윗사람의 신뢰를 얻으면 첫 직장의 문이 넓어져.';
  if(g === '식상') return '재능과 표현을 일찍 꽃피우는 시기야. 만들고 발표하고 시도하는 활동이 곧 길을 열어.';
  if(g === '인성') return '배움과 자격의 토대가 쌓이는 시기야. 지금 익힌 공부 습관이 평생 밥그릇이 돼.';
  if(g === '재성') return '일찍 돈과 현실을 아는 시기야. 아르바이트·사회 경험이 훗날 자산이 돼.';
  return '친구와 경쟁하며 자신을 알아가는 시기야. 좋은 동료를 가려 사귀고, 충동적 소비·경쟁은 경계해.';
}

function ch3Html(p){
  const s = p.s, dStem = p.dStem;
  const mTG = tenGod(dStem, ZHI_MAIN[s.mBranch]);
  const mGrp = TG_GROUP[mTG];
  const y = p.yongInfo;
  const tStudy = p.jobTimings ? p.jobTimings : jobTimings(p);
  const studyDws = tStudy.study.slice(0, 2);
  const d10 = p.dwList[0], d20 = p.dwList[1];
  let studyStyle;
  if(p.inCnt >= 2) studyStyle = '인성이 두터워 읽고 이해하고 정리하는 방식으로 배울 때 가장 잘 익혀. 이론과 자격, 문서가 무기가 돼.';
  else if(p.sikCnt >= 2) studyStyle = '식상이 살아 있어 직접 만들고 발표하고 표현하며 배울 때 머리에 오래 남아. 말로 설명하거나 손으로 만들어 봐.';
  else if(p.gwanCnt >= 2) studyStyle = '관성이 있어 규칙과 목표가 있을 때 집중력이 오르는 타입이야. 시험·자격처럼 목표가 분명한 공부가 잘 맞아.';
  else studyStyle = '머리로만 파고들기보다 몸으로 경험하며 익히는 타입이야. 현장에서 배운 것을 글로 정리하면 전문성이 돼.';
  return `<div class="cblock">
      <span class="ckicker">타고난 환경 — 년주와 월주</span>
      <h4>년주 ${gz(s.ys, s.yb)}(${gzH(s.ys, s.yb)}) · 월주 ${gz(s.mStem, s.mBranch)}(${gzH(s.mStem, s.mBranch)})</h4>
      <p>년주는 초년과 집안의 뿌리, 월주는 성장기 환경과 부모·형제의 자리야. 년지 ${ZHI[s.yb]}(${ZHI_H[s.yb]})는 <b>${BRANCH_LIFE[s.yb].env}</b> 월지 ${ZHI[s.mBranch]}(${ZHI_H[s.mBranch]})는 <b>${BRANCH_LIFE[s.mBranch].env}</b></p>
      <p>월지 본기가 <b>${mTG}(${SIPSIN_H[mTG]})</b> — ${TG_GROUP_LIFE[mGrp].kw} 기운이 어릴 적부터 먼저 자라났어. ${TG_GROUP_LIFE[mGrp].rel}</p>
      <div class="hbox"><div class="ht">초년의 기질 — 일간 ${GAN[dStem]}(${STEM_LIFE[dStem].img})</div><p>${STEM_LIFE[dStem].core} ${STEM_LIFE[dStem].strength}</p></div>
    </div>
    <div class="cblock">
      <span class="ckicker">학업·진로 성향</span>
      <h4>${p.inCnt >= 2 ? '배우고 이해하는 힘' : (p.sikCnt >= 2 ? '표현하고 만들어내는 힘' : '경험하고 익히는 힘')}이 무기야</h4>
      <p>${studyStyle}</p>
      <p>진로는 <b>${EL_LIFE[y.yong].industry}</b>처럼 용신 ${EL[y.yong]}의 결이 들어간 분야가 잘 맞고, ${STEM_LIFE[dStem].career} 방향도 살려볼 만해.</p>
      ${studyDws.map(d => `<div class="hbox"><div class="ht">배움·자격에 좋은 대운 — ${d.decade}대 (${d.ageFrom}~${d.ageTo}세)</div><p>${d.gz} 대운, ${d.tg}(${SIPSIN_H[d.tg]})의 기운. ${TG_DW[d.tg]} 시험·자격·진학 준비를 하기에 좋은 구간이야.</p></div>`).join('')}
    </div>
    <div class="cblock">
      <span class="ckicker">10대 대운 — ${d10.ageFrom}~${d10.ageTo}세 · ${d10.gz}</span>
      <h4>${d10.grade.label} · ${d10.sc}점 — ${stageAdvice(d10)}</h4>
      ${dwCardHtml(d10, {})}
    </div>
    <div class="cblock">
      <span class="ckicker">20대 대운 — ${d20.ageFrom}~${d20.ageTo}세 · ${d20.gz}</span>
      <h4>${d20.grade.label} · ${d20.sc}점 — 첫 사회생활의 문이 열리는 시기</h4>
      ${dwCardHtml(d20, {})}
      <div class="hbox"><div class="ht">첫 사회생활 포인트</div><p>${TG_GROUP_LIFE[p.domGroup].work} ${STEM_LIFE[dStem].career}</p></div>
    </div>
    <div class="cblock">
      <div class="quote">“20대에는 돈보다 ‘어떤 사람이 되어 가는가’가 더 중요해. 그 습관이 30대의 판을 정해.” — 홍연</div>
    </div>`;
}

/* ============================================================
   11. 렌더 — 4장 (30~40대 황금기 운세)
   ============================================================ */
function ch4Html(p){
  const d30 = p.dwList[2], d40 = p.dwList[3];
  const better = d30.sc >= d40.sc ? d30 : d40;
  const peak = p.best;
  const inMid = peak.i === 2 || peak.i === 3;
  const g = TG_GROUP[better.tg];
  const oppMap = {
    관성: '직함·승진·공인된 자리·법적 안정(계약·결혼·자격)을 잡기 좋은 기회야. 책임을 맡으면 그만큼 이름과 소득이 따라와.',
    재성: '사업·투자·계약처럼 돈이 실리는 판을 키우기 좋은 기회야. 수익이 보일 때 이익을 남는 자산으로 묶어둬.',
    식상: '전문성·콘텐츠·기술·강의처럼 내 재능을 상품으로 만들기 좋은 기회야. 배운 것을 밖으로 꺼내 보여줘.',
    인성: '자격·학위·연구·문서·귀인을 통한 도약이 좋은 기회야. 배움에 투자한 만큼 시장 가치가 올라.',
    비겁: '내 이름을 걸고 독립하거나 새로운 판을 벌이기 좋은 기회야. 다만 동업·보증은 계약서부터 정하고 들어가.'
  };
  return `<div class="cblock">
      <span class="ckicker">30대 대운 — ${d30.ageFrom}~${d30.ageTo}세 · ${d30.gz}</span>
      <h4>${d30.grade.label} · ${d30.sc}점 · ${d30.tg}(${SIPSIN_H[d30.tg]})의 10년</h4>
      ${dwCardHtml(d30, {})}
    </div>
    <div class="cblock">
      <span class="ckicker">40대 대운 — ${d40.ageFrom}~${d40.ageTo}세 · ${d40.gz}</span>
      <h4>${d40.grade.label} · ${d40.sc}점 · ${d40.tg}(${SIPSIN_H[d40.tg]})의 10년</h4>
      ${dwCardHtml(d40, {})}
    </div>
    <div class="cblock">
      <span class="ckicker">인생 최대 도약 시기</span>
      <h4>${inMid ? `${peak.decade}대(${peak.ageFrom}~${peak.ageTo}세)가 평생 전성기야` : `30~40대의 핵심은 ${better.decade}대, 평생 전성기는 ${peak.decade}대`}</h4>
      <p>${inMid
        ? `평생 가장 밝은 대운이 바로 ${peak.decade}대(${peak.ageFrom}~${peak.ageTo}세 · ${peak.gz} · ${peak.sc}점)에 와. 이 구간에 붙잡는 것이 평생의 격을 바꿔. ${dwAdviceFor(p, peak)}`
        : `평생 가장 밝은 대운은 ${peak.decade}대(${peak.ageFrom}~${peak.ageTo}세 · ${peak.sc}점)이지만, 30~40대에도 충분히 판을 키울 수 있어. 이 시기의 핵심 대운은 ${better.decade}대(${better.ageFrom}~${better.ageTo}세 · ${better.gz} · ${better.sc}점) — ${better.tg}의 기운을 붙잡아라.`}</p>
      <p>30대는 ${d30.sc >= 62 ? '사회적 기반과 이름을 다지는 쪽' : (d30.sc >= 50 ? '기반을 다지며 방향을 잡는 쪽' : '체력과 재정을 아끼며 실력을 쌓는 쪽')}, 40대는 ${d40.sc >= 62 ? '그 기반 위에서 성과를 수확하는 쪽' : (d40.sc >= 50 ? '현실과 이상의 균형을 맞추는 쪽' : '건강·관계·자산을 다시 점검하는 쪽')}으로 흘러. 대운의 높낮이가 다르니 같은 노력이라도 ${better.decade}대에 더 크게 돌아와.</p>
      <div class="hbox"><div class="ht">붙잡아야 할 기회 — ${better.decade}대</div><p>${oppMap[g]}</p></div>
      <div class="hbox"><div class="ht">조심해야 할 것 — ${better.gz} 대운</div><p>${dwRelText(better) || '원국과 직접 부딪히는 합·충은 크지 않아. 대운의 기세를 믿고 과한 확장·무리한 지출만 피하면 돼.'} ${better.isWarn ? '이 구간은 등급이 낮은 편이라 무리한 확장보다 내실을 챙겨야 해.' : ''}</p></div>
      <div class="quote">“황금기는 기다린다고 오지 않아. 대운이 문을 열어줄 때 네가 문 앞에 서 있어야 해.” — 홍연</div>
    </div>`;
}

/* ============================================================
   12. 렌더 — 5장 (50대 이후 중년·말년 운세)
   ============================================================ */
function ch5Html(p){
  const l50 = p.dwList[4], l60 = p.dwList[5], l70 = p.dwList[6], l80 = p.dwList[7];
  const late = [l50, l60, l70, l80];
  const lateAvg = Math.round(late.reduce((a, d) => a + d.sc, 0) / 4);
  const bestLate = late.slice().sort((a, b) => b.sc - a.sc)[0];
  const worstLate = late.slice().sort((a, b) => a.sc - b.sc)[0];
  const y = p.yongInfo;
  const hasFin = late.some(d => TG_GROUP[d.tg] === '재성' || d.tg === '정인' || d.tg === '식신' || d.tg === '정관');
  return `<div class="cblock">
      <span class="ckicker">50대 이후 — 중년과 말년의 대운</span>
      <h4>50~80대 평균 ${lateAvg}점 · 가장 밝은 시기는 ${bestLate.decade}대</h4>
      <p>50대 이후는 “얼마나 더 버는가”보다 “가진 것을 얼마나 오래 지키는가”가 관건이야. 네 사주는 ${p.dw.raw.forward ? '대운이 순행으로 흐르니' : '대운이 역행으로 흐르니'} 말년 구간의 기운이 ${bestLate.decade}대(${bestLate.ageFrom}~${bestLate.ageTo}세 · ${bestLate.sc}점)에서 가장 밝아. 이때를 노후의 중심으로 삼아.</p>
      ${dwCardHtml(l50, {})}
      ${dwCardHtml(l60, {})}
      ${dwCardHtml(l70, {})}
      ${dwCardHtml(l80, {})}
    </div>
    <div class="cblock">
      <span class="ckicker">노후 안정 · 자산 유지</span>
      <h4>${hasFin ? '연금처럼 들어오는 재물의 구조를 미리 만들어 둬' : '현금흐름을 단단히 묶어두는 쪽이 안전해'}</h4>
      <p>${hasFin ? '50대 이후 대운에 재성·인성·정관 계열의 기운이 들어와 있어, 공적 연금·임대·저작권처럼 꾸준히 들어오는 수입 구조를 만들면 오래 안정돼. 수익률을 좇는 투자보다 <b>잃지 않는 자산</b>이 맞아.' : '50대 이후에는 큰 수익을 노리기보다 지출 구조를 줄이고 <b>현금흐름을 단단히 묶는 쪽</b>이 안전해. 건강과 집, 가족 관계에 투자한 것이 결국 가장 큰 자산이 돼.'}</p>
      <p>특히 ${worstLate.decade}대(${worstLate.ageFrom}~${worstLate.ageTo}세 · ${worstLate.gz} · ${worstLate.sc}점)는 등급이 낮은 구간이야. 이때 새 사업·큰 지출·무리한 투자·건강을 혹사하는 일은 피하고, ${bestLate.decade}대의 좋은 기운을 살려 <b>건강 검진과 자산 정리</b>를 미리 해둬.</p>
      <p>용신 ${elLabel(y.yong)}의 기운을 일상에서 채워 — ${EL_LIFE[y.yong].place}을 좋아하고, ${EL_LIFE[y.yong].care}를 습관으로 삼으면 노후의 기운이 한결 안정돼.</p>
    </div>
    <div class="cblock">
      <span class="ckicker">삶의 지혜</span>
      <h4>${bestLate.decade}대에 사람과 돈을 정리하면, 말년은 더 편안해진다</h4>
      <ul>
        <li>말년의 기운은 <b>${bestLate.gz}(${SIBI_NAME[bestLate.sibiIdx]})</b> — ${SIBI_LIFE[bestLate.sibiIdx]}</li>
        <li>가장 조심할 구간은 ${worstLate.decade}대 — ${dwRelText(worstLate) || '체력이 떨어지기 쉬우니 정기 검진과 규칙적인 수면을 지켜.'}</li>
        <li>${BRANCH_LIFE[p.dBranch].spouse} 배우자·가족과의 관계에 시간을 쓸수록 말년의 복이 커져.</li>
        <li>평생의 주제 — ${STEM_LIFE[p.dStem].theme}</li>
      </ul>
      <div class="quote">“나이 드는 게 무서워? 아니야. 너는 뒤로 갈수록 기운이 깊어지는 사주야. 남은 대운을 서두르지 말고 오래 가.” — 홍연</div>
    </div>`;
}

/* ============================================================
   13. 렌더 — 6장 (평생 재물운·돈이 모이는 구조)
   ============================================================ */
function ch6Html(p){
  const wt = wealthType(p);
  const holes = moneyHoles(p);
  const bv = businessVsJob(p);
  const y = p.yongInfo;
  const dwWealth = p.dwList.filter(d => ['정재','편재','식신','상관'].indexOf(d.tg) >= 0 || d.branchEl === y.jae || d.branchEl === y.sik)
    .sort((a, b) => b.sc - a.sc).slice(0, 3);
  const jaeRole = p.roleOf(y.jae);
  return `<div class="cblock">
      <span class="ckicker">타고난 재물 그릇</span>
      <h4>${wt.name} — 재물 점수 ${p.wealthScore}점</h4>
      <p>${wt.desc} 원국에 재성 ${p.jaeCnt}개(정재 ${p.jeongCnt}·편재 ${p.pyeonCnt}), 식상 ${p.sikCnt}개, 비겁 ${p.biCnt}개가 반영됐어.</p>
      <div class="stat-grid">
        <div class="stat-card"><div class="sk">재물 그릇</div><div class="sv">${wt.name.split('(')[0]}</div><div class="sd">재물 점수 ${p.wealthScore} / 100</div></div>
        <div class="stat-card"><div class="sk">식상생재(食傷生財)</div><div class="sv">${p.sikCnt > 0 && p.jaeCnt > 0 ? '성립 · 재능이 돈이 된다' : '재능을 돈으로 바꾸는 연습이 필요'}</div><div class="sd">식상 ${p.sikCnt}개 · 재성 ${p.jaeCnt}개</div></div>
        <div class="stat-card"><div class="sk">재성의 역할</div><div class="sv">${jaeRole.name.split('(')[0]}</div><div class="sd">${elLabel(y.jae)} 기운</div></div>
        <div class="stat-card"><div class="sk">평생 재물 키워드</div><div class="sv">${EL_LIFE[y.yong].kw}</div><div class="sd">용신 ${elLabel(y.yong)} 기준</div></div>
      </div>
      <p>${STEM_LIFE[p.dStem].money}</p>
    </div>
    <div class="cblock">
      <span class="ckicker">돈이 모이는 구조</span>
      <h4>${TG_GROUP_LIFE[p.domGroup].kw} — 네 사주에서 가장 강한 기운</h4>
      <p>${TG_GROUP_LIFE[p.domGroup].money}</p>
      <p>${jaeRole.key === 'gi' || jaeRole.key === 'gu'
        ? `재성 ${elLabel(y.jae)}이 ${jaeRole.name}에 들어 있어 — 돈은 들어와도 몸과 마음을 혹사하거나, 남을 위해 쓰다 정작 내 몫이 남지 않기 쉬워. 수익의 일정 비율을 자동으로 묶어두는 장치가 꼭 필요해.`
        : `재성 ${elLabel(y.jae)}이 ${jaeRole.name}이라 돈이 들어오는 방향이 용신과 잘 맞아. 버는 대로 남는 자산으로 바꿔두면 재물이 오래 쌓여.`}</p>
      <p>평생 재물에 유리한 활동은 <b>${EL_LIFE[y.yong].industry}</b> 계열 — 용신 ${EL[y.yong]}의 결이 들어간 일에서 돈이 잘 모여.</p>
    </div>
    <div class="cblock">
      <span class="ckicker">돈 새는 구멍</span>
      <h4>이것만 막아도 재물이 남아</h4>
      <ul>${holes.map(h => `<li>${h}</li>`).join('')}</ul>
    </div>
    <div class="cblock">
      <span class="ckicker">투자·사업 vs 직장 — 어느 쪽이 맞나</span>
      <h4>${bv.verdict}</h4>
      <div class="stat-grid">
        <div class="stat-card"><div class="sk">사업·독립 적합도</div><div class="sv">${bv.biz}%</div><div class="sd">${bv.biz >= 58 ? '작게 검증 후 키우면 좋아' : (bv.biz >= 44 ? '부업·소규모 투자 수준이 안전' : '큰 빚을 내는 사업은 체질에 맞지 않아')}</div></div>
        <div class="stat-card"><div class="sk">직장·전문직 적합도</div><div class="sv">${bv.job}%</div><div class="sd">${bv.job >= 58 ? '조직·자격에서 승진과 안정이 와' : '직장은 발판으로 삼고 전문성을 키워'}</div></div>
      </div>
      <p>${bv.detail}</p>
    </div>
    <div class="cblock">
      <span class="ckicker">재물이 트이는 대운</span>
      <h4>${dwWealth.map(d => d.decade + '대').join(' · ')} — 돈이 움직이는 시기</h4>
      ${dwWealth.length ? dwWealth.map(d => `<div class="dw-card${d.grade.cls ? ' ' + d.grade.cls : ''}"><div class="dw-h"><b>${d.decade}대 · ${d.ageFrom}~${d.ageTo}세 · ${d.gz}</b><span class="tag ${d.grade.cls === 'great' ? 'gold' : ''}">${d.grade.label} · ${d.sc}점</span></div><p><b>${d.tg}</b> — ${TG_DW[d.tg]} 이 시기에 수입이 늘면 저축·실물 자산처럼 남는 곳으로 묶어둬.</p></div>`).join('') : '<p>재물 십성이 뚜렷한 대운은 드문 편이야. 용신 대운을 중심으로 꾸준히 모으는 쪽이 맞아.</p>'}
      <div class="quote">“돈은 네가 쫓는다고 잡히지 않아. 네 그릇이 커지면 돈이 먼저 와서 담겨. 6장에서 그릇의 크기와 새는 구멍을 다 보여줬어.” — 홍연</div>
    </div>`;
}

/* ============================================================
   14. 렌더 — 7장 (평생 직업운·천직·적성)
   ============================================================ */
function dwBrief(d){
  return `<b>${d.decade}대</b> (${d.ageFrom}~${d.ageTo}세 · ${d.gz} · ${d.tg} · ${d.sc}점 · ${d.grade.short})`;
}
function ch7Html(p){
  const y = p.yongInfo;
  const jt = jobTimings(p);
  const careers = uniq(EL_LIFE[y.yong].industry.split('·').concat(EL_LIFE[y.hui].industry.split('·')));
  const promo = jt.promo.slice(0, 2), jump = jt.jump.slice(0, 2), study = jt.study.slice(0, 2);
  return `<div class="cblock">
      <span class="ckicker">타고난 천직 — 십성과 용신으로 읽다</span>
      <h4>${TG_GROUP_LIFE[p.domGroup].kw} — ${p.domGroup} 기운이 가장 강한 사주</h4>
      <p>${TG_GROUP_LIFE[p.domGroup].work}</p>
      <p>일간 ${GAN[p.dStem]}(${STEM_LIFE[p.dStem].img})의 천직 방향은 <b>${STEM_LIFE[p.dStem].career}</b> 평생의 주제는 ${STEM_LIFE[p.dStem].theme}</p>
      <p>용신 ${elLabel(y.yong)}이 가리키는 분야는 <b>${EL_LIFE[y.yong].industry}</b>. 희신 ${elLabel(y.hui)}의 ${EL_LIFE[y.hui].industry} 계열도 함께 어울려.</p>
      <div class="pill-row">${careers.slice(0, 10).map(c => `<span class="tag gold">${c}</span>`).join('')}</div>
    </div>
    <div class="cblock">
      <span class="ckicker">잘 맞는 업종 &amp; 일하는 방식</span>
      <h4>${EL[y.yong]}(${EL_H[y.yong]})의 결이 들어간 일에서 이름이 남는다</h4>
      <ul>
        <li><b>1순위 분야</b> — ${EL_LIFE[y.yong].industry} (${EL_LIFE[y.yong].kw})</li>
        <li><b>보조 분야</b> — ${EL_LIFE[y.hui].industry} (${EL_LIFE[y.hui].kw})</li>
        <li><b>일하는 환경</b> — ${EL_LIFE[y.yong].place}</li>
        <li><b>평생 강점</b> — ${STEM_LIFE[p.dStem].strength}</li>
        <li><b>피하면 좋은 일</b> — ${EL_LIFE[y.gi].industry} 쪽은 기운이 맞지 않아 오래 버티기 어려워.</li>
      </ul>
    </div>
    <div class="cblock">
      <span class="ckicker">승진·이직·창업 타이밍</span>
      <h4>대운의 문이 열리는 때를 노려</h4>
      <div class="hbox"><div class="ht">승진·시험·직함에 좋은 대운</div><p>${promo.length ? promo.map(dwBrief).join(' / ') : dwBrief(p.best) + ' — 관성·인성 대운이 뚜렷하지 않지만 전성기를 활용해.'}<br>관성과 인성이 들어오는 구간이라 <b>조직에서 자리를 잡고, 시험·자격·계약에 도전하기 좋은 때</b>야.</p></div>
      <div class="hbox"><div class="ht">이직·창업·독립에 좋은 대운</div><p>${jump.length ? jump.map(dwBrief).join(' / ') : dwBrief(p.best)}<br>상관·편재·비겁의 기운이 들어와 <b>틀을 깨고 새 판을 벌이기 좋은 때</b>야. 다만 준비 없이 뛰어들지 말고, 직장을 다니며 검증한 뒤 움직여.</p></div>
      <div class="hbox"><div class="ht">배움·자격·연구에 좋은 대운</div><p>${study.length ? study.map(dwBrief).join(' / ') : dwBrief(p.best)}<br>인성·식신이 들어와 <b>배움과 자격이 밥그릇이 되는 때</b>야. 시험·대학원·자격증을 준비하기에 유리해.</p></div>
    </div>
    <div class="cblock">
      <span class="ckicker">직장 내 생존 전략</span>
      <h4>${TG_GROUP_LIFE[p.domGroup].kw}의 사람이 조직에서 오래 살아남는 법</h4>
      <p>${TG_GROUP_LIFE[p.domGroup].work} ${TG_GROUP_LIFE[p.domGroup].rel}</p>
      <p>가장 조심할 구간은 <b>${p.worst.decade}대(${p.worst.ageFrom}~${p.worst.ageTo}세)</b> — 이 시기에는 갑작스러운 이직·큰 빚·무리한 확장보다, 실력을 쌓고 자리를 지키는 쪽이 유리해.</p>
      <div class="quote">“잘 맞는 옷을 입어. 직업도 사람도. 7장에서 네 천직과 타이밍을 다 짚어줬어.” — 홍연</div>
    </div>`;
}

/* ============================================================
   15. 렌더 — 8장 (귀인운 & 인간관계)
   ============================================================ */
const BENEFACTOR = [
 { who:'스승·선배·기획자', line:'교육·출판·법무·기획 계열의 사람. 말보다 가르침으로 길을 열어주고, 내가 성장할 방향을 잡아줘.' },
 { who:'활발한 선배·영업·마케팅 사람', line:'말이 많은 모임의 중심에 있는 사람. 내 존재를 세상에 알려주는 기회를 만들어줘.' },
 { who:'든든한 가족·중개인·실무자', line:'부동산·회계·유통·복지 계열의 사람. 내가 흔들릴 때 중심을 잡아주는 기둥이야.' },
 { who:'원칙 있는 상사·전문직', line:'의료·법무·금융·기술 계열의 깐깐하지만 정확한 사람. 내 실력을 단단하게 다듬어줘.' },
 { who:'멀리서 오는 인연·지혜로운 어른', line:'유통·해외·미디어·상담 계열의 사람. 멀리서 온 조언이 결정적인 순간에 길을 열어줘.' }
];
function ch8Html(p){
  const y = p.yongInfo;
  const bf = BENEFACTOR[y.yong];
  const ceTxt = p.cePos.length
    ? `네 원국의 <b>${p.cePos.join(', ')}</b>에 천을귀인(天乙貴人)이 앉아 있어. 어려운 순간에 귀인이 나타나 길을 열어주는 타고난 복이 있어 — 사람을 함부로 대하지 않는 태도가 그 복을 계속 불러들여.`
    : `천을귀인이 원국에 직접 앉지는 않았지만, 용신 ${elLabel(y.yong)}이 귀인의 역할을 해. 내가 ${EL_LIFE[y.yong].kw}의 결을 가진 사람을 곁에 둘 때 운이 열려.`;
  const guList = [];
  if((p.tgCnt['상관'] || 0) >= 1) guList.push('상관이 있어 말로 구설을 사기 쉬워. 사실이어도 남의 약점은 굳이 말하지 않고, 감정이 올라올 때는 한 박자 늦춰 말해.');
  if(p.biCnt >= 2) guList.push('비겁이 강해 친구·동료와 돈 문제로 서운함이 쌓일 수 있어. 빌려주는 돈은 “안 돌아와도 괜찮은 돈”으로만, 동업은 반드시 계약서로.');
  if((p.tgCnt['편관'] || 0) >= 1) guList.push('편관이 있어 윗사람·조직과의 마찰이나 억울한 평가를 받기 쉬워. 감정으로 맞서기보다 기록과 결과로 보여줘.');
  if((p.tgCnt['겁재'] || 0) >= 1) guList.push('겁재가 있어 가까운 사람에게 배신감을 느낄 일이 생길 수 있어. 사람을 미리 의심하기보다, 기대를 계약과 말로 분명히 해.');
  if(!guList.length) guList.push('뚜렷한 구설·배신의 기운은 적어. 다만 오해를 사지 않도록 말을 아끼고, 내 속마음을 제때 표현하는 게 관계의 열쇠야.');
  return `<div class="cblock">
      <span class="ckicker">천을귀인 — 타고난 귀인복</span>
      <h4>${p.cePos.length ? '천을귀인을 품은 사주' : '용신이 귀인을 부르는 사주'}</h4>
      <p>${ceTxt}</p>
    </div>
    <div class="cblock">
      <span class="ckicker">나를 돕는 귀인의 특징</span>
      <h4>${elLabel(y.yong)}의 기운을 가진 사람 — ${bf.who}</h4>
      <p>${bf.line}</p>
      <p>귀인은 나보다 나이가 많거나, 다른 분야에서 이미 자리 잡은 사람일 가능성이 커. 내가 먼저 <b>${EL_LIFE[y.yong].kw}</b>의 태도로 다가갈 때 그 사람이 나를 알아봐.</p>
      <h4 style="margin-top:14px">귀인과 인연이 닿는 장소</h4>
      <p>${EL_LIFE[y.yong].place}, ${EL_LIFE[y.yong].industry.split('·').slice(0, 3).join('·')} 관련 모임·교육·현장에서 인연이 닿기 쉬워.</p>
    </div>
    <div class="cblock">
      <span class="ckicker">조심해야 할 구설·배신</span>
      <h4>인간관계에서 지켜야 할 선</h4>
      <ul>${guList.map(x => `<li>${x}</li>`).join('')}</ul>
      <div class="hbox"><div class="ht">주의가 필요한 대운</div><p>${p.dwList.filter(d => d.isWarn).map(d => `${d.decade}대(${d.ageFrom}~${d.ageTo}세 · ${d.gz})`).join(' · ')} — 이 구간에는 사람과의 다툼·소송·보증·금전 거래를 특히 조심하고, 큰 인간관계 변화는 서두르지 마.</p></div>
    </div>
    <div class="cblock">
      <span class="ckicker">인간관계 황금 지침</span>
      <h4>평생 지고 갈 네 가지</h4>
      <ul>
        <li><b>말의 온도</b> — ${STEM_LIFE[p.dStem].weak} 감정이 올라올수록 말을 반 박자 늦춰.</li>
        <li><b>경계의 선</b> — 돈과 감정은 섞지 않아. 빌려주는 돈, 동업, 보증은 종이에 적어.</li>
        <li><b>귀인을 알아보는 눈</b> — ${bf.who}을 가까이 두고, 그 사람의 조언을 귀담아 들어.</li>
        <li><b>베풂의 순서</b> — 내 몫을 지킨 뒤에 베풀어. 다 쏟고 나서 서운해하지 않으려면 순서를 지켜.</li>
      </ul>
      <div class="quote">“사람은 고쳐 쓰는 게 아니야. 네 곁에 두고 싶은 사람을 네 기준으로 골라. 8장의 귀인 특징을 기억해.” — 홍연</div>
    </div>`;
}

/* ============================================================
   16. 렌더 — 9장 (평생 연애·결혼·배우자궁)
   ============================================================ */
const SPOUSE_LOOK = [
 '키가 크거나 늘씬한 편, 눈매가 맑고 이마가 시원한 인상',
 '표정이 밝고 눈이 또렷하며 분위기가 화사한 인상',
 '둥글둥글하고 듬직한 인상, 피부가 따뜻해 보이는 얼굴',
 '피부가 희고 이목구비가 또렷한 편, 단정하고 깔끔한 인상',
 '눈빛이 깊고 조용한 분위기, 말할 때 지적인 인상'
];
function loveLine(d, p){
  const g = TG_GROUP[d.tg];
  let base;
  if(g === '관성') base = '인연·결혼 이야기가 오가는 시기 — 책임 있는 관계나 공식적인 만남이 움직여.';
  else if(g === '재성') base = '현실적인 만남·결혼·생활이 맞물리는 시기 — 안정된 인연이 들어오기 좋아.';
  else if(g === '식상') base = '설렘과 표현이 살아나는 시기 — 매력이 올라가고 데이트·고백이 잘 통하는 때.';
  else if(g === '인성') base = '보호와 이해가 오가는 시기 — 소개·집안 인연·따뜻한 관계가 깊어져.';
  else base = '친구 같은 인연이 오거나, 감정 경쟁·질투가 오르는 시기 — 내 사람을 먼저 믿어주는 게 중요해.';
  const good = d.rels.filter(x => ['육합','삼합'].indexOf(x.r.t) >= 0 && x.i === 2);
  const bad = d.rels.filter(x => x.i === 2 && ['충','형','해','파'].indexOf(x.r.t) >= 0);
  if(good.length) base += ' 배우자궁과 합이 들어 관계가 깊어지는 대운이야.';
  if(bad.length) base += ' 배우자궁과 부딪히는 기운이라 이동·변화·관계의 흔들림을 조심해.';
  return base;
}
function ch9Html(p){
  const s = p.s;
  const br = BRANCH_LIFE[p.dBranch];
  const spEl = spouseElement(p);
  const spCount = s.gender === 'M' ? p.jaeCnt : p.gwanCnt;
  const mw = marriageWindows(p);
  const flow = p.dwList.filter(d => d.ageTo >= 18 && d.ageFrom <= 65).map(d => {
    const cls = d.grade.cls ? ' ' + d.grade.cls : '';
    return `<div class="dw-card${cls}"><div class="dw-h"><b>${d.decade}대 · ${d.ageFrom}~${d.ageTo}세 · ${d.gz}</b><span class="tag ${d.grade.cls === 'great' ? 'gold' : (d.grade.cls === 'warn' ? 'hot' : '')}">${d.grade.label} · ${d.sc}점</span></div><p>${loveLine(d, p)}</p></div>`;
  }).join('');
  return `<div class="cblock">
      <span class="ckicker">배우자궁 — 일지(日支)가 말하는 인연</span>
      <h4>일지 ${ZHI[p.dBranch]}(${ZHI_H[p.dBranch]}) ${br.sub} — ${br.kw}</h4>
      <p>${br.spouse} ${br.social} ${br.tip}</p>
      <p>배우자성(配偶星)은 ${s.gender === 'M' ? '재성(財星)' : '관성(官星)'} — 네 사주에 <b>${spCount}개</b>가 보여. ${spCount === 0 ? '배우자성이 원국에 직접 보이진 않아 — 인연이 조금 늦게 오거나, 용신·일지의 기운을 가진 사람이 배우자로 와. 서두르지 않는 게 오히려 좋아.' : (spCount >= 3 ? '배우자성이 많아 인연의 문이 넓지만, 인연을 가려내는 눈이 더 중요해. 한 사람에게 마음을 정하는 연습이 필요해.' : '배우자성이 알맞게 자리해 인연이 한 번 깊어지면 오래가는 편이야.')}</p>
      <p>배우자는 <b>${EL_LIFE[spEl].trait}의 사람</b> — ${EL_LIFE[spEl].kw} 결이 있고, <b>${SPOUSE_LOOK[spEl]}</b>. ${EL_LIFE[spEl].industry.split('·').slice(0, 3).join('·')} 계열의 일과 인연이 깊어.</p>
    </div>
    <div class="cblock">
      <span class="ckicker">평생의 애정 흐름 — 대운으로 읽는 사랑</span>
      <h4>인연이 깊어지는 시기와 조심할 시기</h4>
      ${flow}
      <div class="quote">“한 번 울컥한 사랑 말고, 평생 갈 사람 이야기를 하자. 9장에서 그 사람의 결과 시기를 다 짚어줬어.” — 홍연</div>
    </div>
    <div class="cblock">
      <span class="ckicker">결혼 적기 &amp; 관계가 흔들리는 시기</span>
      <h4>${mw.good.slice(0, 2).map(d => d.decade + '대').join(' · ')} — 인연이 결실로 이어지기 좋은 때</h4>
      <div class="hbox"><div class="ht">결혼·약속에 좋은 대운</div><p>${mw.good.slice(0, 3).map(d => `<b>${d.decade}대(${d.ageFrom}~${d.ageTo}세 · ${d.gz} · ${d.sc}점 · ${d.tg})</b>`).join(' / ')} — 배우자궁과 합이 들어오거나 정관·정재·정인의 기운이 오는 시기야. 이때 만난 인연은 오래 갈 가능성이 커.</p></div>
      <div class="hbox"><div class="ht">관계가 흔들리기 쉬운 대운</div><p>${mw.caution.slice(0, 2).map(d => `<b>${d.decade}대(${d.ageFrom}~${d.ageTo}세 · ${d.gz})</b>`).join(' / ')} — 배우자궁과 충이 들어오거나 기운이 약한 시기야. 이때는 이별을 서두르지 말고, 대화와 거리의 조절로 관계를 다독여.</p></div>
      <div class="hbox"><div class="ht">오래 가는 관계를 만드는 한 가지</div><p>${BRANCH_LIFE[p.dBranch].tip} ${STEM_LIFE[p.dStem].love}</p></div>
    </div>`;
}

/* ============================================================
   17. 렌더 — 10장 (2027 정미년 12개월 월별 상세 운세)
   ============================================================ */
function monthDetailHtml(x, p){
  const tagLabel = x.tag === 'top' ? '좋은 달' : (x.tag === 'warn' ? '조심할 달' : '흐름의 달');
  const tagCls = x.tag === 'top' ? 'hot' : (x.tag === 'warn' ? '' : 'gold');
  return `<div class="md-head"><h4>${x.label}월 · ${GAN[x.ms]}${ZHI[x.mb]}월</h4>
      <div class="md-tags"><span class="tag ${tagCls}">${tagLabel}</span><span class="tag">${x.tg} ${SIPSIN_H[x.tg]}</span><span class="tag">${x.td.m}.${x.td.d} ${TERM_NAME[x.k]}~</span>${x.stemHap ? '<span class="tag hot">천간합</span>' : ''}${x.isDohwa ? '<span class="tag gold">도화지</span>' : ''}</div></div>
    <div class="md-row cal4"><span class="k">이달의 결</span><span class="v"><b>${x.r.t}(${x.r.m})</b> — ${x.calRel}</span></div>
    <div class="md-row cal4"><span class="k">재물</span><span class="v">${x.wealth}</span></div>
    <div class="md-row cal4"><span class="k">직장</span><span class="v">${x.work}</span></div>
    <div class="md-row cal4"><span class="k">연애·관계</span><span class="v">${x.love}</span></div>
    <div class="md-row cal4"><span class="k">건강</span><span class="v">${x.health}</span></div>`;
}

function ch10Html(p, cal){
  const topBoxes = cal.top.map(x =>
    `<div class="hbox"><div class="ht">좋은 달 · ${x.label}월 (${GAN[x.ms]}${ZHI[x.mb]}월 · ${x.td.m}.${x.td.d} ${TERM_NAME[x.k]}~ · ${x.sc}점)</div><p>${x.wealth} ${x.work}</p></div>`
  ).join('');
  const warnTxt = cal.warn.map(x => `${x.label}월(${GAN[x.ms]}${ZHI[x.mb]}월 · ${x.td.m}.${x.td.d} ${TERM_NAME[x.k]}~ · ${x.sc}점)`).join(' · ');
  const grid = cal.rows.map(x =>
    `<button class="m-cell${x.tag === 'top' ? ' top' : (x.tag === 'warn' ? ' warn' : '')}${x.k === state.selMonth ? ' on' : ''}" data-k="${x.k}" type="button"><span class="mc-m">${x.label}월</span><span class="mc-g">${GAN[x.ms]}${ZHI[x.mb]}</span></button>`
  ).join('');
  const sel = cal.rows.filter(x => x.k === state.selMonth)[0] || cal.rows[0];
  const conflictTxt = cal.rows.filter(x => ['충','형','파','해'].indexOf(x.r.t) >= 0).length
    ? cal.rows.filter(x => ['충','형','파','해'].indexOf(x.r.t) >= 0).map(x => `${x.label}월(${x.r.t})`).join(' · ') + ' — 이 달들은 말과 약속, 계약에 여유를 두세요.'
    : '일지와 직접 부딪히는 충·형·파·해의 달은 없어요. 한 해가 비교적 고르게 흐릅니다.';
  return `<div class="cblock">
      <span class="ckicker">2027 정미년(丁未) 세운 총평</span>
      <h4>세운 점수 ${p.seunScore}점 — ${p.yTG}(${SIPSIN_H[p.yTG]})의 해 · 일지와 ${p.yRel.t}(${p.yRel.m})</h4>
      <p>2027년은 정미년(丁未). 세운 천간 丁은 네 일간에게 <b>${p.yTG}(${SIPSIN_H[p.yTG]})</b>, 지지 未의 본기 己는 <b>${p.yBranchTG}</b>의 기운이야. 丁(火)은 ${p.yToneS.name}, 未(土)는 ${p.yToneB.name}이라 ${p.yToneS.s > 0 || p.yToneB.s > 0 ? '올해는 네 용신·희신의 기운이 함께 들어와 비교적 순한 흐름이야.' : (p.yToneS.s < 0 || p.yToneB.s < 0 ? '올해는 기신의 기운이 섞여 들어와 무리한 확장보다 내실을 다지는 쪽이 유리해.' : '올해는 무난한 흐름이야. 루틴을 지키면 안정적으로 가.')} 일지와는 <b>${p.yRel.t}</b> — ${p.yRel.d} ${p.yTG === '정관' ? '직함·계약·결혼처럼 공적인 자리가 움직이기 좋은 해야.' : (p.yTG === '정재' || p.yTG === '편재' ? '돈과 자산이 움직이는 해야. 수입이 늘면 남는 자산으로 묶어둬.' : (p.yTG === '식신' || p.yTG === '상관' ? '재능과 표현이 빛을 발하는 해야. 배운 것을 밖으로 꺼내 보여줘.' : (p.yTG === '정인' || p.yTG === '편인' ? '배움·자격·문서·귀인의 해야. 오래 남는 것에 투자하기 좋아.' : '경쟁과 독립의 기운이 오르는 해야. 동료와의 관계와 지출을 관리해.')))}</p>
    </div>
    <div class="cblock">
      <span class="ckicker">2027년 12개월 캘린더 — 절기 기준</span>
      <h4>달을 눌러 이달의 재물·직장·연애·건강을 확인해</h4>
      <p>2027년의 달력은 절기 기준으로 <b>2월(인월)</b>부터 시작해요. 12개월의 월간·월지가 네 일지 ${ZHI[p.s.dBranch]}(${ZHI_H[p.s.dBranch]})${JW(ZHI[p.s.dBranch])} 어떤 관계를 맺는지, 그리고 용신·기신의 기운이 어느 달에 들어오는지 모두 계산했어.</p>
      <div class="m-grid" id="mGrid">${grid}</div>
      <div class="m-detail" id="mDetail">${monthDetailHtml(sel, p)}</div>
      <div class="m-legend"><span><i style="background:var(--crim-soft);border:1px solid var(--crim2)"></i>좋은 달</span><span><i style="background:transparent;border:1px solid var(--gold)"></i>조심할 달</span></div>
    </div>
    <div class="cblock">
      <span class="ckicker">좋은 달 TOP 3 &amp; 조심할 달</span>
      <h4>${cal.top.map(x => x.label + '월').join(' · ')} — 2027년 기운이 가장 밝게 열리는 때</h4>
      ${topBoxes}
      <div class="hbox"><div class="ht">조심할 달</div><p><b>${warnTxt}</b> — 이 달들은 큰 계약·충동 결제·감정적인 결론을 하루 미루고, 몸과 마음의 속도를 낮추세요.</p></div>
      <p><b>일지와 부딪히는 달:</b> ${conflictTxt}</p>
      <div class="hbox"><div class="ht">2027년 한 줄 조언</div><p>좋은 달에는 미루던 일을 밀어붙이고, 조심할 달에는 지키는 데 집중하세요. 2027년의 세운 점수는 ${p.seunScore}점 — ${p.seunScore >= 70 ? '주도적으로 움직이면 원하는 것을 얻기 좋은 해예요.' : (p.seunScore >= 50 ? '무리하지 않고 꾸준히 가면 안정적으로 결실이 오는 해예요.' : '큰 승부보다 몸과 마음, 재정을 정비하며 다음 해를 준비하기 좋은 해예요.')}</p></div>
      <div class="quote">“해는 달마다 계절이 있듯, 달마다 결이 달라. 10장의 달력을 벽에 붙여두고 큰 결정은 좋은 달에 해.” — 홍연</div>
    </div>`;
}

function paintMonth(p){
  const cal = state.cal;
  const x = cal.rows.filter(r => r.k === state.selMonth)[0] || cal.rows[0];
  const grid = $('mGrid');
  if(grid){
    grid.querySelectorAll('.m-cell').forEach(b => { b.classList.toggle('on', Number(b.dataset.k) === x.k); });
  }
  const d = $('mDetail');
  if(d) d.innerHTML = monthDetailHtml(x, p);
}

/* ============================================================
   18. 렌더 — 11장 (타고난 건강 취약점과 평생 체질 관리)
   ============================================================ */
function ch11Html(p){
  const y = p.yongInfo;
  const lackEls = p.lack.length ? p.lack : [p.weakest];
  const overEls = p.over.length ? p.over : [p.strongest];
  const lackBoxes = lackEls.map(e => `<div class="hbox"><div class="ht">부족한 ${elLabel(e)} — ${EL_LIFE[e].organ}</div><p>${EL_LIFE[e].trait}이 비어 있으면 <b>${EL_LIFE[e].weakSign}</b>이 나타나기 쉬워. ${EL_LIFE[e].care}로 꾸준히 채워줘.</p></div>`).join('');
  const overBoxes = overEls.map(e => `<div class="hbox"><div class="ht">넘치는 ${elLabel(e)} — ${EL_LIFE[e].organ}</div><p>${EL_LIFE[e].trait}이 과하면 <b>${EL_LIFE[e].weakSign}</b> 쪽으로 치우치기 쉬워. ${EL_LIFE[e].care}로 풀어줘.</p></div>`).join('');
  const warnDws = p.dwList.slice().sort((a, b) => a.sc - b.sc).slice(0, 2);
  const habits = uniq([
    `${STEM_LIFE[p.dStem].health} — ${STEM_LIFE[p.dStem].img} 일간의 타고난 취약 부위야.`,
    ...lackEls.map(e => `${EL[e]} 부족 — ${EL_LIFE[e].weakSign}.`),
    ...overEls.map(e => `${EL[e]} 과다 — ${EL_LIFE[e].weakSign}.`),
    `수면 — ${EL_LIFE[y.yong].care}.`
  ]);
  return `<div class="cblock">
      <span class="ckicker">타고난 체질 — 일간과 오행으로 읽다</span>
      <h4>${STEM_LIFE[p.dStem].img} 일간 — ${STEM_LIFE[p.dStem].health}</h4>
      <p>사주는 병을 단정하지 않아. 다만 기운이 치우친 곳에 몸의 약한 장기가 따라온다는 식으로 읽어. 이 장은 의학적 진단이 아니라 <b>생활 습관의 나침반</b>으로만 써줘.</p>
      <p>${STEM_LIFE[p.dStem].health} 쪽이 타고난 약점이야. ${y.strong ? '기운이 넘쳐 과로·흥분으로 몸을 혹사하기 쉬우니, 일부러 쉬는 시간을 의식적으로 만들어야 해.' : '기운이 섬세해 무리하면 먼저 지치는 쪽이니, 잠과 식사를 규칙적으로 지키는 게 최고의 보약이야.'}</p>
    </div>
    <div class="cblock">
      <span class="ckicker">오행 불균형 — 주의 장기와 신호</span>
      <h4>${lackEls.map(e => EL[e]).join('·')}은 부족하고, ${overEls.map(e => EL[e]).join('·')}은 넘친다</h4>
      ${lackBoxes}
      ${overBoxes}
    </div>
    <div class="cblock">
      <span class="ckicker">평생 조심해야 할 습관</span>
      <h4>이 습관이 몸의 균형을 깬다</h4>
      <ul>${habits.map(h => `<li>${h}</li>`).join('')}</ul>
    </div>
    <div class="cblock">
      <span class="ckicker">대운 중 건강을 조심할 시기</span>
      <h4>${warnDws.map(d => d.decade + '대').join(' · ')} — 체력의 뿌리를 점검할 때</h4>
      ${warnDws.map(d => `<div class="dw-card warn"><div class="dw-h"><b>${d.decade}대 · ${d.ageFrom}~${d.ageTo}세 · ${d.gz}</b><span class="tag hot">${d.grade.label} · ${d.sc}점</span></div><p>${SIBI_NAME[d.sibiIdx]} — ${SIBI_LIFE[d.sibiIdx]} 이 시기에는 정기 검진을 빠뜨리지 말고, 무리한 일정·야근·과음을 줄여.</p></div>`).join('')}
    </div>
    <div class="cblock">
      <span class="ckicker">평생 체질 관리 루틴</span>
      <h4>용신 ${elLabel(y.yong)}을 채우는 일상 습관</h4>
      <ul>
        <li><b>음식</b> — ${EL_LIFE[y.yong].food}을 즐기고, ${EL_LIFE[y.gi].food.split('·')[0].trim()} 쪽은 과하지 않게.</li>
        <li><b>운동·생활</b> — ${EL_LIFE[y.yong].care}.</li>
        <li><b>환경</b> — ${EL_LIFE[y.yong].place}을 자주 쓰고, ${EL_LUCK[y.yong].act}을 습관으로.</li>
        <li><b>마음</b> — ${STEM_LIFE[p.dStem].weak} 이 부분이 몸으로 먼저 나타나니, 스트레스의 배출구를 하나 정해 둬.</li>
        <li><b>용신 장기</b> — 평생의 나침반인 ${elLabel(y.yong)}은 ${EL_LIFE[y.yong].organ}과 이어져 있어. 이 부위를 따뜻하게 하고 정기적으로 점검하면 전체 체력이 안정돼.</li>
      </ul>
      <div class="quote">“병은 갑자기 오지 않아. 네 사주가 미리 보내는 신호를 읽는 게 이 장의 전부야.” — 홍연</div>
      <p class="mini-note">※ 이 장은 사주 오행에 기반한 참고용 생활 지침이며, 의학적 진단이나 치료를 대신하지 않습니다. 증상이 있으면 의료기관에서 진료받으세요.</p>
    </div>`;
}

/* ============================================================
   19. 렌더 — 12장 (평생 개운법 총정리)
   ============================================================ */
function ch12Html(p){
  const y = p.yongInfo;
  const lY = EL_LUCK[y.yong], lH = EL_LUCK[y.hui], lG = EL_LUCK[y.gi];
  const creeds = [
    `<b>${EL[y.yong]}의 결을 매일 채워라</b> — ${lY.act}, ${EL_LIFE[y.yong].care}.`,
    `<b>행운의 색 ${lY.c} · 방위 ${lY.d} · 숫자 ${lY.n}</b> — 옷·소품·방향·날짜를 고를 때 이 결을 곁들이면 마음이 안정되고 기회가 따라와.`,
    `<b>${EL[y.gi]} 기운은 멀리</b> — ${elLabel(y.gi)}(${EL_LIFE[y.gi].kw}) 쪽으로 과하게 쏠리지 말고, ${lG.d} 쪽으로의 무리한 이동·투자·집착을 조심해.`,
    `<b>${STEM_LIFE[p.dStem].kw}</b> — ${STEM_LIFE[p.dStem].strength} 이 장점을 평생의 무기로 삼아.`,
    `<b>${p.best.decade}대를 중심에 두고 살아라</b> — ${p.best.ageFrom}~${p.best.ageTo}세 전성기에 가장 중요한 결정을 배치해.`,
    `<b>${p.worst.decade}대에는 지키는 데 집중</b> — ${p.worst.ageFrom}~${p.worst.ageTo}세 새로 벌이지 말고 건강·관계·자산을 다져.`,
    `<b>${BRANCH_LIFE[p.dBranch].tip}</b>`,
    `<b>베풂의 규칙</b> — 수입의 1~3%를 정해진 곳에 꾸준히 베풀면 재물의 흐름이 막히지 않아.`
  ];
  return `<div class="cblock">
      <span class="ckicker">평생 개운법 — 용신이 가리키는 방향</span>
      <h4>행운의 색 ${lY.c} · 방위 ${lY.d} · 숫자 ${lY.n}</h4>
      <div class="stat-grid">
        <div class="stat-card"><div class="sk">행운의 색</div><div class="sv">${lY.c}</div><div class="sd">희신 보조 색 — ${lH.c}</div></div>
        <div class="stat-card"><div class="sk">행운의 방위</div><div class="sv">${lY.d}</div><div class="sd">자리·침대 머리·공부 방향에 활용</div></div>
        <div class="stat-card"><div class="sk">행운의 숫자</div><div class="sv">${lY.n}</div><div class="sd">날짜·비밀번호·좌석 선택에 참고</div></div>
        <div class="stat-card"><div class="sk">용신의 기운</div><div class="sv">${elLabel(y.yong)}</div><div class="sd">${EL_LIFE[y.yong].kw}</div></div>
      </div>
      <div class="hbox"><div class="ht">일상 개운 행동 — 용신 ${EL[y.yong]}</div><p>${lY.act}. ${EL_LIFE[y.yong].care}. 이 세 가지를 한 달만 꾸준히 해보면 마음의 결이 달라지는 걸 느낄 거야.</p></div>
      <div class="hbox"><div class="ht">희신 ${elLabel(y.hui)} 보조 개운</div><p>${lH.act}. ${lH.c}, ${lH.d} 방위를 함께 활용하면 용신의 기운을 더 잘 도와.</p></div>
    </div>
    <div class="cblock">
      <span class="ckicker">직업·주거 환경 개운법</span>
      <h4>${EL_LIFE[y.yong].place} — ${EL_LIFE[y.yong].industry}</h4>
      <ul>
        <li><b>집·방</b> — ${EL_LIFE[y.yong].place}을 자주 쓰고, 집에서 ${EL_LIFE[y.yong].place.split('·')[0].trim()} 방향에 책상·쇼파를 두면 좋아.</li>
        <li><b>직업</b> — ${EL_LIFE[y.yong].industry} 계열에서 장기적인 흐름이 잘 잡혀.</li>
        <li><b>음식</b> — ${EL_LIFE[y.yong].food}을 꾸준히 챙겨 먹어.</li>
        <li><b>소품</b> — ${lY.c} 계열의 소품·식물·조명을 곁에 두면 기운이 머물러.</li>
      </ul>
    </div>
    <div class="cblock">
      <span class="ckicker">인생 행동 지침 8계명</span>
      <h4>평생 지고 갈 여덟 가지</h4>
      <ol class="creed-list">${creeds.map(c => `<li>${c}</li>`).join('')}</ol>
    </div>
    <div class="cblock">
      <span class="ckicker">피해야 할 기운</span>
      <h4>기신 ${elLabel(y.gi)} — ${EL_LIFE[y.gi].kw}</h4>
      <p>기신은 금지가 아니라 “과하면 독이 되는 것”이야. ${lG.c} 계열의 과한 소비·과시, ${lG.d} 쪽으로의 무리한 이동, ${EL_LIFE[y.gi].industry} 쪽으로의 충동적인 전환을 조심해. 기신의 기운은 ${EL_LIFE[y.gi].care}처럼 생활 속에서 흘려보내면 돼.</p>
      <div class="quote">“개운은 큰 비법이 아니야. 매일의 작은 선택을 네 용신 쪽으로 한 칸씩 옮기는 것. 12장을 다 읽었으니, 이제 네 평생을 네 손으로 펼쳐.” — 홍연</div>
      <p class="mini-note">※ 사주 풀이는 오락·자기성찰 목적의 콘텐츠이며, 미래를 단정하지 않습니다. 선택은 언제나 당신의 몫입니다.</p>
    </div>`;
}

/* ============================================================
   20. 렌더 — 2~12장 묶음 & 전체 결과
   ============================================================ */
function renderChaptersWrap(p){
  const unlocked = isUnlocked();
  const cal = state.cal;
  let html = '';
  html += chapterShell(2, 'CHAPTER 2 · 대운 타임라인', '전생애 대운 지도 —<br>10대~80대 운의 타임라인', unlocked ? ch2Html(p) : lockedBody(2), !unlocked);
  html += chapterShell(3, 'CHAPTER 3 · 초년·20대', '초년·20대 운세 —<br>타고난 환경, 학업·진로, 첫 사회생활', unlocked ? ch3Html(p) : lockedBody(3), !unlocked);
  html += chapterShell(4, 'CHAPTER 4 · 30~40대 황금기', '30~40대 황금기 운세 —<br>인생 최대 도약 시기와 기회', unlocked ? ch4Html(p) : lockedBody(4), !unlocked);
  html += chapterShell(5, 'CHAPTER 5 · 중년·말년', '50대 이후 중년·말년 운세 —<br>노후 안정, 자산 유지, 삶의 지혜', unlocked ? ch5Html(p) : lockedBody(5), !unlocked);
  html += chapterShell(6, 'CHAPTER 6 · 재물운', '평생 재물운 —<br>돈이 모이는 구조와 새는 구멍', unlocked ? ch6Html(p) : lockedBody(6), !unlocked);
  html += chapterShell(7, 'CHAPTER 7 · 직업운·천직', '평생 직업운·천직·적성 —<br>잘 맞는 업종과 승진·이직·창업 타이밍', unlocked ? ch7Html(p) : lockedBody(7), !unlocked);
  html += chapterShell(8, 'CHAPTER 8 · 귀인운 & 인간관계', '귀인운 &amp; 인간관계 —<br>나를 돕는 귀인과 구설·배신', unlocked ? ch8Html(p) : lockedBody(8), !unlocked);
  html += chapterShell(9, 'CHAPTER 9 · 연애·결혼·배우자궁', '평생 연애·결혼·배우자궁 —<br>상대의 성향과 결혼 적기', unlocked ? ch9Html(p) : lockedBody(9), !unlocked);
  html += chapterShell(10, 'CHAPTER 10 · 2027 월별 운세', '2027 정미년 12개월 —<br>재물·직장·연애·건강 월별 상세 운세', unlocked ? ch10Html(p, cal) : lockedBody(10), !unlocked);
  html += chapterShell(11, 'CHAPTER 11 · 건강과 체질', '타고난 건강 취약점과<br>평생 체질 관리', unlocked ? ch11Html(p) : lockedBody(11), !unlocked);
  html += chapterShell(12, 'CHAPTER 12 · 개운법 총정리', '평생 개운법 총정리 —<br>색·방위·숫자·환경·행동 지침', unlocked ? ch12Html(p) : lockedBody(12), !unlocked);
  if(!unlocked) html += unlockCtaHtml(p);
  $('chaptersWrap').innerHTML = html;

  if(unlocked){
    const grid = $('mGrid');
    if(grid){
      grid.querySelectorAll('.m-cell').forEach(btn => btn.addEventListener('click', () => {
        state.selMonth = Number(btn.dataset.k);
        paintMonth(state.p);
      }));
    }
  }
  bindPayTriggers();
}

function renderResult(scroll){
  if(!state.p) return;
  const p = state.p;
  $('resultSec').classList.remove('hide');
  renderHead(p);
  renderChart(p);
  renderUnlockNote();
  $('chapter1').innerHTML = chapter1Html(p);
  renderChaptersWrap(p);
  updateBottomBar();
  updateTopBtn();
  if(scroll){
    const el = $('resultSec');
    if(el && el.scrollIntoView) setTimeout(() => { try{ el.scrollIntoView({ behavior:'smooth', block:'start' }); }catch(e){} }, 60);
  }
}

/* ============================================================
   21. 결제 · 열람코드 모달
   ============================================================ */
function openPayModal(){
  renderPayModal();
  $('payMask').classList.add('on');
  $('payModal').classList.add('on');
  try{ document.body.classList.add('lock-scroll'); }catch(e){}
}
function closePay(){
  $('payMask').classList.remove('on');
  $('payModal').classList.remove('on');
  try{ document.body.classList.remove('lock-scroll'); }catch(e){}
}
function digitsOnly(s){ return String(s == null ? '' : s).replace(/[^0-9]/g, ''); }
function copyText(txt, okMsg){
  const ok = okMsg || '복사했어요';
  const fail = () => toast('길게 눌러 복사해 주세요');
  try{
    if(navigator && navigator.clipboard && navigator.clipboard.writeText){
      const p = navigator.clipboard.writeText(txt);
      toast(ok);
      if(p && p.catch) p.catch(fail);
      return;
    }
  }catch(e){}
  try{
    const ta = document.createElement('textarea');
    ta.value = txt; ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0';
    document.body.appendChild(ta);
    if(ta.select) ta.select();
    const copied = !!(document.execCommand && document.execCommand('copy'));
    document.body.removeChild(ta);
    if(copied){ toast(ok); return; }
  }catch(e){}
  fail();
}
function renderPayModal(){
  const cfg = PAYMENT_CONFIG;
  const lk = cfg.links || {};
  const bank = lk.bank || {};
  const dmUrl = lk.instagramDm || '';
  const accountCopy = digitsOnly(bank.account);
  const bankLine = `${esc(bank.bank)} · ${esc(bank.account)} · 예금주 ${esc(bank.holder)}`;

  if(isUnlocked()){
    $('payBody').innerHTML =
      `<div class="modal-item">
        <div class="mi-name">${esc(cfg.productName)}</div>
        <div class="mi-promo" style="margin-top:8px">열람코드 인증 완료 · 전체 12장이 열려 있어요</div>
      </div>
      <button class="btn primary" id="goUnlockedBtn" type="button" style="margin-top:14px">${state.p ? '2장부터 이어보기' : '생년월일 넣고 보기'}</button>`;
    const gu = $('goUnlockedBtn');
    if(gu) gu.addEventListener('click', () => {
      closePay();
      if(state.p) scrollToEl($('ch2'));
      else scrollToEl($('inputSec'));
    });
    return;
  }

  $('payBody').innerHTML =
    `<div class="modal-item">
      <div class="mi-name">${esc(cfg.productName)}</div>
      <div class="mi-price"><s>${won(cfg.originalPrice)}</s><span><strong>${won(cfg.price)}</strong><em>-${won(cfg.discount)}</em></span></div>
      <div class="mi-promo">${esc(cfg.promoLabel)} · ${esc(cfg.promoPeriod)}</div>
    </div>
    <div class="pay-steps">
      <div class="pay-step">
        <div class="ps-head"><span class="ps-num">STEP 1</span><span class="ps-title">복채 이체</span></div>
        <div class="bank-box">
          <div class="bank-line" id="bankLine">${bankLine}</div>
          <div class="bank-amount">${won(cfg.price)}</div>
        </div>
        <button class="btn gold pay-copy" id="bankCopyBtn" type="button" data-account="${esc(accountCopy)}">계좌번호 복사</button>
      </div>
      <div class="pay-step">
        <div class="ps-head"><span class="ps-num">STEP 2</span><span class="ps-title">입금 확인 요청</span></div>
        <p class="ps-desc">${won(cfg.price)} 이체 후 아래 인스타 DM으로 입금자명 또는 이체 완료 캡처를 보내주시면 열람코드를 바로 보내드려요.</p>
        <a class="pay-dm" id="igDmBtn" href="${esc(dmUrl)}" target="_blank" rel="noopener noreferrer">@somethingnews1110 인스타 DM 보내기</a>
      </div>
      <div class="pay-step">
        <div class="ps-head"><span class="ps-num">STEP 3</span><span class="ps-title">열람코드 입력</span></div>
        <p class="ps-desc">DM으로 받은 열람코드를 입력하면 전체 12장이 바로 열려요.</p>
        <div class="code-row">
          <input class="code-input" id="codeInput" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="열람코드 입력" aria-label="열람코드">
          <button class="btn primary code-btn" id="unlockBtn" type="button">전체 12장 열기</button>
        </div>
        <p class="code-err" id="codeErr" role="alert"></p>
      </div>
    </div>
    <p class="pay-note">입금 확인 후 받은 열람코드는 이 브라우저에 저장되어, 같은 기기에서는 다시 입력하지 않아도 돼요.</p>`;

  const bc = $('bankCopyBtn');
  if(bc) bc.addEventListener('click', () => copyText(bc.dataset.account || accountCopy, '계좌번호가 복사되었어요'));
  const ub = $('unlockBtn');
  if(ub) ub.addEventListener('click', submitUnlockCode);
  const ci = $('codeInput');
  if(ci && ci.addEventListener) ci.addEventListener('keydown', (e) => {
    if(e && (e.key === 'Enter' || e.keyCode === 13)){ if(e.preventDefault) e.preventDefault(); submitUnlockCode(); }
  });
}

function submitUnlockCode(){
  const inp = $('codeInput');
  const err = $('codeErr');
  const val = inp ? inp.value : '';
  if(checkUnlockCode(val)){
    if(err){ err.textContent = ''; err.classList.remove('on'); }
    state.unlock = { mode:'paid', at: new Date().toISOString().slice(0, 10), via:'code' };
    ss(LS.unlock, JSON.stringify(state.unlock));
    closePay();
    if(state.p) renderResult(false);
    updateBottomBar();
    toast('열람코드 확인 완료 — 전체 12장이 열렸어요');
    if(state.p) scrollToEl($('ch2'));
  } else {
    if(err){
      err.textContent = '코드가 맞지 않아요. @somethingnews1110 DM으로 받은 코드를 확인해 주세요.';
      err.classList.add('on');
    }
    try{ if(inp && inp.focus) inp.focus(); }catch(e){}
  }
}

function bindPayTriggers(){
  if(!document.querySelectorAll) return;
  const nodes = document.querySelectorAll('.js-pay');
  for(let i = 0; i < nodes.length; i++){
    const n = nodes[i];
    if(n.__payBound) continue;
    n.__payBound = true;
    n.addEventListener('click', (e) => { if(e && e.preventDefault) e.preventDefault(); openPayModal(); });
  }
}

/* ============================================================
   22. 하단 고정바 · 상단 버튼 · 토스트
   ============================================================ */
function updateBottomBar(){
  const unlocked = isUnlocked();
  const info = $('bbInfo');
  if(!state.p){
    $('bbOrig').textContent = '정가 ' + won(PAYMENT_CONFIG.originalPrice);
    $('bbMain').textContent = won(PAYMENT_CONFIG.price);
    $('bbSub').textContent = PAYMENT_CONFIG.promoLabel;
    $('bbBtn').textContent = '내 평생 사주 보기';
    $('bbBtn').classList.remove('gold');
    if(info) info.classList.remove('compact');
  } else if(!unlocked){
    $('bbOrig').textContent = '정가 ' + won(PAYMENT_CONFIG.originalPrice);
    $('bbMain').textContent = won(PAYMENT_CONFIG.price);
    $('bbSub').textContent = '1장 무료 열람 중 · ' + PAYMENT_CONFIG.promoLabel;
    $('bbBtn').textContent = '전체 12장 열기 · ' + won(PAYMENT_CONFIG.price);
    $('bbBtn').classList.remove('gold');
    if(info) info.classList.remove('compact');
  } else {
    $('bbOrig').textContent = '복채 확인 완료';
    $('bbMain').textContent = '전체 12장 열람 중';
    $('bbSub').textContent = '열람코드 인증 완료';
    $('bbBtn').textContent = '2장부터 이어보기';
    $('bbBtn').classList.add('gold');
    if(info) info.classList.add('compact');
  }
}
function updateTopBtn(){
  const b = $('topBtn');
  if(b) b.textContent = state.p ? '내 사주 수정' : '내 사주 보기';
}
function toast(msg){
  const t = $('toast'); if(!t) return;
  t.textContent = msg; t.classList.add('on');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('on'), 2200);
}
function scrollToEl(el){
  if(!el) return;
  try{ if(el.scrollIntoView) el.scrollIntoView({ behavior:'smooth', block:'start' }); }catch(e){}
}

/* ============================================================
   23. 폼 · 이벤트 · 초기화
   ============================================================ */
function readForm(){
  form.name = (($('fName') && $('fName').value) || '').trim();
  form.date = ($('fDate') && $('fDate').value) || '';
  form.time = ($('fTime') && $('fTime').value) || '12:00';
  form.noTime = !!($('fNoTime') && $('fNoTime').checked);
  const gEl = $('fGender') && $('fGender').querySelector('.on');
  form.gender = gEl ? gEl.dataset.v : (form.gender || 'F');
  const cEl = $('fCal') && $('fCal').querySelector('.on');
  form.cal = cEl ? cEl.dataset.v : (form.cal || 'solar');
  form.leap = !!($('fLeap') && $('fLeap').checked);
}
function persistForm(){
  ss(LS.name, form.name); ss(LS.date, form.date); ss(LS.time, form.time);
  ss(LS.noTime, form.noTime ? '1' : '0'); ss(LS.gender, form.gender);
  ss(LS.cal, form.cal); ss(LS.leap, form.leap ? '1' : '0');
}
function loadForm(){
  form.name = gs(LS.name, '');
  form.date = gs(LS.date, '');
  form.time = gs(LS.time, '12:00');
  form.noTime = gs(LS.noTime, '0') === '1';
  form.gender = gs(LS.gender, 'F');
  form.cal = gs(LS.cal, 'solar');
  form.leap = gs(LS.leap, '0') === '1';
}
function applyFormToUI(){
  if($('fName')) $('fName').value = form.name;
  if($('fDate')) $('fDate').value = form.date;
  if($('fTime')){ $('fTime').value = form.time; $('fTime').disabled = form.noTime; }
  if($('fNoTime')) $('fNoTime').checked = form.noTime;
  if($('fLeap')) $('fLeap').checked = form.leap;
  if($('fLeapWrap')) $('fLeapWrap').classList.toggle('hide', form.cal !== 'lunar');
  segSet($('fCal'), form.cal); segSet($('fGender'), form.gender);
}
function segSet(el, v){
  if(!el) return;
  el.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
}
function submitForm(scroll){
  readForm();
  if(!form.date){ toast('생년월일을 넣어줘'); try{ if($('fDate')) $('fDate').focus(); }catch(e){} return; }
  const res = computeReading(form);
  if(!res){ toast('그 날짜로는 계산할 수 없어요. 다시 확인해 주세요'); return; }
  persistForm();
  state.saju = res.saju; state.p = res.p; state.cal = res.cal;
  state.selMonth = res.cal.top[0] ? res.cal.top[0].k : 0;
  renderResult(scroll !== false);
  toast(isUnlocked() ? '평생 사주를 다시 풀었어요' : '1장 무료 풀이가 열렸어요');
}
function loadUnlock(){
  state.unlock = null;
  try{
    const raw = gs(LS.unlock, '');
    if(raw){ const u = JSON.parse(raw); if(u && u.mode === 'paid') state.unlock = u; }
  }catch(e){ state.unlock = null; }
}

function bindSeg(el, onPick){
  if(!el) return;
  el.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
    el.querySelectorAll('button').forEach(x => x.classList.remove('on'));
    b.classList.add('on');
    if(onPick) onPick(b.dataset.v);
  }));
}

function boot(){
  loadForm();
  loadUnlock();
  applyFormToUI();

  bindSeg($('fCal'), (v) => { if($('fLeapWrap')) $('fLeapWrap').classList.toggle('hide', v !== 'lunar'); });
  bindSeg($('fGender'));

  if($('fNoTime')) $('fNoTime').addEventListener('change', (e) => {
    if($('fTime')) $('fTime').disabled = e.target.checked;
  });

  if($('fSubmit')) $('fSubmit').addEventListener('click', () => submitForm(true));
  if($('sampleBtn')) $('sampleBtn').addEventListener('click', () => {
    form.name = '하린'; form.date = '1997-05-21'; form.time = '08:30'; form.noTime = false;
    form.gender = 'F'; form.cal = 'solar'; form.leap = false;
    applyFormToUI();
    submitForm(true);
  });

  const toInput = () => {
    scrollToEl($('inputSec'));
    if($('formTitle')) $('formTitle').textContent = state.p ? '정보를 바꿀래?' : '네 정보를 알려줘.';
    if($('formSub')) $('formSub').textContent = state.p ? '바꾸고 싶은 항목만 고치고 다시 풀어줘.' : '생년월일과 태어난 시간, 성별이면 충분해. 1장부터 바로 풀어줄게.';
    try{ if($('fDate') && !form.date && $('fDate').focus) $('fDate').focus({ preventScroll:true }); }catch(e){}
  };
  if($('hookCta')) $('hookCta').addEventListener('click', toInput);
  if($('topBtn')) $('topBtn').addEventListener('click', toInput);
  if($('heroUnlockBtn')) $('heroUnlockBtn').addEventListener('click', () => {
    if(state.p){ openPayModal(); }
    else { toInput(); toast('먼저 생년월일을 넣으면 1장을 무료로 보여줄게'); }
  });

  if($('bbBtn')) $('bbBtn').addEventListener('click', () => {
    if(!state.p){ toInput(); return; }
    if(!isUnlocked()){ openPayModal(); return; }
    scrollToEl($('ch2'));
  });

  if($('payMask')) $('payMask').addEventListener('click', closePay);
  if($('payClose')) $('payClose').addEventListener('click', closePay);

  if(typeof IntersectionObserver !== 'undefined'){
    try{
      const io = new IntersectionObserver((entries) => {
        entries.forEach(en => { if(en.isIntersecting){ en.target.classList.add('in'); io.unobserve(en.target); } });
      }, { rootMargin:'0px 0px -8% 0px' });
      document.querySelectorAll('.reveal').forEach(el => io.observe(el));
    }catch(e){}
  }

  bindPayTriggers();
  updateBottomBar();
  updateTopBtn();

  if(form.date){
    const res = computeReading(form);
    if(res){
      state.saju = res.saju; state.p = res.p; state.cal = res.cal;
      state.selMonth = res.cal.top[0] ? res.cal.top[0].k : 0;
      renderResult(false);
    }
  }
}

document.addEventListener('DOMContentLoaded', boot);
