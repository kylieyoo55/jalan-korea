// Complete 150-chapter x 3-track Korean curriculum engine (General Korean, TOPIK I->II, EPS-TOPIK).
// Every chapter has a 5+1 roadmap; every 3 chapters (Ch. 3, 6, ..., 147) has a 20-question mini test;
// Chapter 150 concludes with a 40-question Final Comprehensive Exam & official certificate.
import vocabRaw from './vocabPool.json';
import { romanizeKorean } from '../lib/romanize';
import { shuffle, shuffleOptions } from '../lib/shuffle';
import type { Chapter, Checkpoint, G, GrammarPoint, Track, Word } from '../types';

type RawVocab = {
  id: string;
  ko: string;
  rom: string;
  idM: string;
  enM: string;
  exKo: string;
  exId: string;
  exEn: string;
  step: number;
};

const POOL: RawVocab[] = vocabRaw as RawVocab[];
export const TOTAL_CHAPTERS = 150;

export const BAND_LABELS: Record<Track, G[]> = {
  general: [
    { id: 'Level 1 · Hangul & Dasar (Bab 1–30)', en: 'Level 1 · Hangul & Starter (Ch. 1–30)' },
    { id: 'Level 2 · Dasar Sehari-hari (Bab 31–60)', en: 'Level 2 · Everyday Basics (Ch. 31–60)' },
    { id: 'Level 3 · Menengah (Bab 61–90)', en: 'Level 3 · Intermediate (Ch. 61–90)' },
    { id: 'Level 4 · Menengah Atas (Bab 91–120)', en: 'Level 4 · Upper-Intermediate (Ch. 91–120)' },
    { id: 'Level 5 · Mahir & Master (Bab 121–150)', en: 'Level 5 · Advanced & Master (Ch. 121–150)' },
  ],
  topik: [
    { id: 'TOPIK I · Tingkat 1 (Bab 1–30)', en: 'TOPIK I · Level 1 (Ch. 1–30)' },
    { id: 'TOPIK I · Tingkat 2 (Bab 31–60)', en: 'TOPIK I · Level 2 (Ch. 31–60)' },
    { id: 'TOPIK II · Tingkat 3 (Bab 61–90)', en: 'TOPIK II · Level 3 (Ch. 61–90)' },
    { id: 'TOPIK II · Tingkat 4 (Bab 91–120)', en: 'TOPIK II · Level 4 (Ch. 91–120)' },
    { id: 'TOPIK II · Tingkat 5–6 (Bab 121–150)', en: 'TOPIK II · Level 5–6 (Ch. 121–150)' },
  ],
  eps: [
    { id: 'EPS Dasar · Hangul & Kehidupan (Bab 1–30)', en: 'EPS Starter · Hangul & Daily Life (Ch. 1–30)' },
    { id: 'EPS Kerja · Alat & Instruksi (Bab 31–60)', en: 'EPS Work · Tools & Instructions (Ch. 31–60)' },
    { id: 'EPS K3 · Keselamatan & Pabrik (Bab 61–90)', en: 'EPS Safety · Factory & K3 (Ch. 61–90)' },
    { id: 'EPS Hukum · Gaji, Asuransi & Visa (Bab 91–120)', en: 'EPS Law · Pay, Insurance & Visa (Ch. 91–120)' },
    { id: 'EPS Master · E-7-4 & Ujian Final (Bab 121–150)', en: 'EPS Master · E-7-4 & Final Exam (Ch. 121–150)' },
  ],
};

export const bandOfChapter = (ch: number) => Math.min(4, Math.floor((Math.max(1, ch) - 1) / 30));

type ThemeSeed = { hook: string; id: string; en: string };

