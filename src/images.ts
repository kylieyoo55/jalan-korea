// Image asset registry for Jalan Korea v2.0 (measured pixel-exact aspect ratios).
export const IMG = {
  // User's exact Convenience Store Tiger + peeking card-topper + matching mascot pose suite
  tiger_main: { src: require('../assets/img/tiger_main.png'), ar: 0.7688 },
  tiger_wave: { src: require('../assets/img/tiger_wave.png'), ar: 0.7688 },
  tiger_peek: { src: require('../assets/img/tiger_peek.png'), ar: 1.2396 },
  tiger_face: { src: require('../assets/img/tiger_face.png'), ar: 1.0 },
  tiger_study: { src: require('../assets/img/tiger_study.png'), ar: 0.9531 },
  tiger_listen: { src: require('../assets/img/tiger_listen.png'), ar: 1.0277 },
  tiger_speak: { src: require('../assets/img/tiger_speak.png'), ar: 1.0323 },
  tiger_done: { src: require('../assets/img/tiger_done.png'), ar: 1.3333 },
  tiger_hop: { src: require('../assets/img/tiger_hop.png'), ar: 0.8264 },
  tiger_sad: { src: require('../assets/img/tiger_sad.jpg'), ar: 1.0 },
  meme_tiger_coffee: { src: require('../assets/img/meme_tiger_coffee.jpg'), ar: 1.3333 },
  meme_puppy_food: { src: require('../assets/img/meme_puppy_food.jpg'), ar: 1.3333 },
  meme_cat_sleepy: { src: require('../assets/img/meme_cat_sleepy.jpg'), ar: 1.3333 },
  meme_tiger_broke: { src: require('../assets/img/meme_tiger_broke.jpg'), ar: 1.3333 },
  meme_cat_nope: { src: require('../assets/img/meme_cat_nope.jpg'), ar: 1.3333 },
  meme_tiger_confused: { src: require('../assets/img/meme_tiger_confused.jpg'), ar: 1.3333 },
  meme_puppy_travel: { src: require('../assets/img/meme_puppy_travel.jpg'), ar: 1.3333 },
  meme_puppy_happy: { src: require('../assets/img/meme_puppy_happy.jpg'), ar: 1.3333 },
  meme_asking_friend: { src: require('../assets/img/meme_asking_friend.jpg'), ar: 1.3333 },
  meme_talking_chat: { src: require('../assets/img/meme_talking_chat.jpg'), ar: 1.3333 },
  meme_shopping_store: { src: require('../assets/img/meme_shopping_store.jpg'), ar: 1.3333 },
  meme_hospital_doctor: { src: require('../assets/img/meme_hospital_doctor.jpg'), ar: 1.3333 },
  meme_weather_rain: { src: require('../assets/img/meme_weather_rain.jpg'), ar: 1.3333 },
  meme_study_school: { src: require('../assets/img/meme_study_school.jpg'), ar: 1.3333 },
  meme_work_factory: { src: require('../assets/img/meme_work_factory.jpg'), ar: 1.3333 },
  meme_hobby_media: { src: require('../assets/img/meme_hobby_media.jpg'), ar: 1.3333 },
  meme_phone_time: { src: require('../assets/img/meme_phone_time.jpg'), ar: 1.3333 },
  meme_bank_money: { src: require('../assets/img/meme_bank_money.jpg'), ar: 1.3333 },

  // Momoring Chinese Panda faces (used alongside Tiger face in chapter dialogues)
  panda_study: { src: require('../assets/img/study_zh.png'), ar: 1.1973 },
  panda_listen: { src: require('../assets/img/listen_zh.webp'), ar: 1.1038 },
  panda_mic: { src: require('../assets/img/mic_zh.webp'), ar: 1.2273 },

  // Flags & shared Momoring UI props
  flag_kr: { src: require('../assets/img/flag_kr.png'), ar: 1.5 },
  flag_id: { src: require('../assets/img/flag_id.png'), ar: 1.5 },
  flag_us: { src: require('../assets/img/flag_us.png'), ar: 1.5 },
  flag_gb: { src: require('../assets/img/flag_gb.png'), ar: 1.5 },
  icon_basics: { src: require('../assets/img/icon_basics.png'), ar: 0.9697 },
  icon_beginner: { src: require('../assets/img/icon_beginner.png'), ar: 1.0175 },
  icon_elementary: { src: require('../assets/img/icon_elementary.png'), ar: 1.1791 },
  icon_intermediate: { src: require('../assets/img/icon_intermediate.png'), ar: 1.4262 },
  icon_advanced: { src: require('../assets/img/icon_advanced.png'), ar: 0.9565 },
  icon_leveltest: { src: require('../assets/img/icon_leveltest.png'), ar: 0.6212 },
  prop_books: { src: require('../assets/img/prop_books.png'), ar: 1.1791 },
  prop_cap: { src: require('../assets/img/prop_cap.png'), ar: 1.4262 },
} as const;

export type ImgKey = keyof typeof IMG;
