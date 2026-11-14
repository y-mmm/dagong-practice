import type { QuestionKind } from "@prisma/client";

export type CourseQuestionSeed = {
  id: string;
  lesson: number;
  source: string;
  sourceName: string;
  position: number;
  questionKind: QuestionKind;
  prompt: string;
  stem: string;
  options: string[];
  correctAnswer: string;
};

export const chaoxingVocabularyPoints: Record<string, { focusTerm: string; focusReading: string; focusMeaning: string }> = {
  "cx-44-01": { focusTerm: "乾き", focusReading: "かわき", focusMeaning: "干（乾く的连用形）" }, "cx-44-02": { focusTerm: "順序", focusReading: "じゅんじょ", focusMeaning: "顺序" }, "cx-44-03": { focusTerm: "縁起", focusReading: "えんぎ", focusMeaning: "吉凶的征兆" }, "cx-44-04": { focusTerm: "眠れ", focusReading: "ねむれ", focusMeaning: "能睡（眠る的可能形）" }, "cx-44-05": { focusTerm: "濃く", focusReading: "こく", focusMeaning: "浓地（濃い的连用形）" }, "cx-44-06": { focusTerm: "厚い", focusReading: "あつい", focusMeaning: "厚" }, "cx-44-07": { focusTerm: "危険", focusReading: "きけん", focusMeaning: "危险" }, "cx-44-08": { focusTerm: "嫌", focusReading: "いや", focusMeaning: "讨厌" }, "cx-44-09": { focusTerm: "涙", focusReading: "なみだ", focusMeaning: "眼泪" }, "cx-44-10": { focusTerm: "細い", focusReading: "ほそい", focusMeaning: "细" },
  "cx-45-01": { focusTerm: "係", focusReading: "かかり", focusMeaning: "负责人员、岗位" }, "cx-45-02": { focusTerm: "優勝", focusReading: "ゆうしょう", focusMeaning: "夺冠" }, "cx-45-03": { focusTerm: "キャンセル", focusReading: "きゃんせる", focusMeaning: "取消" }, "cx-45-04": { focusTerm: "無理", focusReading: "むり", focusMeaning: "勉强、不合理" }, "cx-45-05": { focusTerm: "保証", focusReading: "ほしょう", focusMeaning: "保证" }, "cx-45-06": { focusTerm: "119番", focusReading: "ひゃくじゅうきゅうばん", focusMeaning: "火警、急救电话" }, "cx-45-07": { focusTerm: "悩み", focusReading: "なやみ", focusMeaning: "烦恼" }, "cx-45-08": { focusTerm: "領収書", focusReading: "りょうしゅうしょ", focusMeaning: "收据" }, "cx-45-09": { focusTerm: "中止", focusReading: "ちゅうし", focusMeaning: "中止" }, "cx-45-10": { focusTerm: "場合", focusReading: "ばあい", focusMeaning: "情况、场合" },
  "cx-46-01": { focusTerm: "卒業", focusReading: "そつぎょう", focusMeaning: "毕业" }, "cx-46-02": { focusTerm: "原因", focusReading: "げんいん", focusMeaning: "原因" }, "cx-46-03": { focusTerm: "留守", focusReading: "るす", focusMeaning: "不在家" }, "cx-46-04": { focusTerm: "向かう", focusReading: "むかう", focusMeaning: "朝着、前往" }, "cx-46-05": { focusTerm: "具合", focusReading: "ぐあい", focusMeaning: "情况、状态" }, "cx-46-06": { focusTerm: "順番", focusReading: "じゅんばん", focusMeaning: "顺序、次序" }, "cx-46-07": { focusTerm: "転んだ", focusReading: "ころんだ", focusMeaning: "摔倒了（転ぶ的过去式）" }, "cx-46-08": { focusTerm: "出来事", focusReading: "できごと", focusMeaning: "发生的事情" }, "cx-46-09": { focusTerm: "床", focusReading: "ゆか", focusMeaning: "地板" }, "cx-46-10": { focusTerm: "焼いて", focusReading: "やいて", focusMeaning: "烤、烧（焼く的て形）" },
  "cx-48-01": { focusTerm: "塾", focusReading: "じゅく", focusMeaning: "补习班" }, "cx-48-02": { focusTerm: "下ろします", focusReading: "おろします", focusMeaning: "卸下、放下" }, "cx-48-03": { focusTerm: "録音", focusReading: "ろくおん", focusMeaning: "录音" }, "cx-48-04": { focusTerm: "習字", focusReading: "しゅうじ", focusMeaning: "书法" }, "cx-48-05": { focusTerm: "生徒", focusReading: "せいと", focusMeaning: "中小学生" }, "cx-48-06": { focusTerm: "世話", focusReading: "せわ", focusMeaning: "照顾、关照" }, "cx-48-07": { focusTerm: "届けて", focusReading: "とどけて", focusMeaning: "送达、递送（届ける的て形）" }, "cx-48-08": { focusTerm: "親", focusReading: "おや", focusMeaning: "父母、家长" }, "cx-48-09": { focusTerm: "営業", focusReading: "えいぎょう", focusMeaning: "营业" }, "cx-48-10": { focusTerm: "嫌", focusReading: "いや", focusMeaning: "讨厌" },
};