const GENERAL_SEEDS: ThemeSeed[] = [
  { hook: '한글, 첫 글자를 만나요!', id: 'Hangul 1: Vokal & Konsonan Dasar', en: 'Hangul 1: Basic Vowels & Consonants' },
  { hook: '받침이 숨어 있어요!', id: 'Hangul 2: Konsonan Ganda & Batchim', en: 'Hangul 2: Double Consonants & Batchim' },
  { hook: '안녕하세요! 처음 뵙겠습니다', id: 'Salam & Perkenalan Diri', en: 'Greetings & Self-Introduction' },
  { hook: '아이스 아메리카노 한 잔 주세요', id: 'Memesan di Kafe Korea', en: 'Ordering at a Korean Café' },
  { hook: '이거 얼마예요?', id: 'Belanja & Angka Korea', en: 'Shopping & Korean Numbers' },
  { hook: '지금 몇 시예요?', id: 'Waktu, Tanggal & Jadwal', en: 'Time, Dates & Schedules' },
  { hook: '김치찌개 정말 맛있어요!', id: 'Restoran & Rasa Makanan', en: 'Restaurants & Describing Taste' },
  { hook: '지하철역이 어디예요?', id: 'Tanya Jalan & Transportasi', en: 'Directions & Public Transit' },
  { hook: '우리 가족을 소개할게요', id: 'Keluarga & Bahasa Hormat', en: 'Family & Polite Speech' },
  { hook: '주말에 뭐 할 거예요?', id: 'Hobi & Rencana Akhir Pekan', en: 'Hobbies & Weekend Plans' },
  { hook: '오늘 날씨가 정말 좋아요', id: 'Cuaca & Empat Musim', en: 'Weather & Four Seasons' },
  { hook: '어디가 아프세요?', id: 'Klinik, Apotek & Kesehatan', en: 'Clinic, Pharmacy & Health' },
  { hook: '택배가 도착했어요!', id: 'Belanja Online & Paket', en: 'Online Shopping & Delivery' },
  { hook: '카톡으로 연락할게요!', id: 'Chat KakaoTalk & Janji Temu', en: 'KakaoTalk & Making Plans' },
  { hook: '부산이랑 제주도에 가고 싶어요', id: 'Wisata Seoul, Busan & Jeju', en: 'Travelling Seoul, Busan & Jeju' },
  { hook: '한국 드라마 좋아해요?', id: 'K-Drama, K-Pop & Budaya', en: 'K-Drama, K-Pop & Culture' },
  { hook: '비가 올 것 같아요', id: 'Menduga & Berharap', en: 'Guessing & Wishing' },
  { hook: '친구가 내일 온다고 해요', id: 'Kalimat Tidak Langsung', en: 'Reported Speech in Daily Talk' },
  { hook: '반말과 존댓말의 차이', id: 'Bahasa Sopan vs Banmal', en: 'Polite Speech vs Casual Banmal' },
  { hook: '전통시장 길거리 음식', id: 'Pasar Tradisional & Jajanan', en: 'Traditional Markets & Street Food' },
  { hook: '손이 크다 · 발이 넓다', id: 'Idiom & Peribahasa Populer', en: 'Popular Idioms & Proverbs' },
  { hook: '요즘 유행하는 신조어', id: 'Slang & Tren Anak Muda', en: 'Modern Korean Slang & Trends' },
  { hook: '한국에서 집 구하기', id: 'Sewa Rumah & Kehidupan di Korea', en: 'Renting & Living in Korea' },
  { hook: '내 생각을 부드럽게 말하기', id: 'Diskusi & Memberi Pendapat', en: 'Discussions & Expressing Opinions' },
  { hook: '한국어 마스터 총정리!', id: 'Ulasan Master & Percakapan Alami', en: 'Master Review & Natural Fluency' },
];

