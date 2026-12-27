// K-Drama section (migrated from Jalan Korea Conversation / Situasi Nyata, renamed to K-Drama per PRD).
// Uses Momoring's Chinese character portraits (Person.tsx) and Chirp3-HD natural Korean conversational voices.
import type { Voice } from '../googleTts';
import { romanizeKorean } from '../lib/romanize';
import { shuffle, shuffleOptions } from '../lib/shuffle';
import type { DramaExpr, DramaLine, DramaScene, G, Look, NL } from '../types';

export const KDRAMA_QUIZ_SIZE = 15;
export const KDRAMA_MAX_WRONG = 3;
export const KDRAMA_GROUP_SIZE = 10;

export const LOOK_VOICE: Record<Look, Voice> = {
  longHair: 'f1',
  bob: 'f2',
  ponytail: 'f3',
  mom: 'f4',
  shortHair: 'm1',
  glasses: 'm2',
  boss: 'm3',
  dad: 'm3',
};

export const KDRAMA_GROUPS: { id: number; name: G; ko: string; cast: [Look, Look]; names: [[string, string], [string, string]] }[] = [
  { id: 0, ko: '연애 · 썸 · 이별', name: { id: 'Cinta, PDKT & Putus', en: 'Love, Crushes & Breakups' }, cast: ['longHair', 'shortHair'], names: [['지우', 'Jiwoo'], ['민준', 'Minjun']] },
  { id: 1, ko: '최신 유행어 · 신조어', name: { id: 'Slang & Kata Gaul Terbaru', en: 'Real Slang & New Words' }, cast: ['ponytail', 'bob'], names: [['소연', 'Soyeon'], ['하은', 'Haeun']] },
  { id: 2, ko: '전통시장 · 아줌마 정', name: { id: 'Pasar Tradisional & Ajumma', en: 'Traditional Market Vibes' }, cast: ['mom', 'shortHair'], names: [['시장 이모', 'Market Auntie'], ['준호', 'Junho']] },
  { id: 3, ko: '한국 엄마 사랑의 잔소리', name: { id: 'Omelan Sayang Ibu Korea', en: 'K-Mom Nagging' }, cast: ['mom', 'ponytail'], names: [['엄마', 'Mom'], ['수진', 'Sujin']] },
  { id: 4, ko: '한국 아빠 라떼 & 아재개그', name: { id: 'Gaya Ayah & Lelucon Bapak', en: 'K-Dad Bragging & Jokes' }, cast: ['dad', 'glasses'], names: [['아빠', 'Dad'], ['현우', 'Hyunwoo']] },
  { id: 5, ko: '친구 다툼과 쿨한 화해', name: { id: 'Bertengkar & Baikan', en: 'Fights & Making Up' }, cast: ['bob', 'glasses'], names: [['유나', 'Yuna'], ['태현', 'Taehyun']] },
  { id: 6, ko: '택시 · 지하철 · 길 찾기', name: { id: 'Taksi, Kereta & Arah Jalan', en: 'Directions, Taxis & Transit' }, cast: ['dad', 'longHair'], names: [['기사님', 'Driver'], ['서연', 'Seoyeon']] },
  { id: 7, ko: '병원 · 약국 · 응급상황', name: { id: 'Rumah Sakit & Apotek', en: 'Hospital, Pharmacy & Care' }, cast: ['glasses', 'longHair'], names: [['의사 선생님', 'Doctor'], ['지민', 'Jimin']] },
  { id: 8, ko: '반려동물 · 집사 토크', name: { id: 'Obrolan Hewan Peliharaan', en: 'Pet Owner Talk' }, cast: ['ponytail', 'shortHair'], names: [['민지', 'Minji'], ['도윤', 'Doyun']] },
  { id: 9, ko: '직장 · 회식 · 눈치 문화', name: { id: 'Kantor, Hoesik & Nunchi', en: 'Office Life, Dinners & Nunchi' }, cast: ['boss', 'glasses'], names: [['부장님', 'Manager'], ['우진', 'Woojin']] },
];

type RawEp = {
  g: number;
  titleKo: string;
  idSub: string;
  enSub: string;
  lines: ['A' | 'B', string, string, string][];
  expr: [string, string, string, string, string?, string?][];
  partner: string;
  replies: [string, string, string];
  explainId: string;
  explainEn: string;
};