const reading = "次の文の下線部の読み方として、最もよいものを一つ選びなさい。";
const writing = "（　）に入ることばを漢字で書くとき、最もよいものを一つ選びなさい。";
const cloze = "（　）に入ることばとして、最もよいものを一つ選びなさい。";
const sourceName = "学习通 · 课前词汇小测";

export const chaoxingVocabularyQuestions: CourseQuestionSeed[] = [
  { id: "cx-44-01", lesson: 44, source: "cx-44-vocabulary", sourceName, position: 1, questionKind: "READING", prompt: reading, stem: "雨の日は洗濯物が乾きにくいです。", options: ["まわき", "かわき", "こわき", "さわき"], correctAnswer: "かわき" },
  { id: "cx-44-02", lesson: 44, source: "cx-44-vocabulary", sourceName, position: 2, questionKind: "READING", prompt: reading, stem: "スピーチの時、話の順序を間違えたり、忘れたりしたことがあります。", options: ["じゅじょう", "じゅじょ", "じゅんじょ", "じゅんじょう"], correctAnswer: "じゅんじょ" },
  { id: "cx-44-03", lesson: 44, source: "cx-44-vocabulary", sourceName, position: 3, questionKind: "READING", prompt: reading, stem: "「別れる」のような言葉は縁起が悪いので、結婚式の時には使いません。", options: ["えき", "えんき", "えんぎ", "えぎ"], correctAnswer: "えんぎ" },
  { id: "cx-44-04", lesson: 44, source: "cx-44-vocabulary", sourceName, position: 4, questionKind: "READING", prompt: reading, stem: "疲れすぎて、眠れません。", options: ["ねむ", "みむ", "み", "ね"], correctAnswer: "ねむ" },
  { id: "cx-44-05", lesson: 44, source: "cx-44-vocabulary", sourceName, position: 5, questionKind: "READING", prompt: reading, stem: "字が薄いので、濃くしてください。", options: ["のく", "ごく", "こく", "うすく"], correctAnswer: "こく" },
  { id: "cx-44-06", lesson: 44, source: "cx-44-vocabulary", sourceName, position: 6, questionKind: "WRITING", prompt: writing, stem: "（　）タオルは乾きにくいです。", options: ["篤い", "熱い", "厚い", "暑い"], correctAnswer: "厚い" },
  { id: "cx-44-07", lesson: 44, source: "cx-44-vocabulary", sourceName, position: 7, questionKind: "READING", prompt: reading, stem: "危険な場所にちかづくな！", options: ["あぶ", "きんけ", "きけん", "きんけん"], correctAnswer: "きけん" },
  { id: "cx-44-08", lesson: 44, source: "cx-44-vocabulary", sourceName, position: 8, questionKind: "READING", prompt: reading, stem: "スピーチは長すぎると、みんなに嫌がられます。", options: ["いや", "けん", "きら", "きらわ"], correctAnswer: "いや" },
  { id: "cx-44-09", lesson: 44, source: "cx-44-vocabulary", sourceName, position: 9, questionKind: "READING", prompt: reading, stem: "笑いすぎて、涙が出ました。", options: ["なりだ", "なみだ", "らみだ", "なみた"], correctAnswer: "なみだ" },
  { id: "cx-44-10", lesson: 44, source: "cx-44-vocabulary", sourceName, position: 10, questionKind: "READING", prompt: reading, stem: "このロープは細い。", options: ["ふとい", "あつい", "うすい", "ほそい"], correctAnswer: "ほそい" },

  { id: "cx-45-01", lesson: 45, source: "cx-45-vocabulary", sourceName, position: 1, questionKind: "READING", prompt: reading, stem: "ただいま係の者が参ります。", options: ["がかり", "ががり", "かがり", "かかり"], correctAnswer: "かかり" },
  { id: "cx-45-02", lesson: 45, source: "cx-45-vocabulary", sourceName, position: 2, questionKind: "READING", prompt: reading, stem: "優勝できるかどうか心配しています。", options: ["しゅしょう", "ゆうしょう", "ゆしょう", "しゅうしょう"], correctAnswer: "ゆうしょう" },
  { id: "cx-45-03", lesson: 45, source: "cx-45-vocabulary", sourceName, position: 3, questionKind: "KATAKANA", prompt: cloze, stem: "予約を（　）したい場合は、この電話番号にお願いします。", options: ["キャンセル", "キャンプ", "コース", "スタート"], correctAnswer: "キャンセル" },
  { id: "cx-45-04", lesson: 45, source: "cx-45-vocabulary", sourceName, position: 4, questionKind: "READING", prompt: reading, stem: "無理な要求を出す。", options: ["ぶりゅう", "むりゅう", "ぶり", "むり"], correctAnswer: "むり" },
  { id: "cx-45-05", lesson: 45, source: "cx-45-vocabulary", sourceName, position: 5, questionKind: "READING", prompt: reading, stem: "保証期間（保修期）は1年間です。", options: ["ぼしょ", "ぼしょう", "ほしょう", "ほしょ"], correctAnswer: "ほしょう" },
  { id: "cx-45-06", lesson: 45, source: "cx-45-vocabulary", sourceName, position: 6, questionKind: "KATAKANA", prompt: cloze, stem: "火事が起きた場合はすぐ（　）に電話してください。", options: ["911番", "110番", "120番", "119番"], correctAnswer: "119番" },
  { id: "cx-45-07", lesson: 45, source: "cx-45-vocabulary", sourceName, position: 7, questionKind: "READING", prompt: reading, stem: "僕の悩みは朝起きられないことです。", options: ["やみ", "やなみ", "のみ", "なやみ"], correctAnswer: "なやみ" },
  { id: "cx-45-08", lesson: 45, source: "cx-45-vocabulary", sourceName, position: 8, questionKind: "READING", prompt: reading, stem: "領収書を書いてください。", options: ["りょうしゅしょ", "りょしゅうしょ", "りょうしゅうしょ", "りょしゅしょ"], correctAnswer: "りょうしゅうしょ" },
  { id: "cx-45-09", lesson: 45, source: "cx-45-vocabulary", sourceName, position: 9, questionKind: "READING", prompt: reading, stem: "楽しみにしていたのに、旅行が中止になってしまいました。", options: ["じゅし", "ちゅし", "ちゅうし", "じゅうし"], correctAnswer: "ちゅうし" },
  { id: "cx-45-10", lesson: 45, source: "cx-45-vocabulary", sourceName, position: 10, questionKind: "READING", prompt: reading, stem: "こんな場合はどうすればよいのか。", options: ["ばあい", "じょうあ", "じょうあい", "ばあ"], correctAnswer: "ばあい" },

  { id: "cx-46-01", lesson: 46, source: "cx-46-vocabulary", sourceName, position: 1, questionKind: "READING", prompt: reading, stem: "5年かかって卒業した。", options: ["そつきょう", "そつぎょう", "そぎょう", "そきょう"], correctAnswer: "そつぎょう" },
  { id: "cx-46-02", lesson: 46, source: "cx-46-vocabulary", sourceName, position: 2, questionKind: "READING", prompt: reading, stem: "事故の原因は運転者の不注意だった。", options: ["はらいん", "えんいん", "げんいん", "けんいん"], correctAnswer: "げんいん" },
  { id: "cx-46-03", lesson: 46, source: "cx-46-vocabulary", sourceName, position: 3, questionKind: "READING", prompt: reading, stem: "留守に泥棒が入った。", options: ["りゅうしゅう", "るす", "りゅうす", "るしゅう"], correctAnswer: "るす" },
  { id: "cx-46-04", lesson: 46, source: "cx-46-vocabulary", sourceName, position: 4, questionKind: "WRITING", prompt: writing, stem: "北へむかう列車がホームに入ってきた。", options: ["往かう", "向かう", "去かう", "朝かう"], correctAnswer: "向かう" },
  { id: "cx-46-05", lesson: 46, source: "cx-46-vocabulary", sourceName, position: 5, questionKind: "READING", prompt: reading, stem: "病人の具合はいかがですか。", options: ["くあい", "くごう", "ぐごう", "ぐあい"], correctAnswer: "ぐあい" },
  { id: "cx-46-06", lesson: 46, source: "cx-46-vocabulary", sourceName, position: 6, questionKind: "READING", prompt: reading, stem: "君の順番になったら教えてあげる。", options: ["じゅんばん", "しゅんはん", "じゅんはん", "しゅんばん"], correctAnswer: "じゅんばん" },
  { id: "cx-46-07", lesson: 46, source: "cx-46-vocabulary", sourceName, position: 7, questionKind: "READING", prompt: reading, stem: "子供が滑って転んだ。", options: ["はこんだ", "まなんだ", "あそんだ", "ころんだ"], correctAnswer: "ころんだ" },
  { id: "cx-46-08", lesson: 46, source: "cx-46-vocabulary", sourceName, position: 8, questionKind: "READING", prompt: reading, stem: "その日は大した出来事もなかった。", options: ["できごと", "できじ", "できし", "できこと"], correctAnswer: "できごと" },
  { id: "cx-46-09", lesson: 46, source: "cx-46-vocabulary", sourceName, position: 9, questionKind: "WRITING", prompt: writing, stem: "部屋のゆかが落ちた。", options: ["地", "机", "板", "床"], correctAnswer: "床" },
  { id: "cx-46-10", lesson: 46, source: "cx-46-vocabulary", sourceName, position: 10, questionKind: "WRITING", prompt: writing, stem: "彼の誕生日にケーキをやいてあげた。", options: ["焼いて", "烤いて", "焙いて", "灼いて"], correctAnswer: "焼いて" },

  { id: "cx-48-01", lesson: 48, source: "cx-48-vocabulary", sourceName, position: 1, questionKind: "READING", prompt: reading, stem: "子供は週に3回塾に通っている。", options: ["じゅく", "しゅく", "しょく", "じょく"], correctAnswer: "じゅく" },
  { id: "cx-48-02", lesson: 48, source: "cx-48-vocabulary", sourceName, position: 2, questionKind: "READING", prompt: reading, stem: "この船の荷物は上海で下ろします。", options: ["ふろし", "かろし", "おろし", "たろし"], correctAnswer: "おろし" },
  { id: "cx-48-03", lesson: 48, source: "cx-48-vocabulary", sourceName, position: 3, questionKind: "READING", prompt: reading, stem: "鳥の鳴き声を録音する。", options: ["ろくおと", "るくおん", "ろくおん", "るくおと"], correctAnswer: "ろくおん" },
  { id: "cx-48-04", lesson: 48, source: "cx-48-vocabulary", sourceName, position: 4, questionKind: "READING", prompt: reading, stem: "きれいな字を書くために、習字を習わせる。", options: ["しゅくじ", "しゅうじ", "しゅうし", "しゅくし"], correctAnswer: "しゅうじ" },
  { id: "cx-48-05", lesson: 48, source: "cx-48-vocabulary", sourceName, position: 5, questionKind: "READING", prompt: reading, stem: "他校の生徒とけんかをした。", options: ["せいとう", "せとう", "せいと", "せと"], correctAnswer: "せいと" },
  { id: "cx-48-06", lesson: 48, source: "cx-48-vocabulary", sourceName, position: 6, questionKind: "READING", prompt: reading, stem: "このたび娘がお世話になり、ありがとうございました。", options: ["せわ", "せは", "せいわ", "せいは"], correctAnswer: "せわ" },
  { id: "cx-48-07", lesson: 48, source: "cx-48-vocabulary", sourceName, position: 7, questionKind: "WRITING", prompt: writing, stem: "注文品をすぐとどけてください。", options: ["運けて", "届けて", "送けて", "発けて"], correctAnswer: "届けて" },
  { id: "cx-48-08", lesson: 48, source: "cx-48-vocabulary", sourceName, position: 8, questionKind: "WRITING", prompt: writing, stem: "あの子のおやの顔が見たい。", options: ["母", "父", "親", "両親"], correctAnswer: "親" },
  { id: "cx-48-09", lesson: 48, source: "cx-48-vocabulary", sourceName, position: 9, questionKind: "READING", prompt: reading, stem: "営業時間は朝10時から夜8時までです。", options: ["えいぎょう", "えいきょう", "えいきゅう", "えいぎゅう"], correctAnswer: "えいぎょう" },
  { id: "cx-48-10", lesson: 48, source: "cx-48-vocabulary", sourceName, position: 10, questionKind: "WRITING", prompt: writing, stem: "それを聞くと彼はいやな顔をした。", options: ["嫌", "厭", "悪", "煩"], correctAnswer: "嫌" },
];