const TOPIK_SEEDS: ThemeSeed[] = [
  { hook: '토픽 한글과 기초 어휘', id: 'TOPIK I: Hangul & Kosakata Dasar', en: 'TOPIK I: Hangul & Core Vocabulary' },
  { hook: '받침 발음과 연음 규칙', id: 'TOPIK I: Batchim & Aturan Pelafalan', en: 'TOPIK I: Batchim & Liaison Rules' },
  { hook: '은/는 · 이/가 핵심 조사', id: 'Partikel Dasar 은/는 & 이/가', en: 'Core Particles 은/는 & 이/가' },
  { hook: '장소와 동작: 에 / 에서', id: 'Lokasi & Aktivitas: 에 vs 에서', en: 'Place & Action: 에 vs 에서' },
  { hook: '과거와 미래 시제 정리', id: 'Bentuk Lampau & Akan Datang', en: 'Past & Future Tense Mastery' },
  { hook: '이유 표현: -아/어서 · -기 때문에', id: 'Menyatakan Alasan: -아/어서', en: 'Expressing Reasons: -아/어서' },
  { hook: '가능과 희망: -(으)ㄹ 수 있다', id: 'Kemampuan & Keinginan', en: 'Ability & Wishes' },
  { hook: '조건과 의무: -(으)면 · -아야 되다', id: 'Syarat & Kewajiban', en: 'Conditions & Obligations' },
  { hook: '허락과 금지: -아/어도 되다', id: 'Izin & Larangan di Tempat Umum', en: 'Permission & Prohibitions' },
  { hook: '토픽 I 안내문·광고 읽기', id: 'Membaca Pengumuman & Iklan', en: 'Reading Notices & Ads' },
  { hook: '토픽 I 듣기 핵심 대화', id: 'Menyimak Dialog TOPIK I', en: 'TOPIK I Listening Dialogues' },
  { hook: '경험과 변화: -(으)ㄴ 적이 있다', id: 'Pengalaman & Perubahan', en: 'Experience & Change' },
  { hook: '간접화법 완벽 정복', id: 'Kutipan Tidak Langsung (-다고)', en: 'Indirect Speech (-다고/-냐고)' },
  { hook: '추측과 후회: -(으)ㄹ 걸 그랬다', id: 'Dugaan & Penyesalan', en: 'Speculation & Regret' },
  { hook: '피동과 사동 핵심 동사', id: 'Bentuk Pasif & Kausatif', en: 'Passive & Causative Forms' },
  { hook: '대조와 양보: -는 반면에', id: 'Kontras & Konsesi (TOPIK II)', en: 'Contrast & Concession (TOPIK II)' },
  { hook: '원인과 결과: -는 바람에 · 탓에', id: 'Sebab-Akibat Tingkat Lanjut', en: 'Advanced Cause & Effect' },
  { hook: '토픽 II 그래프·도표 분석', id: 'Menulis Q53: Analisis Grafik', en: 'Writing Q53: Chart Analysis' },
  { hook: '사회·환경·경제 시사 어휘', id: 'Kosakata Berita, Sosial & Ekonomi', en: 'News, Social & Economy Vocab' },
  { hook: '쓰기 51·52번 실전 패턴', id: 'Menulis Q51–52: Teks Praktis', en: 'Writing Q51–52: Practical Texts' },
  { hook: '쓰기 54번 논술 에세이 구조', id: 'Menulis Q54: Struktur Esai', en: 'Writing Q54: Essay Structure' },
  { hook: '듣기 21~50번 강연·토론', id: 'Menyimak Berita, Ceramah & Debat', en: 'Listening: News, Lectures & Debate' },
  { hook: '읽기 중심 생각과 태도 파악', id: 'Membaca Ide Pokok & Sikap Penulis', en: 'Reading Main Idea & Tone' },
  { hook: '관용어와 사자성어 핵심', id: 'Idiom & Ungkapan Sino-Korea', en: 'Idioms & Sino-Korean Expressions' },
  { hook: '토픽 II 고득점 최종 점검', id: 'Simulasi Akhir TOPIK I → II', en: 'Final TOPIK I → II Mastery' },
];