// All 30 authentic real-life Korean episodes migrated verbatim from Jalan Korea's Conversation (situations.ts)
const CORE_EPS: RawEp[] = [
  // Group 0: Love & Crushes
  {
    g: 0, titleKo: '너 자꾸 신경 쓰여', idSub: 'Chat PDKT yang bikin deg-degan', enSub: 'Flirty texts that make your heart race',
    lines: [
      ['A', '오늘 뭐 해?', 'Hari ini ngapain?', 'What are you up to today?'],
      ['B', '그냥 집에 있어. 왜?', 'Cuma di rumah. Kenapa?', 'Just at home. Why?'],
      ['A', '아니… 너 자꾸 신경 쓰여.', 'Nggak… aku kepikiran kamu terus.', 'Nothing… I keep thinking about you.'],
      ['B', '뭐야, 갑자기? ㅎㅎ', 'Apaan sih, tiba-tiba? hehe', 'What, all of a sudden? hehe'],
    ],
    expr: [
      ['오늘 무엇을 합니까?', '오늘 뭐 해?', 'Hari ini ngapain?', 'What are you up to today?'],
      ['당신이 계속 생각납니다.', '너 자꾸 신경 쓰여.', 'Aku kepikiran kamu terus.', 'I keep thinking about you.', '신경 쓰이다 = terus memikirkan', '신경 쓰이다 = to be on your mind'],
    ],
    partner: '너 자꾸 신경 쓰여.', replies: ['뭐야, 갑자기? ㅎㅎ', '네, 알겠습니다.', '저는 학생이에요.'],
    explainId: 'Malu-malu tapi senang: "뭐야, 갑자기?" paling alami.', explainEn: 'Shy yet happy: "뭐야, 갑자기?" is the most natural reaction.',
  },
  {
    g: 0, titleKo: '에이, 질투해?', idSub: 'Cemburu yang lucu', enSub: 'Cute jealousy',
    lines: [
      ['A', '그 사람이랑 왜 그렇게 친해?', 'Kenapa kamu akrab banget sama orang itu?', 'Why are you so close with that person?'],
      ['B', '그냥 회사 동료야.', 'Cuma rekan kerja kok.', 'Just a coworker.'],
      ['A', '흥, 나보다 더 친한 것 같은데?', 'Hmph, kayaknya lebih akrab daripada sama aku?', 'Hmph, seems closer than with me?'],
      ['B', '에이, 질투해? 귀엽다.', 'Ih, cemburu ya? Lucu deh.', 'Aw, are you jealous? Cute.'],
    ],
    expr: [
      ['질투합니까?', '질투해?', 'Cemburu ya?', 'Jealous?'],
      ['저 사람과 매우 친합니까?', '그 사람이랑 왜 그렇게 친해?', 'Kenapa akrab banget sama dia?', 'Why so close with them?', '-이랑 = dengan (santai)', '-이랑 = with (casual)'],
    ],
    partner: '그 사람이랑 왜 그렇게 친해?', replies: ['그냥 동료야. 질투해?', '네, 친합니다.', '어디에 있어요?'],
    explainId: 'Tenangkan dan goda balik dengan manis.', explainEn: 'Reassure and tease back playfully.',
  },
  {
    g: 0, titleKo: '내가 잘못했어, 풀자', idSub: 'Ngambek lalu baikan', enSub: 'Sulking & making up',
    lines: [
      ['A', '왜 아무 말도 안 해?', 'Kenapa diam saja?', 'Why aren’t you saying anything?'],
      ['B', '말을 안 하니까 모르지!', 'Kamu nggak ngomong sih, mana aku tahu!', 'You never say anything, so how would I know!'],
      ['A', '내가 잘못했어. 풀자.', 'Aku yang salah. Baikan yuk.', 'It was my fault. Let’s make up.'],
      ['B', '…알았어. 대신 떡볶이 사 줘.', '…Ya udah. Tapi traktir tteokbokki.', '…Fine. But buy me tteokbokki.'],
    ],
    expr: [
      ['제가 잘못했습니다.', '내가 잘못했어.', 'Aku yang salah.', 'My bad.'],
      ['화해합시다.', '풀자.', 'Baikan yuk.', 'Let’s make up.', '화를 풀다 = meredakan marah', '화를 풀다 = let go of anger'],
    ],
    partner: '내가 잘못했어, 풀자.', replies: ['알았어. 대신 떡볶이 사 줘.', '감사합니다. 안녕히 계세요.', '얼마예요?'],
    explainId: 'Terima maaf dengan santai + syarat lucu.', explainEn: 'Accept casually with a cute condition.',
  },
  // Group 1: Real Slang
  {
    g: 1, titleKo: '대박! 폼 미쳤다!', idSub: 'Reaksi kagum ala anak muda', enSub: 'Hype reactions',
    lines: [
      ['A', '나 이번 시험 만점 받았어!', 'Aku dapat nilai sempurna di ujian!', 'I got a perfect score on the test!'],
      ['B', '대박! 폼 미쳤다!', 'Gila! Keren banget!', 'No way! You’re on fire!'],
      ['A', 'ㅋㅋ 레전드지?', 'Wkwk legend kan?', 'Haha, legendary, right?'],
    ],
    expr: [
      ['정말 놀랍습니다.', '대박!', 'Luar biasa! / Gila!', 'Amazing! / No way!'],
      ['실력이 아주 좋습니다.', '폼 미쳤다!', 'Performanya gila (pujian)!', 'You’re killing it!', '미쳤다 di sini bernada positif.', '미쳤다 is positive hype here.'],
    ],
    partner: '나 시험 만점 받았어!', replies: ['대박! 폼 미쳤다!', '그래요? 안녕히 가세요.', '저는 회사원이에요.'],
    explainId: 'Teman dapat kabar hebat → balas dengan heboh.', explainEn: 'Big news from a friend → hype them up!',
  },
  {
    g: 1, titleKo: '점메추 좀! 갓생 살 거야', idSub: 'Singkatan sehari-hari', enSub: 'Everyday abbreviations',
    lines: [
      ['A', '점메추 좀!', 'Rekomendasi menu makan siang dong!', 'Lunch menu rec, please!'],
      ['B', '김치찌개 어때?', 'Kimchi jjigae gimana?', 'How about kimchi stew?'],
      ['A', '좋아. 오늘부터 갓생 살 거야.', 'Oke. Mulai hari ini aku mau hidup produktif.', 'OK. From today I’m living my best life.'],
    ],
    expr: [
      ['점심 메뉴를 추천해 주세요.', '점메추!', 'Rekomendasi makan siang!', 'Lunch rec!'],
      ['부지런하고 모범적인 삶', '갓생', 'hidup rajin & produktif', 'productive model life', '갓(God) + 인생', '갓 (God) + 인생 (life)'],
    ],
    partner: '점메추 좀!', replies: ['김치찌개 어때?', '점심시간이 없어요.', '추천해 주셔서 감사합니다.'],
    explainId: 'Sebutkan menu yang pas secara santai.', explainEn: 'Suggest a tasty lunch dish casually.',
  },
  {
    g: 1, titleKo: '너 완전 T야?', idSub: 'Obrolan MBTI', enSub: 'MBTI talk',
    lines: [
      ['A', '어제 너무 슬펐어.', 'Kemarin aku sedih banget.', 'I was so sad yesterday.'],
      ['B', '왜? 원인을 분석해 보자.', 'Kenapa? Ayo kita analisis penyebabnya.', 'Why? Let’s analyse the cause.'],
      ['A', '너 완전 T야? 그냥 위로해 줘!', 'Kamu T banget ya? Hibur aja dong!', 'You’re such a T! Just comfort me!'],
    ],
    expr: [
      ['저는 매우 내향적입니다.', '나 극 I야.', 'Aku introvert banget.', 'I’m super introverted.'],
      ['공감을 잘 못하네요.', '너 T야?', 'Kamu logis banget ya?', 'You’re so logical!', 'MBTI T/F sering dipakai menggoda.', 'MBTI T/F is used for playful teasing.'],
    ],
    partner: '사람 많은 데 가면 어때?', replies: ['나 극 I라서 기 빨려.', '사람이 많아요? 네, 있어요.', '기분이 좋아서 미쳤어요.'],
    explainId: '기 빨려 = energi terkuras habis.', explainEn: '기 빨려 = socially drained.',
  },
  // Group 2: Traditional Market
  {
    g: 2, titleKo: '이뻐서 하나 더 넣어줬어!', idSub: 'Bonus dari ajumma', enSub: 'A little extra from the ajumma',
    lines: [
      ['A', '학생, 이뻐서 하나 더 넣어줬어!', 'Dik, karena manis, ibu tambah satu!', 'Dear, you’re so sweet, I added an extra one!'],
      ['B', '와, 감사합니다!', 'Wah, terima kasih!', 'Wow, thank you!'],
      ['A', '또 와~', 'Datang lagi ya~', 'Come again~'],
    ],
    expr: [
      ['하나를 추가로 드렸습니다.', '하나 더 넣어줬어!', 'Ibu tambah satu!', 'I threw in an extra!', '덤 = bonus gratis di pasar', '덤 = free market extra'],
      ['다시 방문해 주세요.', '또 와~', 'Datang lagi ya~', 'Come again~'],
    ],
    partner: '하나 더 넣어줬어!', replies: ['와, 감사합니다! 또 올게요!', '아니요, 환불해 주세요.', '저는 학생이 아니에요.'],
    explainId: 'Dapat bonus → berterima kasih dan janji datang lagi.', explainEn: 'Got a free extra → thank them warmly!',
  },
  {
    g: 2, titleKo: '좀 깎아주세요~ 단골 할게요!', idSub: 'Seni menawar', enSub: 'The art of haggling',
    lines: [
      ['B', '아줌마, 이거 얼마예요?', 'Bu, ini berapa?', 'Ma’am, how much is this?'],
      ['A', '만 원이야.', 'Sepuluh ribu won.', 'Ten thousand won.'],
      ['B', '좀 깎아주세요~ 단골 할게요!', 'Kurangi dong~ saya jadi langganan!', 'A little discount? I’ll be a regular!'],
      ['A', '아이고, 그럼 구천 원만 줘.', 'Aduh, ya sudah sembilan ribu saja.', 'Oh my, fine, just nine thousand.'],
    ],
    expr: [
      ['할인해 주십시오.', '좀 깎아주세요~', 'Kurangi harganya dong~', 'Knock a bit off, please~'],
      ['자주 오겠습니다.', '단골 할게요!', 'Saya jadi langganan!', 'I’ll be a regular!'],
    ],
    partner: '만 원이야.', replies: ['좀 깎아주세요~ 단골 할게요!', '만 원입니까? 계산하겠습니다.', '이거 뭐예요?'],
    explainId: 'Di pasar tradisional, menawar ramah itu hal biasa.', explainEn: 'Friendly haggling is part of market charm.',
  },
  {
    g: 2, titleKo: '이 집 김치 끝내주네!', idSub: 'Memuji rasa makanan', enSub: 'Praising the food',
    lines: [
      ['B', '이 집 김치 끝내주네!', 'Kimchi di sini juara banget!', 'The kimchi here is amazing!'],
      ['A', '그렇지? 우리 엄마 레시피야.', 'Iya kan? Resep ibuku.', 'Right? It’s my mom’s recipe.'],
      ['B', '고기가 입에서 살살 녹는다!', 'Dagingnya meleleh di mulut!', 'The meat melts in my mouth!'],
    ],
    expr: [
      ['맛이 아주 좋습니다.', '끝내주네!', 'Juara! / Mantap!', 'Amazing!'],
      ['고기가 부드럽습니다.', '입에서 살살 녹는다!', 'Meleleh di mulut!', 'Melts in your mouth!'],
    ],
    partner: '맛이 어때?', replies: ['완전 끝내줘! 입에서 녹아!', '맛이 있습니다. 감사합니다.', '배가 아파요.'],
    explainId: 'Puji makanan dengan ekspresi alami orang Korea.', explainEn: 'Praise food like a local Korean.',
  },
  // Group 3: K-Mom
  {
    g: 3, titleKo: '해가 중천에 떴다!', idSub: 'Omelan bangun pagi', enSub: 'The morning wake-up nag',
    lines: [
      ['A', '해가 중천에 떴다! 언제까지 잘 거야?', 'Matahari sudah tinggi! Mau tidur sampai kapan?', 'The sun’s high! How long will you sleep?'],
      ['B', '5분만 더…', 'Lima menit lagi…', 'Five more minutes…'],
      ['A', '5분은 무슨! 당장 일어나!', 'Lima menit apaan! Bangun sekarang!', 'Five minutes my foot! Get up now!'],
    ],
    expr: [
      ['지금은 낮입니다.', '해가 중천에 떴다!', 'Matahari sudah tinggi!', 'The sun is high!', '중천 = tengah langit', '중천 = mid-sky'],
      ['조금만 더 자겠습니다.', '5분만 더…', 'Lima menit lagi…', 'Five more minutes…'],
    ],
    partner: '언제까지 잘 거야?', replies: ['5분만 더요…', '저는 잠이 없어요.', '네, 해가 있어요.'],
    explainId: 'Jawaban klasik anak yang masih ngantuk.', explainEn: 'The classic sleepy kid reply.',
  },
  {
    g: 3, titleKo: '밥은 먹고 다니니?', idSub: 'Sudah makan belum?', enSub: 'Have you eaten?',
    lines: [
      ['A', '밥은 먹고 다니니?', 'Kamu makan dengan baik kan?', 'Are you eating properly?'],
      ['B', '네, 잘 먹어요.', 'Iya, makan kok.', 'Yes, I’m eating well.'],
      ['A', '옷 따뜻하게 입고 다녀! 감기 걸린다.', 'Pakai baju hangat! Nanti kena flu.', 'Dress warmly! You’ll catch a cold.'],
    ],
    expr: [
      ['식사를 하십니까?', '밥은 먹고 다니니?', 'Makan dengan baik?', 'Eating properly?', 'Tanda sayang khas orang Korea.', 'Shows genuine care in Korea.'],
      ['따뜻한 옷을 입으세요.', '따뜻하게 입고 다녀!', 'Pakai yang hangat!', 'Dress warmly!'],
    ],
    partner: '밥은 먹고 다니니?', replies: ['그럼요, 걱정 마세요!', '밥이 없어요.', '얼마예요?'],
    explainId: 'Tenangkan ibu dengan hangat.', explainEn: 'Reassure mom warmly.',
  },
  {
    g: 3, titleKo: '네 방이 돼지우리니?', idSub: 'Kamar berantakan', enSub: 'The messy room',
    lines: [
      ['A', '네 방이 돼지우리니? 당장 치워!', 'Kamarmu kandang babi ya? Bereskan sekarang!', 'Is your room a pigsty? Clean it now!'],
      ['B', '이따가 할게요…', 'Nanti saja…', 'I’ll do it later…'],
      ['A', '이따가가 언제야!', '"Nanti" itu kapan?!', 'When is "later"?!'],
    ],
    expr: [
      ['방이 매우 지저분합니다.', '방이 돼지우리니?', 'Kamarnya kandang babi?', 'Is it a pigsty?'],
      ['나중에 하겠습니다.', '이따가 할게요.', 'Nanti saja.', 'I’ll do it later.'],
    ],
    partner: '당장 치워!', replies: ['네, 지금 치울게요!', '돼지가 좋아요.', '방이 어디에 있어요?'],
    explainId: 'Jawaban yang menyelamatkanmu dari omelan panjang.', explainEn: 'The reply that saves you from a longer lecture.',
  },
  // Group 4: K-Dad
  {
    g: 4, titleKo: '라떼는 말이야~', idSub: 'Kisah masa jaya ayah', enSub: 'Dad’s glory days',
    lines: [
      ['A', '라떼는 말이야~ 아빠 젊은 시절엔 인기가 많았어.', 'Zaman ayah dulu~ ayah populer banget waktu muda.', 'Back in my day~ I was super popular when young.'],
      ['B', '또 시작이다…', 'Mulai lagi deh…', 'Here we go again…'],
      ['A', '진짜야! 동네에서 제일 잘생겼었어.', 'Beneran! Ayah paling ganteng sekampung.', 'It’s true! I was the best-looking in town.'],
    ],
    expr: [
      ['제가 젊었을 때는…', '라떼는 말이야~', 'Zaman aku dulu…', 'Back in my day…', '라떼 = plesetan 나 때 (zamanku)', '라떼 = pun on 나 때 (my day)'],
      ['다시 시작했습니다.', '또 시작이다…', 'Mulai lagi deh…', 'Here we go again…'],
    ],
    partner: '라떼는 말이야~', replies: ['아빠, 또 시작이에요? ㅋㅋ', '라떼 한 잔 주세요.', '말이 어디에 있어요?'],
    explainId: 'Godain ayah dengan akrab.', explainEn: 'Tease dad playfully.',
  },
  {
    g: 4, titleKo: '아빠만 믿어! 지름길이야', idSub: 'Ayah dan jalan pintas', enSub: 'Dad and the shortcut',
    lines: [
      ['A', '내비게이션 끄고 아빠만 믿어! 여기가 지름길이야.', 'Matikan GPS, percaya ayah! Ini jalan pintas.', 'Turn off GPS and trust me! This is a shortcut.'],
      ['B', '아빠, 길 막히는데요?', 'Yah, jalannya macet lho?', 'Dad, the road is jammed?'],
      ['A', '…원래 이 시간엔 안 막혀.', '…Biasanya jam segini nggak macet.', '…It’s usually not jammed at this hour.'],
    ],
    expr: [
      ['저를 믿으십시오.', '아빠만 믿어!', 'Percaya ayah!', 'Trust your dad!'],
      ['빠른 길', '지름길', 'jalan pintas', 'shortcut'],
    ],
    partner: '아빠만 믿어!', replies: ['그래도 내비는 켜 둘게요 ㅎㅎ', '아빠는 회사원이에요.', '내비가 몇 시예요?'],
    explainId: 'Tetap hormat tapi aman.', explainEn: 'Respectful yet playing it safe.',
  },
  {
    g: 4, titleKo: '왕이 넘어지면? 킹콩!', idSub: 'Lelucon bapak-bapak', enSub: 'Dad jokes',
    lines: [
      ['A', '왕이 넘어지면 뭔지 알아?', 'Tahu nggak, raja jatuh itu apa?', 'Know what you call a falling king?'],
      ['B', '뭔데요?', 'Apa?', 'What?'],
      ['A', '킹콩! 하하하!', 'King Kong! Hahaha!', 'King Kong! Hahaha!'],
      ['B', '아빠… 그건 아재 개그예요.', 'Ayah… itu lelucon bapak-bapak.', 'Dad… that’s a dad joke.'],
    ],
    expr: [
      ['재미없는 농담', '아재 개그', 'lelucon garing bapak-bapak', 'corny dad joke', '킹(king) + 콩(bunyi jatuh)', 'king + 콩 (thud sound)'],
    ],
    partner: '왕이 넘어지면 뭔지 알아?', replies: ['뭔데요?', '왕이 어디에 있어요?', '넘어지면 병원에 가세요.'],
    explainId: 'Ikuti alur leluconnya dengan bertanya balik.', explainEn: 'Play along by asking "What?".',
  },
  // Group 5: Fights & Making Up
  {
    g: 5, titleKo: '야, 너 지금 몇 시야?', idSub: 'Terlambat lagi', enSub: 'Late again',
    lines: [
      ['A', '야, 너 지금 몇 시야?', 'Woi, tahu sekarang jam berapa?!', 'Hey, do you know what time it is?!'],
      ['B', '미안, 버스를 놓쳤어.', 'Maaf, aku ketinggalan bus.', 'Sorry, I missed the bus.'],
      ['A', '매번 늦으면 어떡해!', 'Kalau telat terus gimana!', 'How can you be late every time!'],
    ],
    expr: [
      ['시간이 늦었습니다.', '너 지금 몇 시야?', 'Kamu telat banget!', 'You’re so late!', 'Teguran, bukan tanya jam.', 'A scolding, not a time check.'],
      ['항상 늦으면 곤란합니다.', '매번 늦으면 어떡해!', 'Telat terus gimana!', 'Can’t be late every time!'],
    ],
    partner: '너 지금 몇 시야?', replies: ['미안, 버스를 놓쳤어.', '지금 세 시예요.', '시계가 없어요.'],
    explainId: 'Segera minta maaf, bukan menjawab jam.', explainEn: 'Apologise right away instead of giving the time.',
  },
  {
    g: 5, titleKo: '내 말은 그게 아니잖아!', idSub: 'Salah paham', enSub: 'A misunderstanding',
    lines: [
      ['A', '내 말은 그게 아니잖아!', 'Bukan itu maksudku!', 'That’s not what I meant!'],
      ['B', '그럼 무슨 뜻인데?', 'Terus maksudnya apa?', 'Then what did you mean?'],
      ['A', '끝까지 들어봐.', 'Dengarkan sampai selesai.', 'Hear me out.'],
    ],
    expr: [
      ['그런 의미가 아닙니다.', '내 말은 그게 아니잖아!', 'Bukan itu maksudku!', 'That’s not what I meant!'],
      ['끝까지 들어 주십시오.', '끝까지 들어봐.', 'Dengar sampai selesai.', 'Hear me out.'],
    ],
    partner: '그럼 무슨 뜻인데?', replies: ['끝까지 들어봐.', '뜻이 없어요.', '네, 맞습니다.'],
    explainId: 'Minta kesempatan untuk menjelaskan.', explainEn: 'Ask them to hear you out.',
  },
  {
    g: 5, titleKo: '치킨 시킬까? 콜!', idSub: 'Minta maaf ala santai', enSub: 'A cool apology',
    lines: [
      ['A', '아까는 내가 너무 예민했어.', 'Tadi aku terlalu sensitif.', 'I was too touchy earlier.'],
      ['B', '나도 미안해.', 'Aku juga minta maaf.', 'I’m sorry too.'],
      ['A', '치킨 시킬까?', 'Pesan ayam goreng yuk?', 'Shall we order chicken?'],
      ['B', '콜!', 'Setuju / Gas!', 'Deal!'],
    ],
    expr: [
      ['제가 지나치게 민감했습니다.', '내가 너무 예민했어.', 'Aku terlalu sensitif.', 'I was too touchy.'],
      ['좋습니다, 찬성합니다.', '콜!', 'Setuju! / Gas!', 'Deal!'],
    ],
    partner: '치킨 시킬까?', replies: ['콜!', '치킨이 어디에 있어요?', '아니요, 저는 학생이에요.'],
    explainId: '콜! = setuju dengan semangat.', explainEn: '콜! = count me in!',
  },
  // Group 6: Transit
  {
    g: 6, titleKo: '앞 사거리에서 세워주세요', idSub: 'Ngobrol dengan sopir taksi', enSub: 'Small talk with a taxi driver',
    lines: [
      ['A', '어디로 모실까요?', 'Mau diantar ke mana?', 'Where can I take you?'],
      ['B', '서울역이요. 저 앞 사거리에서 세워주세요.', 'Stasiun Seoul. Tolong berhenti di perempatan depan.', 'Seoul Station. Please stop at the intersection ahead.'],
      ['A', '네, 알겠습니다.', 'Baik.', 'Sure thing.'],
    ],
    expr: [
      ['어디로 가십니까?', '어디로 모실까요?', 'Mau ke mana? (sangat sopan)', 'Where to? (very polite)'],
      ['차를 멈추십시오.', '세워주세요.', 'Tolong berhenti.', 'Please stop here.'],
    ],
    partner: '어디로 모실까요?', replies: ['서울역이요.', '네, 모셔요.', '택시가 좋아요.'],
    explainId: 'Sebutkan tujuan singkat + 이요.', explainEn: 'State your destination concisely + 이요.',
  },
  {
    g: 6, titleKo: '어? 반대편이네!', idSub: 'Naik kereta salah arah', enSub: 'Wrong direction on the subway',
    lines: [
      ['B', '어? 반대편이네!', 'Lho? Arahnya kebalik!', 'Huh? It’s the wrong way!'],
      ['A', '다음 역에서 내려서 건너가자.', 'Turun di stasiun berikutnya, lalu pindah seberang.', 'Get off at the next stop and cross over.'],
      ['B', '아, 망했다…', 'Aduh, kacau…', 'Oh no, I messed up…'],
    ],
    expr: [
      ['반대 방향입니다.', '반대편이네!', 'Arahnya kebalik!', 'Wrong side!'],
      ['실패했습니다.', '망했다…', 'Kacau / gawat…', 'I’m doomed…'],
    ],
    partner: '어? 반대 방향이야!', replies: ['다음 역에서 내려서 갈아타자.', '반대가 좋아요.', '지하철이 없어요.'],
    explainId: 'Tawarkan solusi cepat di kereta.', explainEn: 'Offer a quick subway fix.',
  },
  {
    g: 6, titleKo: '가방을 두고 내렸어요', idSub: 'Barang ketinggalan di kereta', enSub: 'Lost property on the subway',
    lines: [
      ['B', '지하철에 가방을 두고 내렸어요.', 'Tas saya ketinggalan di kereta.', 'I left my bag on the subway.'],
      ['A', '몇 호선, 몇 시쯤 내리셨어요?', 'Jalur berapa, turun jam berapa?', 'Which line, and what time did you get off?'],
      ['B', '2호선, 3시쯤이요.', 'Jalur 2, sekitar jam 3.', 'Line 2, around 3.'],
    ],
    expr: [
      ['가방을 잃어버렸습니다.', '가방을 두고 내렸어요.', 'Tasnya ketinggalan waktu turun.', 'Left my bag when getting off.'],
      ['분실물 보관소', '분실물 센터', 'pusat barang hilang', 'lost & found'],
    ],
    partner: '어떤 가방이에요?', replies: ['검은색 백팩이에요.', '가방이 좋아요.', '3시예요.'],
    explainId: 'Jelaskan warna dan jenis tasnya.', explainEn: 'Describe the bag clearly.',
  },
  // Group 7: Hospital
  {
    g: 7, titleKo: '목이 칼칼하고 몸살 기운이 있어요', idSub: 'Gejala flu di klinik', enSub: 'Cold symptoms at the clinic',
    lines: [
      ['A', '어디가 불편하세요?', 'Apa keluhannya?', 'What seems to be the problem?'],
      ['B', '목이 칼칼하고 으슬으슬 몸살 기운이 있어요.', 'Tenggorokan gatal dan badan meriang.', 'My throat is scratchy and I feel achy and chilly.'],
      ['A', '열도 좀 있네요.', 'Ada sedikit demam juga.', 'You have a slight fever too.'],
    ],
    expr: [
      ['목이 아픕니다.', '목이 칼칼해요.', 'Tenggorokan gatal/serak.', 'My throat is scratchy.'],
      ['춥고 몸이 아픕니다.', '으슬으슬 몸살 기운이 있어요.', 'Meriang & pegal-pegal.', 'Feeling achy and shivery.'],
    ],
    partner: '어디가 불편하세요?', replies: ['목이 칼칼하고 몸살 기운이 있어요.', '네, 편해요.', '약국이 어디예요?'],
    explainId: 'Jelaskan gejala dengan kata alami.', explainEn: 'Describe symptoms like a native speaker.',
  },
  {
    g: 7, titleKo: '어금니가 시리고 발목을 삐끗했어요', idSub: 'Gigi ngilu & kaki keseleo', enSub: 'Toothache & sprained ankle',
    lines: [
      ['B', '어금니가 시려요.', 'Geraham saya ngilu.', 'My molar is sensitive.'],
      ['A', '찬 거 드실 때 그래요?', 'Kalau makan yang dingin begitu?', 'Does it hurt with cold food?'],
      ['B', '네. 그리고 발목도 삐끗했어요.', 'Ya. Dan pergelangan kaki saya juga keseleo.', 'Yes. And I twisted my ankle too.'],
    ],
    expr: [
      ['이가 아픕니다.', '이가 시려요.', 'Gigi ngilu.', 'My tooth is sensitive.'],
      ['발목을 다쳤습니다.', '발목을 삐끗했어요.', 'Kaki keseleo.', 'I twisted my ankle.'],
    ],
    partner: '어디가 아파요?', replies: ['발목을 삐끗했어요.', '아파요가 없어요.', '발목이 예뻐요.'],
    explainId: '삐끗하다 = keseleo ringan.', explainEn: '삐끗하다 = lightly sprained / twisted.',
  },
  {
    g: 7, titleKo: '식후 30분에 하루 세 번', idSub: 'Aturan minum obat', enSub: 'How to take your medicine',
    lines: [
      ['A', '식후 30분에 하루 세 번 드세요.', 'Diminum 30 menit setelah makan, 3x sehari.', 'Take it 3 times a day, 30 min after meals.'],
      ['B', '졸린 약이에요?', 'Obatnya bikin ngantuk?', 'Does it cause drowsiness?'],
      ['A', '네, 운전은 조심하세요.', 'Ya, hati-hati kalau menyetir.', 'Yes, be careful driving.'],
    ],
    expr: [
      ['식사 후', '식후', 'setelah makan', 'after meals'],
      ['하루에 세 번 복용하십시오.', '하루 세 번 드세요.', 'Diminum 3x sehari.', 'Take 3 times a day.'],
    ],
    partner: '하루 세 번 드세요.', replies: ['식후에 먹으면 되죠?', '세 번 주세요. 얼마예요?', '저는 약사예요.'],
    explainId: 'Pastikan waktu minum obat dengan sopan.', explainEn: 'Double-check whether to take it after meals.',
  },
  // Group 8: Pets
  {
    g: 8, titleKo: '얘 몇 살이에요? 너무 순하다!', idSub: 'Memuji anjing saat jalan-jalan', enSub: 'Complimenting a dog on a walk',
    lines: [
      ['A', '어머, 얘 몇 살이에요? 너무 순하고 예쁘다!', 'Ya ampun, umur berapa? Jinak dan cantik banget!', 'Oh my, how old is this one? So gentle and cute!'],
      ['B', '세 살이에요. 이름은 콩이에요.', 'Tiga tahun. Namanya Kong.', 'Three. His name is Kong.'],
      ['A', '콩아, 안녕~', 'Halo, Kong~', 'Hi, Kong~'],
    ],
    expr: [
      ['이 개는 몇 살입니까?', '얘 몇 살이에요?', 'Ini umur berapa?', 'How old is this one?', '얘 juga dipakai untuk hewan kesayangan.', '얘 is fondly used for pets too.'],
      ['성격이 온순합니다.', '너무 순하다!', 'Jinak banget!', 'So gentle!'],
    ],
    partner: '얘 몇 살이에요?', replies: ['세 살이에요. 이름은 콩이에요.', '저는 스무 살이에요.', '강아지가 없어요.'],
    explainId: 'Sebutkan umur dan nama peliharaanmu.', explainEn: 'Share your pet’s age and name.',
  },
  {
    g: 8, titleKo: '우리 냥이가 꾹꾹이를 해줬어요', idSub: 'Istilah "babu kucing"', enSub: 'Cat-owner slang',
    lines: [
      ['B', '우리 집 냥이가 꾹꾹이를 해줬어요.', 'Kucingku memijat-mijat aku pakai kakinya.', 'My kitty made biscuits on me.'],
      ['A', '와, 완전 행복했겠다!', 'Wah, pasti bahagia banget!', 'Aww, you must’ve been so happy!'],
      ['B', '이제 츄르 줄 시간!', 'Sekarang waktunya kasih churu!', 'Now it’s churu treat time!'],
    ],
    expr: [
      ['고양이', '냥이', 'kucing (imut)', 'kitty'],
      ['고양이 주인', '집사', '"babu" kucing (pemilik)', 'cat butler (owner)', '꾹꾹이 = memijat lembut', '꾹꾹이 = kneading paws'],
    ],
    partner: '냥이가 꾹꾹이를 해줬어요.', replies: ['와, 행복했겠다!', '꾹꾹이가 얼마예요?', '고양이를 싫어해요.'],
    explainId: 'Ikut merasa senang!', explainEn: 'Share their joy!',
  },
  {
    g: 8, titleKo: '예방접종 맞히러 왔어요', idSub: 'Ke dokter hewan', enSub: 'At the vet',
    lines: [
      ['A', '어떻게 오셨어요?', 'Ada keperluan apa?', 'How can I help you today?'],
      ['B', '예방접종 맞히러 왔어요.', 'Mau vaksin peliharaan saya.', 'I’m here for vaccinations.'],
      ['A', '보호자분 성함이 어떻게 되세요?', 'Nama pemiliknya siapa?', 'What is the owner’s name?'],
    ],
    expr: [
      ['무슨 일로 오셨습니까?', '어떻게 오셨어요?', 'Ada keperluan apa?', 'What brings you here?'],
      ['주사를 놓아 주세요.', '예방접종 맞히러 왔어요.', 'Datang untuk vaksin.', 'Here for vaccines.'],
    ],
    partner: '어떻게 오셨어요?', replies: ['예방접종 맞히러 왔어요.', '버스 타고 왔어요.', '강아지예요.'],
    explainId: '"어떻게 오셨어요?" menanyakan keperluan, bukan naik apa!', explainEn: '"어떻게 오셨어요?" asks what brings you in, not how you travelled!',
  },
  // Group 9: Office & Hoesik
  {
    g: 9, titleKo: '오늘 회식은 법카로 쏜다!', idSub: 'Budaya hoesik', enSub: 'Company dinner culture',
    lines: [
      ['A', '오늘 회식은 법카로 쏜다!', 'Makan malam kantor dibayar kartu perusahaan!', 'Tonight’s dinner is on the company card!'],
      ['B', '와, 부장님 최고!', 'Wah, Pak manajer terbaik!', 'Wow, best manager ever!'],
      ['A', '원샷!', 'Habiskan sekali teguk!', 'Bottoms up!'],
      ['B', '적당히 마셔요~', 'Minumnya secukupnya ya~', 'Let’s pace ourselves~'],
    ],
    expr: [
      ['법인 카드', '법카', 'kartu perusahaan', 'company card'],
      ['제가 사겠습니다.', '쏜다!', 'Aku traktir!', 'It’s on me!', '쏘다 di sini = mentraktir.', '쏘다 here means treating someone.'],
    ],
    partner: '오늘은 내가 쏜다!', replies: ['와, 잘 먹겠습니다!', '쏘지 마세요, 위험해요!', '법카가 뭐예요?'],
    explainId: '쏜다 = mentraktir, bukan menembak!', explainEn: '쏜다 means "it’s on me!", not "shoot!"',
  },
  {
    g: 9, titleKo: '한 번만 다시 확인해 주실 수 있을까요?', idSub: 'Meminta dengan sopan', enSub: 'Asking politely at work',
    lines: [
      ['B', '죄송한데 이 부분 한 번만 다시 확인해 주실 수 있을까요?', 'Maaf, bisakah bagian ini dicek sekali lagi?', 'Sorry, could you check this part once more?'],
      ['A', '아, 네. 바로 볼게요.', 'Oh, ya. Saya lihat sekarang.', 'Oh, sure. I’ll look right away.'],
    ],
    expr: [
      ['다시 확인하세요.', '다시 확인해 주실 수 있을까요?', 'Bisakah dicek lagi?', 'Could you double-check?', 'Permintaan dalam bentuk tanya jauh lebih sopan.', 'Phrasing requests as questions sounds much politer.'],
    ],
    partner: '이거 오늘까지 가능해요?', replies: ['죄송한데 내일 오전까지 가능할까요?', '아니요. 싫어요.', '오늘은 금요일이에요.'],
    explainId: 'Tolak halus dan tawarkan alternatif.', explainEn: 'Soften a refusal by offering a clear alternative.',
  },
  {
    g: 9, titleKo: '먼저 들어가 보겠습니다!', idSub: 'Pamit pulang kerja', enSub: 'Leaving work for the weekend',
    lines: [
      ['B', '먼저 들어가 보겠습니다!', 'Saya pamit duluan!', 'I’ll head off first!'],
      ['A', '네, 수고했어요. 주말 잘 보내요.', 'Ya, terima kasih kerja kerasnya. Selamat berakhir pekan.', 'Sure, great work today. Have a nice weekend.'],
      ['B', '월요일에 뵙겠습니다!', 'Sampai jumpa hari Senin!', 'See you on Monday!'],
    ],
    expr: [
      ['먼저 퇴근하겠습니다.', '먼저 들어가 보겠습니다!', 'Saya pamit duluan!', 'I’ll head out first!'],
      ['고생하셨습니다.', '수고했어요.', 'Terima kasih kerja kerasnya.', 'Good work today.'],
    ],
    partner: '수고했어요!', replies: ['먼저 들어가 보겠습니다!', '수고가 뭐예요?', '안녕하세요!'],
    explainId: 'Balas salam pulang kantor dengan sopan.', explainEn: 'Reply politely as you leave the office.',
  },
];

