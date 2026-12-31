// Hydrates any of the 450 Jalan Korea chapters (150 x 3 tracks) into rich Group A/B GrammarCards & SentenceItems.
import type { ImgKey } from '../images';
import { lookupStudioAudio } from './audioBank';
import { romanizeKorean } from './romanize';
import { shuffle } from './shuffle';
import type { Chapter, G, Word } from '../types';
import type { GrammarCard, MemeSymbol, SentenceItem } from '../types/quizEngine';

export interface HydratedChapterContent {
  grammarA: GrammarCard;
  grammarB: GrammarCard;
  wordsA: Word[];
  wordsB: Word[];
  sentencesA: SentenceItem[];
  sentencesB: SentenceItem[];
}

/** Maps common Korean / English meanings to intuitive visual emojis for vocab_picture cards. */
const EMOJI_RULES: [RegExp, string][] = [
  [/커피|coffee|kopi|카페|cafe|kafe|라떼|latte/i, '☕'],
  [/물|water|air|주스|juice|jus|차|tea|teh|음료|drink|minum/i, '🥤'],
  [/빵|bread|roti|케이크|cake|kue|간식|snack|과자/i, '🥐'],
  [/밥|rice|nasi|비빔밥|음식|food|makan|식당|restoran|restaurant|김치|국|라면/i, '🍚'],
  [/고기|meat|daging|불고기|삼겹살|치킨|chicken/i, '🍖'],
  [/과일|fruit|buah|사과|apple|바나나|딸기|오이|채소/i, '🍎'],
  [/집|house|home|rumah|방|room|kamar|기숙사|dorm|asrama|호텔|hotel/i, '🏠'],
  [/학교|school|sekolah|학생|student|pelajar|교실|선생님|teacher|guru|공부|study|belajar|책|book|buku/i, '📚'],
  [/회사|office|kantor|공장|factory|pabrik|일|work|kerja|창고|warehouse/i, '🏢'],
  [/병원|hospital|klinik|약|medicine|obat|의사|doctor|dokter|건강|health|아프|sick|sakit/i, '🏥'],
  [/버스|bus|지하철|subway|kereta|택시|taxi|taksi|차|car|mobil|비행기|plane|공항|airport/i, '🚇'],
  [/시간|time|waktu|시계|clock|오늘|today|내일|tomorrow|어제|yesterday|아침|점심|저녁|밤/i, '⏰'],
  [/돈|money|uang|가격|price|harga|원|비싸|expensive|싸|cheap|계산|pay|bayar|쇼핑|shop|belanja/i, '💳'],
  [/사람|person|orang|친구|friend|teman|가족|family|keluarga|엄마|아빠|이름|name|nama/i, '🧑‍🤝‍🧑'],
  [/한국|korea|나라|country|negara|서울|seoul|여행|travel|wisata|지도|map|길|road|jalan/i, '🇰🇷'],
  [/날씨|weather|cuaca|비|rain|hujan|눈|snow|바람|wind|덥|hot|panas|춥|cold|dingin/i, '🌤️'],
  [/전화|phone|telepon|핸드폰|메시지|message|pesan|문자|연락|contact/i, '📱'],
  [/사랑|love|cinta|좋아|like|suka|행복|happy|senang|기쁘|웃|smile/i, '💛'],
  [/슬프|sad|sedih|화나|angry|marah|피곤|tired|lelah|힘들|hard|sulit|걱정|worry/i, '😥'],
  [/안전|safety|헬멧|helmet|장갑|gloves|위험|danger|bahaya|주의|warning|금지/i, '⛑️'],
  [/감사|thank|terima kasih|안녕|hello|halo|미안|sorry|maaf|죄송/i, '🙏'],
  [/사진|photo|foto|카메라|영화|movie|film|노래|song|lagu|음악|music/i, '🎬'],
  [/운동|exercise|olahraga|걷|walk|달리|run|수영|swim/i, '🏃'],
  [/자다|sleep|tidur|쉬|rest|istirahat|일어나|wake/i, '😴'],
  [/옷|clothes|baju|신발|shoes|가방|bag|tas|모자|hat/i, '👕'],
  [/강아지|dog|고양이|cat|호랑이|tiger|동물|animal/i, '🐯'],
  [/하나|둘|셋|넷|다섯|숫자|number|angka|일|이|삼/i, '🔢'],
];

const FALLBACK_EMOJIS = ['✨', '💬', '🌟', '🎯', '📝', '🎒', '🌈', '💡', '🧭', '🎈'];

export function getWordEmoji(word: Word, idx = 0): string {
  const hay = `${word.ko} ${word.m.en} ${word.m.id}`;
  for (const [re, emoji] of EMOJI_RULES) {
    if (re.test(hay)) return emoji;
  }
  return FALLBACK_EMOJIS[idx % FALLBACK_EMOJIS.length];
}