const EPS_SEEDS: ThemeSeed[] = [
  { hook: 'EPS 한글 자음·모음 첫걸음', id: 'EPS Hangul 1: Vokal & Konsonan', en: 'EPS Hangul 1: Vowels & Consonants' },
  { hook: 'EPS 받침과 작업장 첫 단어', id: 'EPS Hangul 2: Batchim & Kata Kerja', en: 'EPS Hangul 2: Batchim & First Words' },
  { hook: '첫 출근! 직장 호칭과 인사', id: 'Hari Pertama Kerja & Salam', en: 'First Day at Work & Greetings' },
  { hook: '기숙사 생활과 규칙 지키기', id: 'Aturan Asrama & Kehidupan Harian', en: 'Dormitory Life & Rules' },
  { hook: '수공구와 전동 공구 이름', id: 'Perkakas Tangan & Alat Listrik', en: 'Hand Tools & Power Tools' },
  { hook: '기본 작업 지시 이해하기', id: 'Memahami Instruksi Kerja', en: 'Understanding Work Instructions' },
  { hook: '안전모를 꼭 써야 돼요!', id: 'Alat Pelindung Diri (APD / K3)', en: 'Protective Gear & PPE Rules' },
  { hook: '위험! 안전 표지판 읽기', id: 'Membaca Rambu Keselamatan Kerja', en: 'Reading Workplace Safety Signs' },
  { hook: '정리정돈과 작업장 청결', id: 'Kerapian & Kebersihan Pabrik', en: 'Tidiness & Factory Cleanliness' },
  { hook: '기계 고장 신고와 수리 요청', id: 'Melaporkan Mesin Rusak', en: 'Reporting Machine Breakdowns' },
  { hook: '제조업: 자재 가공과 검수', id: 'Manufaktur: Bahan & Inspeksi', en: 'Manufacturing: Materials & QC' },
  { hook: '건설업: 현장 안전과 장비', id: 'Konstruksi: Keamanan Lapangan', en: 'Construction: Site Safety' },
  { hook: '물류·창고: 적재와 출하', id: 'Logistik, Gudang & Pengiriman', en: 'Logistics, Warehouse & Shipping' },
  { hook: '농업·축산업·어업 작업', id: 'Pertanian, Peternakan & Perikanan', en: 'Agriculture, Livestock & Fishery' },
  { hook: '출퇴근·야근·교대 근무', id: 'Jam Kerja, Lembur & Shift', en: 'Commuting, Overtime & Shifts' },
  { hook: '월급 명세서와 수당 계산', id: 'Slip Gaji, Tunjangan & Pesangon', en: 'Pay Stubs, Allowances & Severance' },
  { hook: '근로계약서와 근로기준법', id: 'Kontrak Kerja & Hukum Tenaga Kerja', en: 'Employment Contracts & Labor Law' },
  { hook: '휴가·병가·조퇴 신청하기', id: 'Mengajukan Cuti & Izin Sakit', en: 'Requesting Leave & Sick Days' },
  { hook: '산업재해 예방과 119 신고', id: 'Pencegahan Kecelakaan & Darurat 119', en: 'Accident Prevention & 119 Emergency' },
  { hook: '4대 보험과 산재보험 안내', id: 'Asuransi Sosial & Kecelakaan Kerja', en: '4 Major Insurances & Injury Coverage' },
  { hook: '은행 송금·우체국·병원 이용', id: 'Transfer Bank, Pos & Rumah Sakit', en: 'Remittance, Post Office & Clinics' },
  { hook: '체류 기간 연장과 외국인등록', id: 'Perpanjangan Visa & Imigrasi', en: 'Visa Extension & Immigration' },
  { hook: '직장 예절·회식·갈등 해결', id: 'Etika Kerja, Hoesik & Solusi Konflik', en: 'Workplace Manners, Hoesik & Conflict' },
  { hook: 'E-7-4 비자 면접 실전 대화', id: 'Wawancara Visa E-7-4 & Presentasi', en: 'E-7-4 Visa Interview Practice' },
  { hook: 'EPS-TOPIK 합격 최종 총정리', id: 'Persiapan Final Kelulusan EPS-TOPIK', en: 'Final EPS-TOPIK Exam Mastery' },
];