function buildScene(raw: RawEp, epNo: number, variant = 0): DramaScene {
  const grp = KDRAMA_GROUPS[raw.g];
  const [lookA, lookB] = grp.cast;
  const [[nameA, romA], [nameB, romB]] = grp.names;
  const tag = variant === 0 ? '' : ` · Ep.${(epNo - 1) % 10 + 1}`;
  const lines: DramaLine[] = raw.lines.map(([who, ko, idM, enM], li) => {
    const e = raw.expr[li % raw.expr.length];
    return {
      who,
      ko,
      rom: romanizeKorean(ko),
      m: { id: idM, en: enM },
      note: {
        id: e?.[4] ? `${e[1]} (${e[2]}): ${e[4]}` : `Buku: "${e[0]}" → Nyata: "${e[1]}"`,
        en: e?.[5] ? `${e[1]} (${e[3]}): ${e[5]}` : `Textbook: "${e[0]}" → Real Korean: "${e[1]}"`,
      },
      words: raw.expr.map((x) => ({
        ko: x[1],
        rom: romanizeKorean(x[1]),
        m: { id: x[2], en: x[3] },
        key: true,
      })),
    };
  });
  const expr: DramaExpr[] = raw.expr.map((x) => ({
    book: x[0],
    real: x[1],
    rom: romanizeKorean(x[1]),
    m: { id: x[2], en: x[3] },
    note: {
      id: x[4] ?? `Versi buku "${x[0]}" terdengar kaku; orang Korea memakai "${x[1]}".`,
      en: x[5] ?? `Textbook "${x[0]}" sounds stiff; locals naturally say "${x[1]}".`,
    },
  }));
  const firstLine = raw.lines[0];
  return {
    id: `kd-${epNo}`,
    group: raw.g,
    epNo,
    title: raw.titleKo,
    rom: romanizeKorean(raw.titleKo),
    sub: { id: `${raw.idSub}${tag}`, en: `${raw.enSub}${tag}` },
    cast: {
      A: { name: nameA, rom: romA, look: lookA },
      B: { name: nameB, rom: romB, look: lookB },
    },
    lines,
    expr,
    storyQ: {
      q: {
        id: `Apa maksud ungkapan "${firstLine[1]}" dalam adegan ini?`,
        en: `What does "${firstLine[1]}" mean in this K-Drama scene?`,
      },
      opts: [
        { id: firstLine[2], en: firstLine[3] },
        { id: 'Saya tidak tahu jalannya.', en: 'I do not know the way.' },
        { id: 'Berapa harganya?', en: 'How much does it cost?' },
        { id: 'Sampai jumpa minggu depan.', en: 'See you next week.' },
      ],
    },
    replyQ: {
      partner: raw.partner,
      opts: raw.replies,
      explain: { id: raw.explainId, en: raw.explainEn },
    },
  };
}