export function normalizeSentence(s: string): string {
  return s
    .trim()
    .normalize('NFC')
    .replace(/[.?!,~…"'“”‘’]+/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/** Splits a Korean sentence into 2–6 clean word/phrase blocks for block assembly & blank filling. */
export function tokenizeKoreanSentence(ko: string): string[] {
  const clean = ko.trim().replace(/\s+/g, ' ');
  const raw = clean.split(' ').filter(Boolean);
  if (raw.length <= 6) return raw;
  const grouped: string[] = [];
  for (let i = 0; i < raw.length; i += 2) {
    grouped.push(raw[i + 1] ? `${raw[i]} ${raw[i + 1]}` : raw[i]);
  }
  return grouped;
}

/**
 * Generates natural Korean alternative answers (`acceptedAnswers`) to reflect flexible Korean word order:
 * - Swapping adjacent topic/subject/adverbial/object chunks before the final predicate
 * - Optional dropped leading pronoun (`저는`, `나는`, `우리는`)
 */
export function generateAcceptedAnswers(ko: string, blocks: string[]): string[] {
  const canonicalNorm = normalizeSentence(ko);
  const out: string[] = [];
  const add = (candidate: string) => {
    const trimmed = candidate.trim();
    if (!trimmed) return;
    const norm = normalizeSentence(trimmed);
    if (!norm || norm === canonicalNorm) return;
    if (!out.some((x) => normalizeSentence(x) === norm)) out.push(trimmed);
  };

  // 1. Pre-predicate word order flexibility in Korean (e.g. "저는 오늘 커피를 마셔요" <-> "오늘 저는 커피를 마셔요")
  if (blocks.length >= 3) {
    const headSwapped = [blocks[1], blocks[0], ...blocks.slice(2)].join(' ');
    const p0 = blocks[0];
    const p1 = blocks[1];
    const isMovable = (tok: string) =>
      /(은|는|이|가|을|를|에|에서|으로|로|도|하고|와|과)$/.test(tok.replace(/[.,?!]+$/, '')) ||
      /^(오늘|내일|어제|지금|매일|항상|자주|정말|아주|조금|여기|저기|거기|보통|먼저|같이|함께)$/.test(tok.replace(/[.,?!]+$/, ''));
    if (isMovable(p0) && isMovable(p1)) {
      add(headSwapped);
    }
  }

  // 2. If 4+ blocks, swapping blocks[1] and blocks[2] when both are pre-predicate modifiers
  if (blocks.length >= 4) {
    const midSwapped = [blocks[0], blocks[2], blocks[1], ...blocks.slice(3)].join(' ');
    const isMod = (tok: string) =>
      /(에|에서|으로|로|을|를|하고|와|과|도)$/.test(tok.replace(/[.,?!]+$/, '')) ||
      /^(오늘|내일|어제|지금|매일|정말|아주|조금|같이|함께|먼저|잘|많이)$/.test(tok.replace(/[.,?!]+$/, ''));
    if (isMod(blocks[1]) && isMod(blocks[2])) {
      add(midSwapped);
    }
  }

  // 3. Natural pro-drop (omitting leading 저는 / 나는 / 우리는 when 3+ blocks)
  if (blocks.length >= 3 && /^(저는|나는|우리는|여기는)$/.test(blocks[0])) {
    add(blocks.slice(1).join(' '));
  }

  return out;
}

export interface MemeSceneMatch {
  assetKey: ImgKey;
  symbol: MemeSymbol;
  caption: G;
  score: number;
}

const NEGATION_KO_RE =
  /(없어요|없어|없습니다|없는데|아니에요|아니야|아닙니다|(?:^|[\s,])안\s|(?:^|[\s,])못\s|하지\s*마|안\s*돼|안\s*됩니다|말고|싫어)/;
const NEGATION_EN_RE = /\b(don't|doesn't|didn't|not|never|no money|cannot|can't|dislike)\b/;
const NEGATION_ID_RE = /\b(bukan|tidak|jangan|belum|tanpa)\b/;
const POLITE_NON_NEG_RE =
  /(천만에요|별거 아니에요|괜찮아요|you're welcome|not at all|don't worry|sama-sama|tidak apa-apa)/i;

const POSITIVE_MORE_KO_RE = /(더\s|좋아|맛있|최고|많이|빨리|보다)/;
const POSITIVE_MORE_EN_RE = /\b(better|more|bigger|love|best|delicious|yummy)\b/;
const POSITIVE_MORE_ID_RE = /\b(lebih|suka|enak|bagus)\b/;

const LESS_SMALL_KO_RE = /(작|조금|적|덜|싸|가볍|짧)/;
const LESS_SMALL_EN_RE = /\b(less|small|little|cheap|short)\b/;
const LESS_SMALL_ID_RE = /\b(sedikit|kecil|murah)\b/;

/**
 * Strictly matches a Korean sentence to what the 3D clay animal meme image ACTUALLY depicts.
 * - Avoids Indonesian polysemy traps (`buku` in `buku tabungan`, `pesan` in `mau pesan apa`,
 *   `kantor` in `kantor pos`/`kantor imigrasi`, `berapa` in `berapa orang`, `belajar` in `belajar menyetir`).
 * - Fixes Korean/English substring & grammar false positives (`동안 ` vs `안 `, `배가` in `택배가`/`선배가`,
 *   bare `\bbroke\b` in `"A fire broke out."`, bare `\bbook\b` in `"book online"`, statements containing `when`/`how`).
 * - Concrete visual scenes (score 5/4) precede generic moods/questions/negations (score 3).
 * - Unmatched neutral statements return score 1 (`meme_talking_chat`) and are filtered out by `quizEngine.ts`.
 */
export function matchMemeScene(ko: string, en: string, idText = ''): MemeSceneMatch {
  const koText = ko.trim();
  const enLower = en.toLowerCase();
  const idLower = idText.toLowerCase();
  const hay = `${koText} ${enLower} ${idLower}`;

  const isNeg =
    NEGATION_KO_RE.test(koText) || NEGATION_EN_RE.test(enLower) || NEGATION_ID_RE.test(idLower);
  const isQ =
    koText.endsWith('?') ||
    en.trim().endsWith('?') ||
    idText.trim().endsWith('?') ||
    /(까요|나요|습니까|입니까)\s*$/.test(koText);
  const isMore =
    POSITIVE_MORE_KO_RE.test(koText) ||
    POSITIVE_MORE_EN_RE.test(enLower) ||
    POSITIVE_MORE_ID_RE.test(idLower);
  const isLess =
    LESS_SMALL_KO_RE.test(koText) ||
    LESS_SMALL_EN_RE.test(enLower) ||
    LESS_SMALL_ID_RE.test(idLower);

  // 1. Coffee / Café / Latte / Americano / Espresso / Beans ONLY (score 5)
  if (
    /(커피|아메리카노|라떼|카페|에스프레소|원두)/.test(koText) ||
    /\b(coffee|cafe|café|latte|americano|espresso|cappuccino)\b/.test(enLower)
  ) {
    return {
      assetKey: 'meme_tiger_coffee',
      symbol: isNeg ? '≠' : isMore ? '>' : '=',
      caption: { id: 'Kopi & Kafe', en: 'Coffee & Café' },
      score: 5,
    };
  }

  // 2. Empty Wallet / No Money / Too Expensive ONLY (score 5) — checked before meme_bank_money!
  //    NEVER match bare `\bbroke\b` (which falsely matched "A fire broke out.").
  if (
    /(돈이\s*없|돈\s*없|돈이\s*부족|지갑이\s*비|지갑을\s*잃|비싸|비쌉|비싸요|비싼|너무\s*비)/.test(koText) ||
    /\b(no money|don't have (any )?money|out of money|i'm broke|am broke|empty wallet|lost my wallet|too expensive|expensive|pricey)\b/.test(enLower)
  ) {
    return {
      assetKey: 'meme_tiger_broke',
      symbol: isNeg ? '≠' : '>',
      caption: { id: 'Mahal / Dompet kosong', en: 'Expensive / Broke' },
      score: 5,
    };
  }

  // 3. Bank / Bankbook / Remittance / Account / Card / Cash / Salary (score 5)
  //    Word-boundary `출금`/`입금` so `출입금지` ("no entry") never matches `입금`.
  if (
    /(은행|통장|계좌|송금|환전|돈을\s*보내|돈을\s*찾|현금|신용카드|체크카드|카드[로가을]?\s*(?:결제|계산|써|쓰|내)|월급|급여|수수료|(?:^|[\s,])출금|(?:^|[\s,])입금|대출)/.test(koText) ||
    /\b(bank|bankbook|bank account|remittance|send money|wire money|currency exchange|exchange money|atm|salary|paycheck|cash|credit card)\b/.test(enLower)
  ) {
    return {
      assetKey: 'meme_bank_money',
      symbol: isNeg ? '≠' : isQ ? '?' : '=',
      caption: { id: 'Bank & Keuangan', en: 'Bank & Money' },
      score: 5,
    };
  }

  // 4. Hospital / Clinic / Pharmacy / Doctor / Sick / Fever / Pain (score 5)
  //    NEVER match bare `배가` or `열이` (which matched `택배가`, `선배가`).
  if (
    !/재방문\s*의사/.test(koText) &&
    (
      /(병원|약국|(?:^|[\s,])의사(?!\s*(?:소통|결정|표현|전달|를\s*표|\d))|진료|내과|치과|응급실|구급차|감기|두통|복통|처방|치료|주사|아파(?!트)|아프|(?:^|[\s,])머리가\s*(?:아|지끈|어지)|(?:^|[\s,])배가\s*(?:아|탈)|(?:^|[\s,])목이\s*(?:아|부)|(?:^|[\s,])열이\s*(?:나|많|높)|(?:^|[\s,])약[을이가]?\s*(?:먹|드|사|받|짓))/.test(koText) ||
      /\b(hospital|clinic|doctor|pharmacy|medicine|prescription|fever|headache|stomachache|cough|coughing|sick|hurts?)\b/.test(enLower)
    )
  ) {
    return {
      assetKey: 'meme_hospital_doctor',
      symbol: isNeg ? '≠' : isQ ? '?' : '=',
      caption: { id: 'Klinik & Kesehatan', en: 'Clinic & Health' },
      score: 5,
    };
  }

  // 5. Rain / Umbrella / Raincoat / Typhoon / Monsoon / Drizzle ONLY (score 5)
  //    Image depicts yellow raincoat + clear umbrella + rain clouds + puddle.
  //    Word-boundary `비가`/`비를` so `참가비가`, `준비가`, `관리비를`, `설비를` never match!
  if (
    /(?:^|[\s,])(?:비가|비를|비\s*오|비\s*와|비\s*내|빗소리|우산|장마|태풍|소나기|우비)/.test(koText) ||
    /\b(rain|raining|rainy|umbrella|raincoat|typhoon|monsoon|drizzle|downpour)\b/.test(enLower)
  ) {
    return {
      assetKey: 'meme_weather_rain',
      symbol: isQ ? '?' : '=',
      caption: { id: 'Hujan & Payung', en: 'Rain & Umbrella' },
      score: 5,
    };
  }

  // 6. Factory / Safety Helmet / Protective Gear / Tools / Warehouse Boxes (score 5)
  //    Explicitly exclude post office, immigration, and bank; NEVER match bare `office` or `kantor`.
  if (
    !/(우체국|출입국|사무소|은행)/.test(koText) &&
    !/\b(post office|immigration|bank)\b/.test(enLower) &&
    (
      /(공장|안전모|안전화|보호구|장갑|기계|전원|창고|상자|작업|반장님|사장님|회사|출근|퇴근|야근|근무|산업\s*재해|안전\s*교육|헬멧|용접|불량품|지게차)/.test(koText) ||
      /\b(factory|helmet|safety vest|work gloves|machine|machinery|warehouse|workplace|foreman|safety gear|welding|forklift|overtime|defective)\b/.test(enLower)
    )
  ) {
    return {
      assetKey: 'meme_work_factory',
      symbol: isNeg ? '≠' : isQ ? '?' : '=',
      caption: { id: 'Kerja & Keselamatan', en: 'Work & Safety' },
      score: 5,
    };
  }

  // 7. Study / School / Classroom / Books / Exam / Korean Class (score 5)
  //    Image depicts tiger with glasses at a school desk writing in a notebook with books & chalkboard.
  //    Explicitly exclude bankbook, reservation, driving, taekwondo, swimming, cooking; NEVER match bare `book`/`buku`/`belajar`.
  if (
    !/(통장|예약|운전|태권도|수영|요리)/.test(koText) &&
    !/\b(bankbook|reserve|reservation|driving|drive|taekwondo|swimming|cook|cooking)\b/.test(enLower) &&
    (
      /(공부|학교|학생|선생님|교실|도서관|시험|숙제|수업|학원|칠판|연필|공책|교과서|단어|문법|발음|한국어[를을이가은는]?\s*(?:공부|배우|배워|수업|읽|쓰|잘|어려|재미)|(?:^|[\s,])책[을이가은는도]?\s*(?:읽|보|사|있|없|넣|빌리|많|다섯|권))/.test(koText) ||
      /\b(study|studying|school|student|teacher|classroom|library|exam|homework|textbook|notebook|korean class|read a book|reading a book|books)\b/.test(enLower)
    )
  ) {
    return {
      assetKey: 'meme_study_school',
      symbol: isQ ? '?' : '=',
      caption: { id: 'Belajar & Sekolah', en: 'Study & School' },
      score: 5,
    };
  }

  // 8. Korean Food / Meals / Eating / Restaurant / Delicious / Hungry / Spicy (score 5)
  if (
    /(비빔밥|불고기|김치|라면|삼겹살|치킨|떡볶이|호떡|식당|음식|(?:^|[\s,])밥[을이가은는도]?(?:\s|$|[.,?!])|먹[어고다었으]|드시|맛있|맛없|배고|점심|저녁|아침\s*식사|식사|반찬|요리|매워|맵다|달아요|짜요)/.test(koText) ||
    /\b(food|eat|eating|ate|meal|delicious|tasty|yummy|hungry|restaurant|lunch|dinner|breakfast|bibimbap|bulgogi|kimchi|ramen|spicy)\b/.test(enLower)
  ) {
    return {
      assetKey: 'meme_puppy_food',
      symbol: isNeg ? '≠' : isMore ? '>' : '=',
      caption: { id: 'Makanan & Makan', en: 'Food & Eating' },
      score: 5,
    };
  }

  // 9. Shopping / Store / Market / Fruit / Bag (score 5)
  //    Image depicts tiger with blue shopping bag & apples/bananas/oranges at a market stall.
  //    Exclude `몇 분이세요` and apology `사과` ("apologize"); NEVER match bare `berapa`.
  if (
    !/몇\s*분이세요/.test(koText) &&
    !/\bapolog/i.test(enLower) &&
    (
      /(얼마예요|얼마입니까|깎아|할인|가게|시장|마트|슈퍼|쇼핑|(?:^|[\s,])사과(?!하|했|해|의|를\s*하|드|합)|바나나|귤|오렌지|과일|봉지|천\s*원|만\s*원|백\s*원|(?:사과|바나나|귤|과일|옷|신발|가방|물건).{0,10}(?:사요|샀어요|살\s*거|사고|사려고))/.test(koText) ||
      /\b(how much is|discount|grocery|supermarket|shopping|fruit|apple|apples|banana|bananas|tangerine|orange|oranges|shop|store|market)\b/.test(enLower)
    )
  ) {
    return {
      assetKey: 'meme_shopping_store',
      symbol: isQ ? '?' : isLess ? '<' : '=',
      caption: { id: 'Belanja & Toko', en: 'Shopping & Store' },
      score: 5,
    };
  }

  // 10. Transit / Bus / Subway / Taxi / Airport / Train / Bus Stop / Travel (score 5)
  if (
    /(버스|지하철|택시|공항|비행기|기차|정류장|호선|갈아타|교통카드|여행|관광|서울역|강남역|시청역|(?:^|[\s,])역(?:이|에|에서)|(?:버스|지하철|택시|기차).{0,10}(?:타|내려|내리))/.test(koText) ||
    /\b(bus|bus stop|subway|taxi|airport|airplane|plane|train|station|transfer|commute|travel|trip)\b/.test(enLower)
  ) {
    return {
      assetKey: 'meme_puppy_travel',
      symbol: '>',
      caption: { id: 'Berangkat / Perjalanan', en: 'Transit & Travel' },
      score: 5,
    };
  }

  // 11. Phone / Call / Text / KakaoTalk / Clock / Time / Schedule / Calendar / Appointment (score 5)
  //     NEVER match bare `번호`, `number`, `nomor`, or `pesan`.
  if (
    /(전화|핸드폰|휴대폰|스마트폰|문자|카톡|메시지|연락|통화|전화번호|몇\s*시|시계|약속|일정(?!\s*(?:기준|수준|비율|범위|기간|금액)|하|한|할|함|합|했|해|히)|달력|알람|(?:한|두|세|네|다섯|여섯|일곱|여덟|아홉|열|열한|열두|\d+)\s*시(?:에|예요|이에요|반|\s*\d+분))/.test(koText) ||
    /\b(phone|cellphone|smartphone|call me|calling|text message|kakaotalk|what time|clock|appointment|schedule|calendar|o'clock)\b/.test(enLower)
  ) {
    return {
      assetKey: 'meme_phone_time',
      symbol: isQ ? '?' : '=',
      caption: { id: 'Telepon & Waktu', en: 'Phone & Time' },
      score: 5,
    };
  }

  // 12. Hobbies & Media: K-Drama / Movies / Music / Songs / Concert / TV / Popcorn ONLY (score 5)
  //     Image depicts tiger & headphone-puppy on couch with popcorn, TV, and music notes.
  //     NEVER match `등산`, `운동`, `축구`, `주말`.
  if (
    /(드라마|영화|노래|음악|콘서트|공연|가수|케이팝|라디오|유튜브|텔레비전|티비|팝콘|기타|피아노)/.test(koText) ||
    /\b(drama|dramas|k-?drama|movie|movies|film|song|songs|sing|singing|music|concert|tv|television|popcorn|cinema|k-?pop)\b/.test(enLower)
  ) {
    return {
      assetKey: 'meme_hobby_media',
      symbol: isMore ? '>' : '=',
      caption: { id: 'Film & Musik', en: 'Movies & Music' },
      score: 5,
    };
  }

  // 13. Sleepy / Tired / Sleeping / Overslept / Fatigue (score 4) — exclude `재우다`
  if (
    !/재우/.test(koText) &&
    (
      /(피곤|졸려|졸리|자요|자고\s*싶|잤어요|잠이|잠을|잠들|늦잠|쉬고\s*싶|피로)/.test(koText) ||
      /\b(sleepy|asleep|falling asleep|go to sleep|go to bed|tired|exhausted|fatigue|nap|overslept)\b/.test(enLower)
    )
  ) {
    return {
      assetKey: 'meme_cat_sleepy',
      symbol: isLess ? '<' : '=',
      caption: { id: 'Lelah / Mengantuk', en: 'Tired / Sleepy' },
      score: 4,
    };
  }

  // 14. Not sure / Don't know / Puzzled (score 3)
  if (
    /(모르겠|잘\s*몰라|모르는데|글쎄요)/.test(koText) ||
    /\b(don't know|not sure|no idea|confused)\b/.test(enLower)
  ) {
    return {
      assetKey: 'meme_tiger_confused',
      symbol: '?',
      caption: { id: 'Kurang tahu / Bingung (?)', en: 'Not sure / Puzzled (?)' },
      score: 3,
    };
  }

  // 15. Genuine negation / refusal (score 3) — exclude polite set phrases
  if (isNeg && !POLITE_NON_NEG_RE.test(hay)) {
    return {
      assetKey: 'meme_cat_nope',
      symbol: '≠',
      caption: { id: 'Bukan / Tidak (≠)', en: 'Nope! / Not (≠)' },
      score: 3,
    };
  }

  // 16. Actual questions ONLY (score 3)
  if (isQ) {
    const isAskingSomeone =
      /(씨|어디|가요|가세요|와요|오세요|누구|만나|언제|같이|뭐\s*해)/.test(koText) ||
      /\b(where are you|where is|who is|when are|what are you doing|are you going)\b/.test(enLower);
    if (isAskingSomeone) {
      return {
        assetKey: 'meme_asking_friend',
        symbol: '?',
        caption: { id: 'Bertanya pada teman (?)', en: 'Asking a friend (?)' },
        score: 3,
      };
    }
    return {
      assetKey: 'meme_tiger_confused',
      symbol: '?',
      caption: { id: 'Penasaran / Bertanya (?)', en: 'Curious / Asking (?)' },
      score: 3,
    };
  }

  // 17. Warm greetings, thanks, love, happiness, congrats (score 3)
  if (
    /(안녕하|반가|반갑|감사|고마|축하|환영|어서\s*오세요|좋아해요|사랑해|행복|기뻐|기쁘)/.test(koText) ||
    /\b(hello|nice to meet|thank you|thanks|happy|love|welcome|congrats|congratulations)\b/.test(enLower)
  ) {
    return {
      assetKey: 'meme_puppy_happy',
      symbol: isMore ? '>' : '=',
      caption: { id: 'Senang / Salam / Suka', en: 'Happy / Greeting!' },
      score: 3,
    };
  }

  // Fallback: neutral statement (score 1 — filtered out by quizEngine quality gate so unrelated memes never show)
  return {
    assetKey: 'meme_talking_chat',
    symbol: isMore ? '>' : isLess ? '<' : '=',
    caption: { id: 'Percakapan Sehari-hari', en: 'Everyday Chat' },
    score: 1,
  };
}

/** Picks 2–3 core target Korean words to blank out in `listen_blank`. */
function pickBlankTargets(blocks: string[]): string[] {
  if (blocks.length <= 1) return blocks.slice();
  if (blocks.length === 2) return blocks.slice();
  if (blocks.length === 3) return [blocks[1], blocks[2]];
  // For 4+ blocks, blank 2–3 meaningful blocks (prefer non-trivial tokens)
  const targetCount = blocks.length >= 5 ? 3 : 2;
  const scored = blocks.map((b, idx) => ({
    b,
    idx,
    score: b.replace(/[.,?!]/g, '').length + (idx === blocks.length - 1 ? 1.5 : 0),
  }));
  const chosenIdxs = new Set(
    scored
      .sort((a, b) => b.score - a.score)
      .slice(0, targetCount)
      .map((x) => x.idx),
  );
  return blocks.filter((_, idx) => chosenIdxs.has(idx));
}

function makeSentenceItem(
  id: string,
  group: 'A' | 'B',
  ko: string,
  en: string,
  idText: string,
  distractorPool: string[],
  seedIdx: number,
  explicitBlocks?: string[],
  explicitExtras?: string[],
): SentenceItem {
  const cleanKo = ko.trim();
  const blocks = explicitBlocks && explicitBlocks.length >= 2 ? explicitBlocks : tokenizeKoreanSentence(cleanKo);
  const blockSet = new Set(blocks.map((b) => normalizeSentence(b)));
  const distractors: string[] = [];
  for (const d of [...(explicitExtras ?? []), ...shuffle(distractorPool)]) {
    const dt = d.trim();
    if (!dt || blockSet.has(normalizeSentence(dt)) || distractors.includes(dt)) continue;
    distractors.push(dt);
    if (distractors.length >= 3) break;
  }
  const blankTargets = pickBlankTargets(blocks);
  const acceptedAnswers = generateAcceptedAnswers(cleanKo, blocks);
  const studioFemale = lookupStudioAudio(cleanKo, 'female');
  const studioMale = lookupStudioAudio(cleanKo, 'male');
  const audioUrl = (seedIdx % 2 === 0 ? studioFemale ?? studioMale : studioMale ?? studioFemale) ?? undefined;
  const meme = matchMemeScene(cleanKo, en, idText);

  return {
    id,
    group,
    ko: cleanKo,
    romanization: romanizeKorean(cleanKo),
    en: en.trim(),
    idText: idText.trim(),
    audioUrl,
    blocks,
    distractors,
    blankTargets,
    acceptedAnswers,
    memeAssetKey: meme.assetKey,
    memeSymbol: meme.symbol,
    memeCaption: meme.caption,
    memeMatchScore: meme.score,
  };
}

/** Ensures a Word always has a usable sentence (real `w.ex` or a clean contextual sentence). */
function sentenceForWord(w: Word): { ko: string; en: string; id: string } | null {
  if (w.ex?.ko && w.ex.ko.trim().split(/\s+/).length >= 2) {
    return { ko: w.ex.ko, en: w.ex.m.en, id: w.ex.m.id };
  }
  const clean = w.ko.replace(/[.?!~]+$/, '');
  const hasBatchim = (() => {
    const last = clean.charCodeAt(clean.length - 1);
    return last >= 0xac00 && last <= 0xd7a3 && (last - 0xac00) % 28 !== 0;
  })();
  // Polite conjugated verb/adjective endings only — skip raw dictionary `-다` verbs (e.g., 등산하다, 재우다)
  if (/(요|세요)$/.test(clean)) {
    return {
      ko: `지금 정말 ${clean}.`,
      en: `Really ${w.m.en} right now.`,
      id: `Sekarang benar-benar ${w.m.id}.`,
    };
  }
  if (/다$/.test(clean)) {
    return null;
  }
  return {
    ko: `여기에 ${clean}${hasBatchim ? '이' : '가'} 있어요.`,
    en: `There is ${w.m.en} here.`,
    id: `Di sini ada ${w.m.id}.`,
  };
}

const contentCache = new Map<string, HydratedChapterContent>();

/**
 * Hydrates a chapter (Ch. 3..150) into Group A / Group B GrammarCards and SentenceItems.
 * Memoized per `${track}:${num}` for instant O(1) access across sessions.
 */
export function getHydratedChapterContent(ch: Chapter): HydratedChapterContent {
  const key = `${ch.track}:${ch.num}`;
  const hit = contentCache.get(key);
  if (hit) return hit;

  const words = ch.words;
  const wordsA = words.slice(0, Math.min(5, words.length));
  const wordsB = words.length > 5 ? words.slice(5, 10) : words.slice(0, Math.min(5, words.length));

  const distractorPool = [
    ...words.map((w) => w.ko),
    ...ch.fill.distractors,
    ...ch.builds.flatMap((b) => b.extras),
    '오늘', '내일', '정말', '여기', '지금', '아주',
  ];

  const seenNorm = new Set<string>();
  const sentencesA: SentenceItem[] = [];
  const sentencesB: SentenceItem[] = [];
  const chTitleEnNorm = ch.title.en.trim().toLowerCase();
  const chTitleIdNorm = ch.title.id.trim().toLowerCase();

  const pushUnique = (
    target: SentenceItem[],
    group: 'A' | 'B',
    ko: string,
    en: string,
    idText: string,
    explicitBlocks?: string[],
    explicitExtras?: string[],
  ) => {
    if (/[→=]|->/.test(ko)) return;
    if (/ends in a|ends in |batchim|fill the blank|vocabulary review|at a shop:/i.test(`${en} ${idText}`)) return;
    if (/[→=]|->/.test(`${en} ${idText}`)) return;
    if (en.trim().toLowerCase() === chTitleEnNorm || idText.trim().toLowerCase() === chTitleIdNorm) return;
    const norm = normalizeSentence(ko);
    if (!norm || seenNorm.has(norm)) return;
    seenNorm.add(norm);
    const idx = target.length;
    const id = `${ch.track}_c${ch.num}_s${group.toLowerCase()}_${idx}`;
    target.push(makeSentenceItem(id, group, ko, en, idText, distractorPool, idx + (group === 'B' ? 3 : 0), explicitBlocks, explicitExtras));
  };

  // --- Group A sentences: grammar example, build[0], dialogue[0..1], speaks[0], Group A word examples ---
  pushUnique(sentencesA, 'A', ch.grammar.example.ko, ch.grammar.example.m.en, ch.grammar.example.m.id);
  if (ch.builds[0]) {
    pushUnique(
      sentencesA,
      'A',
      ch.builds[0].answer.join(' '),
      ch.builds[0].prompt.en,
      ch.builds[0].prompt.id,
      ch.builds[0].answer,
      ch.builds[0].extras,
    );
  }
  if (ch.dialogue[0]) {
    pushUnique(sentencesA, 'A', ch.dialogue[0].ko, ch.dialogue[0].m.en, ch.dialogue[0].m.id);
  }
  if (ch.speaks[0]) {
    pushUnique(sentencesA, 'A', ch.speaks[0].ko, ch.speaks[0].m.en, ch.speaks[0].m.id);
  }
  for (const w of wordsA) {
    const s = sentenceForWord(w);
    if (s) pushUnique(sentencesA, 'A', s.ko, s.en, s.id);
  }

  // --- Group B sentences: fill sentence, build[1], dialogue[1..3], speaks[1], Group B word examples ---
  const fillFullKo = ch.fill.sentence.replace('___', ch.fill.answer);
  pushUnique(sentencesB, 'B', fillFullKo, ch.fill.m.en, ch.fill.m.id, undefined, ch.fill.distractors);
  if (ch.builds[1]) {
    pushUnique(
      sentencesB,
      'B',
      ch.builds[1].answer.join(' '),
      ch.builds[1].prompt.en,
      ch.builds[1].prompt.id,
      ch.builds[1].answer,
      ch.builds[1].extras,
    );
  }
  for (const line of ch.dialogue.slice(1)) {
    pushUnique(sentencesB, 'B', line.ko, line.m.en, line.m.id);
  }
  if (ch.speaks[1]) {
    pushUnique(sentencesB, 'B', ch.speaks[1].ko, ch.speaks[1].m.en, ch.speaks[1].m.id);
  }
  for (const w of wordsB) {
    const s = sentenceForWord(w);
    if (s) pushUnique(sentencesB, 'B', s.ko, s.en, s.id);
  }

  // Rebalance trailing Group B items into Group A when Group A is thin (< 6)
  // while keeping existing `sa_0..` order intact for saved signatures
  while (sentencesA.length < 6 && sentencesB.length > sentencesA.length + 1) {
    const moved = sentencesB.pop();
    if (!moved) break;
    sentencesA.push({
      ...moved,
      group: 'A',
      id: `${ch.track}_c${ch.num}_sa_${sentencesA.length}`,
    });
  }

  const copulaFor = (ko: string) => {
    const clean = ko.replace(/[.?!~]+$/, '');
    const last = clean.charCodeAt(clean.length - 1);
    return last >= 0xac00 && last <= 0xd7a3 && (last - 0xac00) % 28 !== 0 ? '이에요' : '예요';
  };

  // Guarantee at least 5 sentences in each group without wrapping raw dictionary `-다` verbs
  for (const w of [...wordsA, ...wordsB]) {
    if (sentencesA.length >= 5) break;
    if (/다$/.test(w.ko.replace(/[.?!~]+$/, ''))) continue;
    const fallbackKo = `이것은 ${w.ko}${copulaFor(w.ko)}.`;
    pushUnique(sentencesA, 'A', fallbackKo, `This is ${w.m.en}.`, `Ini adalah ${w.m.id}.`);
  }
  for (const w of [...wordsB, ...wordsA]) {
    if (sentencesB.length >= 5) break;
    if (/다$/.test(w.ko.replace(/[.?!~]+$/, ''))) continue;
    const fallbackKo = `저는 ${w.ko} 좋아해요.`;
    pushUnique(sentencesB, 'B', fallbackKo, `I like ${w.m.en}.`, `Saya suka ${w.m.id}.`);
  }

  // --- Grammar Mini Card A (primary chapter grammar) ---
  const grammarA: GrammarCard = {
    id: `${ch.track}_c${ch.num}_gram_a`,
    pattern: ch.grammar.pattern,
    titleEn: ch.grammar.title.en,
    titleId: ch.grammar.title.id,
    explanationEn: ch.grammar.desc.en,
    explanationId: ch.grammar.desc.id,
    examples: [
      { ko: ch.grammar.example.ko, en: ch.grammar.example.m.en, id: ch.grammar.example.m.id },
      ...sentencesA.slice(1, 3).map((s) => ({ ko: s.ko, en: s.en, id: s.idText })),
    ],
  };

  // --- Grammar Mini Card B (Group B practical sentence/dialogue pattern) ---
  const keyExB = sentencesB[0] ?? sentencesA[0];
  const patternB = ch.fill.sentence.includes('___')
    ? ch.fill.sentence.replace('___', `[${ch.fill.answer}]`)
    : `${ch.grammar.pattern} · Step B`;
  const grammarB: GrammarCard = {
    id: `${ch.track}_c${ch.num}_gram_b`,
    pattern: patternB,
    titleEn: `Real-Life Usage · ${ch.title.en}`,
    titleId: `Pola Kalimat Nyata · ${ch.title.id}`,
    explanationEn: `Apply "${ch.grammar.pattern}" naturally with Group B vocabulary in questions and everyday responses.`,
    explanationId: `Gunakan pola "${ch.grammar.pattern}" secara alami bersama kosakata Grup B dalam tanya-jawab sehari-hari.`,
    examples: [
      ...(keyExB ? [{ ko: keyExB.ko, en: keyExB.en, id: keyExB.idText }] : []),
      ...sentencesB.slice(1, 3).map((s) => ({ ko: s.ko, en: s.en, id: s.idText })),
    ],
  };

  const result: HydratedChapterContent = {
    grammarA,
    grammarB,
    wordsA,
    wordsB,
    sentencesA,
    sentencesB,
  };
  contentCache.set(key, result);
  return result;
}

export const MEME_SYMBOL_HINT: Record<MemeSymbol, G> = {
  '=': { id: 'Percakapan (=)', en: 'Everyday Chat (=)' },
  '≠': { id: 'Bukan / Tidak (≠)', en: 'Nope! / Not (≠)' },
  '>': { id: 'Lebih / Suka (>)', en: 'More / Better (>)' },
  '<': { id: 'Sedikit / Kecil (<)', en: 'Less / Smaller (<)' },
  '?': { id: 'Bertanya (?)', en: 'Asking (?)' },
};