const GRAMMAR_BANK: GrammarPoint[] = [
  {
    pattern: '은/는 · 이/가',
    title: { id: 'Partikel Topik & Subjek', en: 'Topic & Subject Particles' },
    desc: { id: 'Gunakan 은/이 setelah konsonan akhir (batchim), dan 는/가 setelah vokal.', en: 'Use 은/이 after a final consonant (batchim), and 는/가 after a vowel.' },
    example: { ko: '저는 한국어를 공부해요.', rom: 'jeo-neun han-gu-geo-reul gong-bu-hae-yo.', m: { id: 'Saya belajar bahasa Korea.', en: 'I study Korean.' } },
  },
  {
    pattern: '-아/어요',
    title: { id: 'Akhiran Sopan Sehari-hari', en: 'Polite Present Ending' },
    desc: { id: 'Akhiran paling umum dalam percakapan sopan sehari-hari di Korea.', en: 'The standard polite sentence ending used in everyday Korean conversation.' },
    example: { ko: '커피가 정말 맛있어요.', rom: 'keo-pi-ga jeong-mal ma-si-sseo-yo.', m: { id: 'Kopinya enak sekali.', en: 'The coffee is really delicious.' } },
  },
  {
    pattern: '-(으)세요',
    title: { id: 'Permintaan Sopan & Hormat', en: 'Polite Request / Honorific' },
    desc: { id: 'Dipakai saat meminta dengan sopan atau menghormati lawan bicara.', en: 'Used for polite requests or showing respect to the listener.' },
    example: { ko: '여기 잠깐 앉으세요.', rom: 'yeo-gi jam-kkan an-jeu-se-yo.', m: { id: 'Silakan duduk sebentar di sini.', en: 'Please sit here for a moment.' } },
  },
  {
    pattern: '-고 싶어요',
    title: { id: 'Ingin Melakukan Sesuatu', en: 'Want to Do Something' },
    desc: { id: 'Tempelkan -고 싶어요 langsung pada akar kata kerja untuk menyatakan keinginan.', en: 'Attach -고 싶어요 directly to a verb stem to express desire.' },
    example: { ko: '주말에 한국 영화를 보고 싶어요.', rom: 'ju-ma-re han-guk yeong-hwa-reul bo-go si-peo-yo.', m: { id: 'Akhir pekan saya ingin menonton film Korea.', en: 'I want to watch a Korean movie this weekend.' } },
  },
  {
    pattern: '-(으)ㄹ 수 있어요',
    title: { id: 'Bisa / Mampu', en: 'Can / Be Able To' },
    desc: { id: 'Menyatakan kemampuan atau kemungkinan. Bentuk negatifnya: -(으)ㄹ 수 없어요.', en: 'Expresses ability or possibility. Negative form: -(으)ㄹ 수 없어요.' },
    example: { ko: '이제 한글을 읽을 수 있어요!', rom: 'i-je han-geu-reul il-geul su i-sseo-yo!', m: { id: 'Sekarang saya bisa membaca Hangul!', en: 'Now I can read Hangul!' } },
  },
  {
    pattern: '-아/어야 돼요',
    title: { id: 'Harus / Wajib', en: 'Must / Have To' },
    desc: { id: 'Menyatakan kewajiban atau aturan yang perlu dipatuhi.', en: 'Expresses obligation or necessary rules to follow.' },
    example: { ko: '작업할 때 안전모를 꼭 써야 돼요.', rom: 'ja-geo-pal ttae an-jeon-mo-reul kkok sseo-ya dwae-yo.', m: { id: 'Saat bekerja harus memakai helm keselamatan.', en: 'You must wear a safety helmet while working.' } },
  },
  {
    pattern: '-(으)면 안 돼요',
    title: { id: 'Larangan (Tidak Boleh)', en: 'Prohibition (Must Not)' },
    desc: { id: 'Dipakai untuk melarang tindakan demi keselamatan atau etika.', en: 'Used to state rules or prohibit actions.' },
    example: { ko: '여기에서 담배를 피우면 안 돼요.', rom: 'yeo-gi-e-seo dam-bae-reul pi-u-myeon an dwae-yo.', m: { id: 'Tidak boleh merokok di sini.', en: 'You must not smoke here.' } },
  },
  {
    pattern: '-기 때문에',
    title: { id: 'Karena (Alasan Jelas)', en: 'Because (Clear Reason)' },
    desc: { id: 'Menghubungkan sebab dan akibat secara jelas dalam tulisan maupun lisan.', en: 'Clearly connects cause and effect in both spoken and written Korean.' },
    example: { ko: '비가 오기 때문에 우산을 챙겼어요.', rom: 'bi-ga o-gi ttae-mu-ne u-sa-neul chaeng-gyeo-sseo-yo.', m: { id: 'Karena hujan, saya membawa payung.', en: 'Because it is raining, I brought an umbrella.' } },
  },
  {
    pattern: '-(으)ㄴ 것 같아요',
    title: { id: 'Sepertinya / Kelihatannya', en: 'It Seems / I Think' },
    desc: { id: 'Digunakan untuk menebak atau menyampaikan pendapat secara halus.', en: 'Used for soft guesses or polite opinions.' },
    example: { ko: '오늘 길이 좀 막힐 것 같아요.', rom: 'o-neul gi-ri jom ma-kil geot ga-ta-yo.', m: { id: 'Sepertinya jalan hari ini agak macet.', en: 'It looks like traffic will be heavy today.' } },
  },
  {
    pattern: '-다고 해요',
    title: { id: 'Katanya (Kutipan Tidak Langsung)', en: 'Reported Speech (They Say)' },
    desc: { id: 'Menyampaikan kembali perkataan orang lain dalam bentuk sopan.', en: 'Relays what someone else said in polite speech.' },
    example: { ko: '내일은 날씨가 맑다고 해요.', rom: 'nae-i-reun nal-ssi-ga mak-tta-go hae-yo.', m: { id: 'Katanya besok cuacanya cerah.', en: 'They say the weather will be clear tomorrow.' } },
  },
];