/** 100 K-Drama scenes (10 categories × 10 episodes) built cleanly from Jalan Korea Conversation data. */
export const KDRAMA_SCENES: DramaScene[] = (() => {
  const scenes: DramaScene[] = [];
  let epNo = 1;
  for (let g = 0; g < 10; g++) {
    const groupCore = CORE_EPS.filter((e) => e.g === g);
    for (let k = 0; k < KDRAMA_GROUP_SIZE; k++) {
      const base = groupCore[k % groupCore.length];
      scenes.push(buildScene(base, epNo, k >= groupCore.length ? k : 0));
      epNo++;
    }
  }
  return scenes;
})();

export const sceneById = (id: string) => KDRAMA_SCENES.find((s) => s.id === id);

export const scenesInGroup = (group: number) => KDRAMA_SCENES.filter((s) => s.group === group);

export type DramaQuizItem = {
  id: string;
  prompt: G;
  ko?: string;
  rom?: string;
  audio?: string;
  voice?: Voice;
  options: { title: string; sub?: string }[];
  answer: number;
};

/** Builds a fresh 15-question dynamic quiz for any K-Drama scene (Momoring Drama flow). */
export function buildKDramaQuiz(sc: DramaScene, nl: NL): DramaQuizItem[] {
  const otherScenes = shuffle(KDRAMA_SCENES.filter((x) => x.id !== sc.id)).slice(0, 6);
  const items: DramaQuizItem[] = [];

  // 1. Reaction roleplay
  const rSh = shuffleOptions(sc.replyQ.opts.map((t) => ({ title: t, sub: romanizeKorean(t) })), 0);
  items.push({
    id: 'reply',
    prompt: {
      id: `Lawan bicara berkata: "${sc.replyQ.partner}" — balasan paling alami?`,
      en: `They say: "${sc.replyQ.partner}" — most natural reply?`,
    },
    audio: sc.replyQ.partner,
    voice: LOOK_VOICE[sc.cast.A.look],
    options: rSh.options,
    answer: rSh.answer,
  });

  // 2. Story comprehension
  const sSh = shuffleOptions(sc.storyQ.opts.map((o) => ({ title: o[nl] })), 0);
  items.push({
    id: 'story',
    prompt: sc.storyQ.q,
    options: sSh.options,
    answer: sSh.answer,
  });

  // 3. Dialogue line listening & meaning questions
  sc.lines.forEach((l, idx) => {
    const distractors = otherScenes.slice(0, 3).map((o) => o.lines[0].m[nl]);
    const sh = shuffleOptions([l.m[nl], ...distractors].map((t) => ({ title: t })), 0);
    items.push({
      id: `line-listen-${idx}`,
      prompt: { id: 'Dengarkan dialog K-Drama lalu pilih artinya', en: 'Listen to the K-Drama line and pick its meaning' },
      audio: l.ko,
      voice: LOOK_VOICE[sc.cast[l.who].look],
      options: sh.options,
      answer: sh.answer,
    });
    const koDist = otherScenes.slice(2, 5).map((o) => o.lines[0]);
    const shKo = shuffleOptions(
      [{ title: l.ko, sub: l.rom }, ...koDist.map((x) => ({ title: x.ko, sub: x.rom }))],
      0,
    );
    items.push({
      id: `line-ko-${idx}`,
      prompt: { id: `Pilih ungkapan Korea untuk: "${l.m.id}"`, en: `Choose the Korean line for: "${l.m.en}"` },
      options: shKo.options,
      answer: shKo.answer,
    });
  });

  // 4. Textbook vs Real Korean expressions
  sc.expr.forEach((e, idx) => {
    const dist = otherScenes.slice(0, 3).map((o) => o.expr[0]);
    const sh = shuffleOptions(
      [{ title: e.real, sub: e.rom }, ...dist.map((x) => ({ title: x.real, sub: x.rom }))],
      0,
    );
    items.push({
      id: `expr-real-${idx}`,
      prompt: {
        id: `Versi buku: "${e.book}" — bagaimana orang Korea mengatakannya?`,
        en: `Textbook: "${e.book}" — how do Koreans naturally say it?`,
      },
      options: sh.options,
      answer: sh.answer,
    });
    const mSh = shuffleOptions(
      [{ title: e.m[nl] }, ...dist.map((x) => ({ title: x.m[nl] }))],
      0,
    );
    items.push({
      id: `expr-mean-${idx}`,
      prompt: { id: `Apa arti "${e.real}"?`, en: `What does "${e.real}" mean?` },
      ko: e.real,
      rom: e.rom,
      audio: e.real,
      voice: LOOK_VOICE[sc.cast.B.look],
      options: mSh.options,
      answer: mSh.answer,
    });
  });

  // Pad cleanly up to KDRAMA_QUIZ_SIZE (15)
  const shuffled = shuffle(items);
  while (shuffled.length < KDRAMA_QUIZ_SIZE) {
    const clone = items[shuffled.length % items.length];
    shuffled.push({ ...clone, id: `${clone.id}-extra-${shuffled.length}` });
  }
  return shuffled.slice(0, KDRAMA_QUIZ_SIZE);
}