const TRACK_SEEDS: Record<Track, ThemeSeed[]> = {
  general: GENERAL_SEEDS,
  topik: TOPIK_SEEDS,
  eps: EPS_SEEDS,
};

const TRACK_OFFSET: Record<Track, number> = { general: 0, topik: 270, eps: 540 };

/** Deterministic, instant O(1) chapter generator covering all 150 chapters for General, TOPIK, and EPS-TOPIK. */
const chapterCache = new Map<string, Chapter>();

export function getChapter(track: Track, num: number): Chapter {
  const chNum = Math.max(1, Math.min(TOTAL_CHAPTERS, Math.floor(num)));
  const cacheKey = `${track}:${chNum}`;
  const cached = chapterCache.get(cacheKey);
  if (cached) return cached;

  const seeds = TRACK_SEEDS[track];
  const seed = seeds[(chNum - 1) % seeds.length];
  const cycle = Math.floor((chNum - 1) / seeds.length) + 1;
  const partSuffix = cycle > 1 ? ` (${cycle})` : '';

  // Select 6 distinct authentic Korean words from POOL tailored by track offset & chapter index
  const baseIdx = (TRACK_OFFSET[track] + (chNum - 1) * 5) % POOL.length;
  const picked: RawVocab[] = [];
  const seen = new Set<string>();
  let cursor = baseIdx;
  while (picked.length < 6) {
    const cand = POOL[cursor % POOL.length];
    if (!seen.has(cand.ko)) {
      seen.add(cand.ko);
      picked.push(cand);
    }
    cursor += 1;
  }

  const words: Word[] = picked.map((v, idx) => ({
    id: `${track}_c${chNum}_w${idx}_${v.id}`,
    ko: v.ko,
    rom: v.rom || romanizeKorean(v.ko),
    m: { id: v.idM, en: v.enM },
    pos: { id: v.ko.endsWith('다') ? 'kata kerja / sifat' : 'kosakata', en: v.ko.endsWith('다') ? 'verb / adj' : 'vocab' },
  }));

  const w0 = picked[0];
  const w1 = picked[1];
  const w2 = picked[2];
  const w3 = picked[3];

  // Chapter dialogue between Momoring Chinese Panda ('panda') and Jalan Korea 3D Baby Tiger ('tiger')
  const dialogue = [
    {
      who: 'panda' as const,
      name: '팬더 (Panda)',
      ko: w0.exKo,
      rom: romanizeKorean(w0.exKo),
      m: { id: w0.exId, en: w0.exEn },
      voice: 'f1' as const,
    },
    {
      who: 'tiger' as const,
      name: '호랑이 (Tiger)',
      ko: w1.exKo,
      rom: romanizeKorean(w1.exKo),
      m: { id: w1.exId, en: w1.exEn },
      voice: 'm1' as const,
    },
    {
      who: 'panda' as const,
      name: '팬더 (Panda)',
      ko: w2.exKo,
      rom: romanizeKorean(w2.exKo),
      m: { id: w2.exId, en: w2.exEn },
      voice: 'f1' as const,
    },
    {
      who: 'tiger' as const,
      name: '호랑이 (Tiger)',
      ko: `네, 잘 알겠어요! "${w0.ko}" 기억할게요.`,
      rom: romanizeKorean(`네, 잘 알겠어요! ${w0.ko} 기억할게요.`),
      m: { id: `Ya, saya paham! Saya akan ingat "${w0.idM}".`, en: `Got it! I will remember "${w0.enM}".` },
      voice: 'm1' as const,
    },
  ];

  // Build sentence pieces from real Korean example sentences
  const toTokens = (sent: string) => {
    const raw = sent.replace(/([.,?!])/g, ' $1').trim().split(/\s+/).filter(Boolean);
    return raw.length >= 2 ? raw : [sent, '요.'];
  };

  const b0Toks = toTokens(w0.exKo);
  const b1Toks = toTokens(w2.exKo);

  const fillTarget = w1.ko;
  const fillSent = w1.exKo.includes(fillTarget)
    ? w1.exKo.replace(fillTarget, '___')
    : `오늘 ___ 공부해요.`;

  const chapter: Chapter = {
    num: chNum,
    track,
    band: bandOfChapter(chNum),
    hook: chNum === 150 ? '축하해요! 150챕터 최종 마스터' : seed.hook,
    title:
      chNum === 150
        ? { id: 'Bab 150 · Ulasan Total & Persiapan Ujian Akhir', en: 'Ch. 150 · Master Wrap-up & Final Exam Prep' }
        : { id: `${seed.id}${partSuffix}`, en: `${seed.en}${partSuffix}` },
    words,
    dialogue,
    dialogueQ: {
      q: {
        id: `Apa arti kata kunci "${w0.ko}" yang dibahas Panda & Tiger?`,
        en: `What does the key word "${w0.ko}" from Panda & Tiger's chat mean?`,
      },
      answer: `${w0.idM} / ${w0.enM}`,
      distractors: [
        `${w1.idM} / ${w1.enM}`,
        `${w2.idM} / ${w2.enM}`,
        `${w3.idM} / ${w3.enM}`,
      ],
    },
    builds: [
      {
        prompt: { id: w0.exId, en: w0.exEn },
        answer: b0Toks,
        extras: [w3.ko, picked[4].ko].filter((x) => !b0Toks.includes(x)),
        rom: romanizeKorean(w0.exKo),
      },
      {
        prompt: { id: w2.exId, en: w2.exEn },
        answer: b1Toks,
        extras: [picked[4].ko, picked[5].ko].filter((x) => !b1Toks.includes(x)),
        rom: romanizeKorean(w2.exKo),
      },
    ],
    fill: {
      sentence: fillSent,
      m: { id: w1.exId, en: w1.exEn },
      answer: fillTarget,
      distractors: [w0.ko, w2.ko, w3.ko],
    },
    speaks: [
      { ko: w0.exKo, rom: romanizeKorean(w0.exKo), m: { id: w0.exId, en: w0.exEn } },
      { ko: w1.exKo, rom: romanizeKorean(w1.exKo), m: { id: w1.exId, en: w1.exEn } },
    ],
    grammar: GRAMMAR_BANK[(chNum - 1) % GRAMMAR_BANK.length],
  };

  chapterCache.set(cacheKey, chapter);
  return chapter;
}

/**
 * Generates all checkpoints for a 150-chapter track:
 * - Every 3 chapters (Ch. 3, 6, 9, ..., 147): 20-question Mini Checkpoint Test
 * - Chapter 150: 40-question Final Comprehensive Exam
 */
const cpCache: Partial<Record<Track, Checkpoint[]>> = {};

export function checkpointsForTrack(track: Track): Checkpoint[] {
  if (cpCache[track]) return cpCache[track]!;
  const out: Checkpoint[] = [];
  for (let ch = 3; ch <= 147; ch += 3) {
    out.push({
      id: `${track}-mini-${ch}`,
      track,
      kind: 'mini',
      afterChapter: ch,
      fromChapter: ch - 2,
      toChapter: ch,
      size: 20,
      maxWrong: 4,
      title: {
        id: `Ujian Cek Bab ${ch - 2}–${ch}`,
        en: `Check Test · Ch. ${ch - 2}–${ch}`,
      },
    });
  }
  out.push({
    id: `${track}-final-150`,
    track,
    kind: 'final',
    afterChapter: 150,
    fromChapter: 1,
    toChapter: 150,
    size: 40,
    maxWrong: 8,
    title: {
      id: 'Ujian Akhir Total (Bab 1–150)',
      en: 'Final Comprehensive Exam (Ch. 1–150)',
    },
  });
  cpCache[track] = out;
  return out;
}

export function checkpointAfterChapter(track: Track, ch: number): Checkpoint | undefined {
  return checkpointsForTrack(track).find((c) => c.afterChapter === ch);
}

export function checkpointById(id: string): Checkpoint | undefined {
  for (const t of ['general', 'topik', 'eps'] as Track[]) {
    const found = checkpointsForTrack(t).find((c) => c.id === id);
    if (found) return found;
  }
  return undefined;
}

export function lookupWordById(wordId: string): Word | undefined {
  const m = /^(general|topik|eps)_c(\d+)_w(\d+)_/.exec(wordId);
  if (!m) return undefined;
  const ch = getChapter(m[1] as Track, Number(m[2]));
  return ch.words[Number(m[3])];
}

export type QuizQuestion = {
  id: string;
  kind: 'meaning' | 'listen' | 'korean' | 'fill';
  prompt: G;
  ko?: string;
  rom?: string;
  audio?: string;
  options: { title: string; sub?: string }[];
  answer: number;
  wordId?: string;
};

/** Builds questions for a 3-chapter Mini Test (20 Qs), Chapter 150 Final Exam (40 Qs), or Tryout Mock Test (20 Qs). */
export function buildAssessmentQuestions(
  track: Track,
  fromCh: number,
  toCh: number,
  count: number,
  nl: 'id' | 'en',
  seedOffset = 0,
): QuizQuestion[] {
  const span = Math.max(1, toCh - fromCh + 1);
  const words: Word[] = [];
  const sampleChapters = Math.min(span, 24);
  for (let i = 0; i < sampleChapters; i++) {
    const chNum = fromCh + Math.floor(((i + seedOffset) % span));
    words.push(...getChapter(track, chNum).words);
  }
  const unique: Word[] = [];
  const seen = new Set<string>();
  for (const w of words) {
    if (!seen.has(w.ko)) { seen.add(w.ko); unique.push(w); }
  }
  const qs: QuizQuestion[] = [];
  const pool = shuffle(unique);
  for (let i = 0; i < count; i++) {
    const target = pool[i % pool.length];
    const distractors = shuffle(unique.filter((w) => w.ko !== target.ko)).slice(0, 3);
    const mod = i % 3;
    if (mod === 0) {
      const opts = [target, ...distractors].map((w) => ({ title: w.m[nl] }));
      const sh = shuffleOptions(opts, 0);
      qs.push({
        id: `q-${i}-m`,
        kind: 'meaning',
        prompt: { id: 'Pilih arti yang tepat', en: 'Choose the right meaning' },
        ko: target.ko,
        rom: target.rom,
        audio: target.ko,
        options: sh.options,
        answer: sh.answer,
        wordId: target.id,
      });
    } else if (mod === 1) {
      const opts = [target, ...distractors].map((w) => ({ title: w.ko, sub: w.rom }));
      const sh = shuffleOptions(opts, 0);
      qs.push({
        id: `q-${i}-l`,
        kind: 'listen',
        prompt: { id: 'Dengarkan lalu pilih kata Korea yang tepat', en: 'Listen and pick the Korean word' },
        audio: target.ko,
        options: sh.options,
        answer: sh.answer,
        wordId: target.id,
      });
    } else {
      const opts = [target, ...distractors].map((w) => ({ title: w.ko, sub: w.rom }));
      const sh = shuffleOptions(opts, 0);
      qs.push({
        id: `q-${i}-k`,
        kind: 'korean',
        prompt: { id: `Mana bahasa Korea untuk "${target.m.id}"?`, en: `Which Korean word means "${target.m.en}"?` },
        options: sh.options,
        answer: sh.answer,
        wordId: target.id,
      });
    }
  }
  return qs;
}
