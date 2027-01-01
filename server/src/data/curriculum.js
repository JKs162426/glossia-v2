// Learning path content (CEFR A1–A2; B1 and B2 have no lessons yet).
// Each entry holds the same word/phrase in every supported language, so a
// lesson works for whatever target language the learner picked. Nouns carry
// their article because gender is part of learning the word.
// Titles and descriptions are in the languages learners learn from
// (BASE_LANGUAGES), English and Spanish.
// Unit `icon`s are names from client/src/lib/icons.js.

// `pinyin` and `romaji` say how the Chinese and Japanese are read; lessons
// show them as a hint under the word.
const w = (en, es, fr, de, it, pt, ru, zh, pinyin, ja, romaji) => ({
  en,
  es,
  fr,
  de,
  it,
  pt,
  ru,
  zh,
  pinyin,
  ja,
  romaji,
});

export const LEVELS = [
  {
    id: "A1",
    title: { en: "Beginner", es: "Principiante" },
    description: {
      en: "Greetings, people, numbers, food and your first verbs.",
      es: "Saludos, personas, números, comida y tus primeros verbos.",
    },
    units: [
      {
        title: { en: "First Words", es: "Primeras palabras" },
        icon: "chat",
        lessons: [
          {
            title: { en: "Hello!", es: "¡Hola!" },
            items: [
              w("hello", "hola", "bonjour", "hallo", "ciao", "olá", "привет", "你好", "nǐ hǎo", "こんにちは", "konnichiwa"),
              w("goodbye", "adiós", "au revoir", "tschüss", "arrivederci", "tchau", "до свидания", "再见", "zàijiàn", "さようなら", "sayōnara"),
              w("please", "por favor", "s'il vous plaît", "bitte", "per favore", "por favor", "пожалуйста", "请", "qǐng", "お願いします", "onegaishimasu"),
              w("thank you", "gracias", "merci", "danke", "grazie", "obrigado", "спасибо", "谢谢", "xièxie", "ありがとう", "arigatō"),
              w("yes", "sí", "oui", "ja", "sì", "sim", "да", "是", "shì", "はい", "hai"),
              w("no", "no", "non", "nein", "no", "não", "нет", "不", "bù", "いいえ", "iie"),
            ],
          },
          {
            title: { en: "Introductions", es: "Presentaciones" },
            items: [
              w("my name is…", "me llamo…", "je m'appelle…", "ich heiße…", "mi chiamo…", "eu me chamo…", "меня зовут…", "我叫…", "wǒ jiào…", "私は…です", "watashi wa … desu"),
              w("nice to meet you", "mucho gusto", "enchanté", "freut mich", "piacere", "prazer", "очень приятно", "很高兴认识你", "hěn gāoxìng rènshi nǐ", "はじめまして", "hajimemashite"),
              w("how are you?", "¿cómo estás?", "comment ça va ?", "wie geht's?", "come stai?", "como vai?", "как дела?", "你好吗？", "nǐ hǎo ma?", "お元気ですか？", "o-genki desu ka?"),
              w("I'm fine", "estoy bien", "ça va bien", "mir geht's gut", "sto bene", "estou bem", "всё хорошо", "我很好", "wǒ hěn hǎo", "元気です", "genki desu"),
              w("good night", "buenas noches", "bonne nuit", "gute Nacht", "buona notte", "boa noite", "спокойной ночи", "晚安", "wǎn'ān", "おやすみなさい", "oyasuminasai"),
              w("sorry", "lo siento", "pardon", "Entschuldigung", "scusa", "desculpa", "извините", "对不起", "duìbuqǐ", "ごめんなさい", "gomen nasai"),
            ],
          },
        ],
      },
      {
        title: { en: "People & Family", es: "Personas y familia" },
        icon: "people",
        lessons: [
          {
            title: { en: "People", es: "Personas" },
            items: [
              w("man", "el hombre", "l'homme", "der Mann", "l'uomo", "o homem", "мужчина", "男人", "nánrén", "男の人", "otoko no hito"),
              w("woman", "la mujer", "la femme", "die Frau", "la donna", "a mulher", "женщина", "女人", "nǚrén", "女の人", "onna no hito"),
              w("child", "el niño", "l'enfant", "das Kind", "il bambino", "a criança", "ребёнок", "孩子", "háizi", "子ども", "kodomo"),
              w("friend", "el amigo", "l'ami", "der Freund", "l'amico", "o amigo", "друг", "朋友", "péngyou", "友だち", "tomodachi"),
              w("person", "la persona", "la personne", "die Person", "la persona", "a pessoa", "человек", "人", "rén", "人", "hito"),
              w("neighbor", "el vecino", "le voisin", "der Nachbar", "il vicino", "o vizinho", "сосед", "邻居", "línjū", "近所の人", "kinjo no hito"),
            ],
          },
          {
            title: { en: "Family", es: "Familia" },
            items: [
              w("mother", "la madre", "la mère", "die Mutter", "la madre", "a mãe", "мать", "妈妈", "māma", "母", "haha"),
              w("father", "el padre", "le père", "der Vater", "il padre", "o pai", "отец", "爸爸", "bàba", "父", "chichi"),
              w("brother", "el hermano", "le frère", "der Bruder", "il fratello", "o irmão", "брат", "兄弟", "xiōngdì", "兄弟", "kyōdai"),
              w("sister", "la hermana", "la sœur", "die Schwester", "la sorella", "a irmã", "сестра", "姐妹", "jiěmèi", "姉妹", "shimai"),
              w("son", "el hijo", "le fils", "der Sohn", "il figlio", "o filho", "сын", "儿子", "érzi", "息子", "musuko"),
              w("daughter", "la hija", "la fille", "die Tochter", "la figlia", "a filha", "дочь", "女儿", "nǚ'ér", "娘", "musume"),
            ],
          },
        ],
      },
      {
        title: { en: "Numbers & Time", es: "Números y tiempo" },
        icon: "hash",
        lessons: [
          {
            title: { en: "Numbers", es: "Números" },
            items: [
              w("one", "uno", "un", "eins", "uno", "um", "один", "一", "yī", "一", "ichi"),
              w("two", "dos", "deux", "zwei", "due", "dois", "два", "二", "èr", "二", "ni"),
              w("three", "tres", "trois", "drei", "tre", "três", "три", "三", "sān", "三", "san"),
              w("four", "cuatro", "quatre", "vier", "quattro", "quatro", "четыре", "四", "sì", "四", "yon"),
              w("five", "cinco", "cinq", "fünf", "cinque", "cinco", "пять", "五", "wǔ", "五", "go"),
              w("ten", "diez", "dix", "zehn", "dieci", "dez", "десять", "十", "shí", "十", "jū"),
            ],
          },
          {
            title: { en: "Days", es: "Días" },
            items: [
              w("today", "hoy", "aujourd'hui", "heute", "oggi", "hoje", "сегодня", "今天", "jīntiān", "今日", "kyō"),
              w("tomorrow", "mañana", "demain", "morgen", "domani", "amanhã", "завтра", "明天", "míngtiān", "明日", "ashita"),
              w("yesterday", "ayer", "hier", "gestern", "ieri", "ontem", "вчера", "昨天", "zuótiān", "昨日", "kinō"),
              w("day", "el día", "le jour", "der Tag", "il giorno", "o dia", "день", "天", "tiān", "日", "hi"),
              w("week", "la semana", "la semaine", "die Woche", "la settimana", "a semana", "неделя", "星期", "xīngqī", "週", "shū"),
              w("Monday", "el lunes", "lundi", "Montag", "lunedì", "segunda-feira", "понедельник", "星期一", "xīngqīyī", "月曜日", "getsuyōbi"),
            ],
          },
        ],
      },
      {
        title: { en: "Food & Drink", es: "Comida y bebida" },
        icon: "apple",
        lessons: [
          {
            title: { en: "In the Kitchen", es: "En la cocina" },
            items: [
              w("water", "el agua", "l'eau", "das Wasser", "l'acqua", "a água", "вода", "水", "shuǐ", "水", "mizu"),
              w("bread", "el pan", "le pain", "das Brot", "il pane", "o pão", "хлеб", "面包", "miànbāo", "パン", "pan"),
              w("coffee", "el café", "le café", "der Kaffee", "il caffè", "o café", "кофе", "咖啡", "kāfēi", "コーヒー", "kōhī"),
              w("milk", "la leche", "le lait", "die Milch", "il latte", "o leite", "молоко", "牛奶", "niúnǎi", "牛乳", "gyūnyū"),
              w("apple", "la manzana", "la pomme", "der Apfel", "la mela", "a maçã", "яблоко", "苹果", "píngguǒ", "りんご", "ringo"),
              w("cheese", "el queso", "le fromage", "der Käse", "il formaggio", "o queijo", "сыр", "奶酪", "nǎilào", "チーズ", "chīzu"),
            ],
          },
          {
            title: { en: "At the Restaurant", es: "En el restaurante" },
            items: [
              w("I'm hungry", "tengo hambre", "j'ai faim", "ich habe Hunger", "ho fame", "estou com fome", "я голоден", "我饿了", "wǒ è le", "お腹がすきました", "onaka ga sukimashita"),
              w("I would like…", "quisiera…", "je voudrais…", "ich möchte…", "vorrei…", "eu queria…", "я хотел бы…", "我想要…", "wǒ xiǎng yào…", "…をください", "… o kudasai"),
              w("the bill, please", "la cuenta, por favor", "l'addition, s'il vous plaît", "die Rechnung, bitte", "il conto, per favore", "a conta, por favor", "счёт, пожалуйста", "请结账", "qǐng jiézhàng", "お会計をお願いします", "o-kaikei o onegaishimasu"),
              w("delicious", "delicioso", "délicieux", "lecker", "delizioso", "delicioso", "вкусно", "好吃", "hǎochī", "おいしい", "oishii"),
              w("breakfast", "el desayuno", "le petit-déjeuner", "das Frühstück", "la colazione", "o café da manhã", "завтрак", "早饭", "zǎofàn", "朝ごはん", "asagohan"),
              w("dinner", "la cena", "le dîner", "das Abendessen", "la cena", "o jantar", "ужин", "晚饭", "wǎnfàn", "晩ごはん", "bangohan"),
            ],
          },
        ],
      },
      {
        title: { en: "Colors & Things", es: "Colores y cosas" },
        icon: "palette",
        lessons: [
          {
            title: { en: "Colors", es: "Colores" },
            items: [
              w("red", "rojo", "rouge", "rot", "rosso", "vermelho", "красный", "红色", "hóngsè", "赤", "aka"),
              w("blue", "azul", "bleu", "blau", "blu", "azul", "синий", "蓝色", "lánsè", "青", "ao"),
              w("green", "verde", "vert", "grün", "verde", "verde", "зелёный", "绿色", "lǜsè", "緑", "midori"),
              w("yellow", "amarillo", "jaune", "gelb", "giallo", "amarelo", "жёлтый", "黄色", "huángsè", "黄色", "kiiro"),
              w("black", "negro", "noir", "schwarz", "nero", "preto", "чёрный", "黑色", "hēisè", "黒", "kuro"),
              w("white", "blanco", "blanc", "weiß", "bianco", "branco", "белый", "白色", "báisè", "白", "shiro"),
            ],
          },
          {
            title: { en: "Around the House", es: "En la casa" },
            items: [
              w("house", "la casa", "la maison", "das Haus", "la casa", "a casa", "дом", "房子", "fángzi", "家", "ie"),
              w("book", "el libro", "le livre", "das Buch", "il libro", "o livro", "книга", "书", "shū", "本", "hon"),
              w("car", "el coche", "la voiture", "das Auto", "la macchina", "o carro", "машина", "车", "chē", "車", "kuruma"),
              w("phone", "el teléfono", "le téléphone", "das Telefon", "il telefono", "o telefone", "телефон", "电话", "diànhuà", "電話", "denwa"),
              w("table", "la mesa", "la table", "der Tisch", "il tavolo", "a mesa", "стол", "桌子", "zhuōzi", "テーブル", "tēburu"),
              w("door", "la puerta", "la porte", "die Tür", "la porta", "a porta", "дверь", "门", "mén", "ドア", "doa"),
            ],
          },
        ],
      },
      {
        title: { en: "Everyday Verbs", es: "Verbos cotidianos" },
        icon: "activity",
        lessons: [
          {
            title: { en: "Actions", es: "Acciones" },
            items: [
              w("to eat", "comer", "manger", "essen", "mangiare", "comer", "есть", "吃", "chī", "食べる", "taberu"),
              w("to drink", "beber", "boire", "trinken", "bere", "beber", "пить", "喝", "hē", "飲む", "nomu"),
              w("to sleep", "dormir", "dormir", "schlafen", "dormire", "dormir", "спать", "睡觉", "shuìjiào", "寝る", "neru"),
              w("to speak", "hablar", "parler", "sprechen", "parlare", "falar", "говорить", "说", "shuō", "話す", "hanasu"),
              w("to read", "leer", "lire", "lesen", "leggere", "ler", "читать", "读", "dú", "読む", "yomu"),
              w("to write", "escribir", "écrire", "schreiben", "scrivere", "escrever", "писать", "写", "xiě", "書く", "kaku"),
            ],
          },
          {
            title: { en: "Key Phrases", es: "Frases clave" },
            items: [
              w("I have", "tengo", "j'ai", "ich habe", "ho", "eu tenho", "у меня есть", "我有", "wǒ yǒu", "持っています", "motte imasu"),
              w("I want", "quiero", "je veux", "ich will", "voglio", "eu quero", "я хочу", "我要", "wǒ yào", "欲しいです", "hoshii desu"),
              w("I like", "me gusta", "j'aime", "ich mag", "mi piace", "eu gosto", "мне нравится", "我喜欢", "wǒ xǐhuan", "好きです", "suki desu"),
              w("I don't understand", "no entiendo", "je ne comprends pas", "ich verstehe nicht", "non capisco", "não entendo", "я не понимаю", "我不明白", "wǒ bù míngbai", "わかりません", "wakarimasen"),
              w("I speak a little", "hablo un poco", "je parle un peu", "ich spreche ein bisschen", "parlo un po'", "falo um pouco", "я немного говорю", "我会说一点", "wǒ huì shuō yìdiǎn", "少し話せます", "sukoshi hanasemasu"),
              w("where is…?", "¿dónde está…?", "où est… ?", "wo ist…?", "dov'è…?", "onde fica…?", "где…?", "…在哪儿？", "… zài nǎr?", "…はどこですか？", "… wa doko desu ka?"),
            ],
          },
        ],
      },
    ],
  },
  {
    id: "A2",
    title: { en: "Elementary", es: "Elemental" },
    description: {
      en: "Travel, shopping, health, work, weather and talking about time.",
      es: "Viajes, compras, salud, trabajo, clima y cómo hablar del tiempo.",
    },
    units: [
      {
        title: { en: "Travel", es: "Viajes" },
        icon: "plane",
        lessons: [
          {
            title: { en: "At the Airport", es: "En el aeropuerto" },
            items: [
              w("airport", "el aeropuerto", "l'aéroport", "der Flughafen", "l'aeroporto", "o aeroporto", "аэропорт", "机场", "jīchǎng", "空港", "kūkō"),
              w("train", "el tren", "le train", "der Zug", "il treno", "o trem", "поезд", "火车", "huǒchē", "電車", "densha"),
              w("ticket", "el billete", "le billet", "die Fahrkarte", "il biglietto", "a passagem", "билет", "票", "piào", "切符", "kippu"),
              w("hotel", "el hotel", "l'hôtel", "das Hotel", "l'albergo", "o hotel", "гостиница", "酒店", "jiǔdiàn", "ホテル", "hoteru"),
              w("passport", "el pasaporte", "le passeport", "der Reisepass", "il passaporto", "o passaporte", "паспорт", "护照", "hùzhào", "パスポート", "pasupōto"),
              w("suitcase", "la maleta", "la valise", "der Koffer", "la valigia", "a mala", "чемодан", "行李箱", "xínglixiāng", "スーツケース", "sūtsukēsu"),
            ],
          },
          {
            title: { en: "Getting Around", es: "Cómo moverse" },
            items: [
              w("Where is the station?", "¿Dónde está la estación?", "Où est la gare ?", "Wo ist der Bahnhof?", "Dov'è la stazione?", "Onde fica a estação?", "Где вокзал?", "车站在哪儿？", "chēzhàn zài nǎr?", "駅はどこですか？", "eki wa doko desu ka?"),
              w("How much does it cost?", "¿Cuánto cuesta?", "Combien ça coûte ?", "Wie viel kostet das?", "Quanto costa?", "Quanto custa?", "Сколько это стоит?", "多少钱？", "duōshao qián?", "いくらですか？", "ikura desu ka?"),
              w("to the left", "a la izquierda", "à gauche", "links", "a sinistra", "à esquerda", "налево", "左边", "zuǒbian", "左へ", "hidari e"),
              w("to the right", "a la derecha", "à droite", "rechts", "a destra", "à direita", "направо", "右边", "yòubian", "右へ", "migi e"),
              w("straight ahead", "todo recto", "tout droit", "geradeaus", "sempre dritto", "em frente", "прямо", "一直走", "yìzhí zǒu", "まっすぐ", "massugu"),
              w("map", "el mapa", "la carte", "die Karte", "la mappa", "o mapa", "карта", "地图", "dìtú", "地図", "chizu"),
            ],
          },
        ],
      },
      {
        title: { en: "Shopping & the City", es: "Compras y la ciudad" },
        icon: "bag",
        lessons: [
          {
            title: { en: "Shopping", es: "De compras" },
            items: [
              w("shop", "la tienda", "le magasin", "das Geschäft", "il negozio", "a loja", "магазин", "商店", "shāngdiàn", "店", "mise"),
              w("money", "el dinero", "l'argent", "das Geld", "i soldi", "o dinheiro", "деньги", "钱", "qián", "お金", "okane"),
              w("cheap", "barato", "bon marché", "billig", "economico", "barato", "дешёвый", "便宜", "piányi", "安い", "yasui"),
              w("expensive", "caro", "cher", "teuer", "caro", "caro", "дорогой", "贵", "guì", "高い", "takai"),
              w("to buy", "comprar", "acheter", "kaufen", "comprare", "comprar", "покупать", "买", "mǎi", "買う", "kau"),
              w("to pay", "pagar", "payer", "bezahlen", "pagare", "pagar", "платить", "付钱", "fù qián", "払う", "harau"),
            ],
          },
          {
            title: { en: "Around Town", es: "Por la ciudad" },
            items: [
              w("bank", "el banco", "la banque", "die Bank", "la banca", "o banco", "банк", "银行", "yínháng", "銀行", "ginkō"),
              w("pharmacy", "la farmacia", "la pharmacie", "die Apotheke", "la farmacia", "a farmácia", "аптека", "药店", "yàodiàn", "薬局", "yakkyoku"),
              w("hospital", "el hospital", "l'hôpital", "das Krankenhaus", "l'ospedale", "o hospital", "больница", "医院", "yīyuàn", "病院", "byōin"),
              w("street", "la calle", "la rue", "die Straße", "la strada", "a rua", "улица", "街", "jiē", "通り", "tōri"),
              w("restaurant", "el restaurante", "le restaurant", "das Restaurant", "il ristorante", "o restaurante", "ресторан", "饭馆", "fànguǎn", "レストラン", "resutoran"),
              w("museum", "el museo", "le musée", "das Museum", "il museo", "o museu", "музей", "博物馆", "bówùguǎn", "博物館", "hakubutsukan"),
            ],
          },
        ],
      },
      {
        title: { en: "Health & Body", es: "Salud y cuerpo" },
        icon: "health",
        lessons: [
          {
            title: { en: "The Body", es: "El cuerpo" },
            items: [
              w("head", "la cabeza", "la tête", "der Kopf", "la testa", "a cabeça", "голова", "头", "tóu", "頭", "atama"),
              w("hand", "la mano", "la main", "die Hand", "la mano", "a mão", "рука", "手", "shǒu", "手", "te"),
              w("eye", "el ojo", "l'œil", "das Auge", "l'occhio", "o olho", "глаз", "眼睛", "yǎnjing", "目", "me"),
              w("heart", "el corazón", "le cœur", "das Herz", "il cuore", "o coração", "сердце", "心", "xīn", "心臓", "shinzō"),
              w("foot", "el pie", "le pied", "der Fuß", "il piede", "o pé", "нога", "脚", "jiǎo", "足", "ashi"),
              w("mouth", "la boca", "la bouche", "der Mund", "la bocca", "a boca", "рот", "嘴", "zuǐ", "口", "kuchi"),
            ],
          },
          {
            title: { en: "At the Doctor", es: "En el médico" },
            items: [
              w("doctor", "el médico", "le médecin", "der Arzt", "il medico", "o médico", "врач", "医生", "yīshēng", "医者", "isha"),
              w("medicine", "la medicina", "le médicament", "das Medikament", "la medicina", "o remédio", "лекарство", "药", "yào", "薬", "kusuri"),
              w("I feel sick", "me siento mal", "je me sens mal", "mir ist schlecht", "mi sento male", "estou passando mal", "мне плохо", "我不舒服", "wǒ bù shūfu", "気分が悪いです", "kibun ga warui desu"),
              w("it hurts here", "me duele aquí", "j'ai mal ici", "es tut hier weh", "mi fa male qui", "dói aqui", "здесь болит", "这里疼", "zhèlǐ téng", "ここが痛いです", "koko ga itai desu"),
              w("fever", "la fiebre", "la fièvre", "das Fieber", "la febbre", "a febre", "температура", "发烧", "fāshāo", "熱", "netsu"),
              w("healthy", "sano", "en bonne santé", "gesund", "sano", "saudável", "здоровый", "健康", "jiànkāng", "健康", "kenkō"),
            ],
          },
        ],
      },
      {
        title: { en: "Work & Study", es: "Trabajo y estudio" },
        icon: "briefcase",
        lessons: [
          {
            title: { en: "At Work", es: "En el trabajo" },
            items: [
              w("job", "el trabajo", "le travail", "die Arbeit", "il lavoro", "o trabalho", "работа", "工作", "gōngzuò", "仕事", "shigoto"),
              w("office", "la oficina", "le bureau", "das Büro", "l'ufficio", "o escritório", "офис", "办公室", "bàngōngshì", "オフィス", "ofisu"),
              w("teacher", "el profesor", "le professeur", "der Lehrer", "l'insegnante", "o professor", "учитель", "老师", "lǎoshī", "先生", "sensei"),
              w("student", "el estudiante", "l'étudiant", "der Student", "lo studente", "o estudante", "студент", "学生", "xuéshēng", "学生", "gakusei"),
              w("meeting", "la reunión", "la réunion", "die Besprechung", "la riunione", "a reunião", "встреча", "会议", "huìyì", "会議", "kaigi"),
              w("colleague", "el compañero de trabajo", "le collègue", "der Kollege", "il collega", "o colega", "коллега", "同事", "tóngshì", "同僚", "dōryō"),
            ],
          },
          {
            title: { en: "Learning", es: "Aprender" },
            items: [
              w("to work", "trabajar", "travailler", "arbeiten", "lavorare", "trabalhar", "работать", "上班", "shàngbān", "働く", "hataraku"),
              w("to learn", "aprender", "apprendre", "lernen", "imparare", "aprender", "учиться", "学习", "xuéxí", "学ぶ", "manabu"),
              w("to begin", "empezar", "commencer", "anfangen", "cominciare", "começar", "начинать", "开始", "kāishǐ", "始める", "hajimeru"),
              w("to finish", "terminar", "finir", "beenden", "finire", "terminar", "заканчивать", "结束", "jiéshù", "終わる", "owaru"),
              w("homework", "los deberes", "les devoirs", "die Hausaufgaben", "i compiti", "o dever de casa", "домашнее задание", "作业", "zuòyè", "宿題", "shukudai"),
              w("exam", "el examen", "l'examen", "die Prüfung", "l'esame", "a prova", "экзамен", "考试", "kǎoshì", "試験", "shiken"),
            ],
          },
        ],
      },
      {
        title: { en: "Weather & Nature", es: "Clima y naturaleza" },
        icon: "weather",
        lessons: [
          {
            title: { en: "Weather", es: "El clima" },
            items: [
              w("weather", "el tiempo", "le temps", "das Wetter", "il tempo", "o tempo", "погода", "天气", "tiānqì", "天気", "tenki"),
              w("sun", "el sol", "le soleil", "die Sonne", "il sole", "o sol", "солнце", "太阳", "tàiyáng", "太陽", "taiyō"),
              w("rain", "la lluvia", "la pluie", "der Regen", "la pioggia", "a chuva", "дождь", "雨", "yǔ", "雨", "ame"),
              w("snow", "la nieve", "la neige", "der Schnee", "la neve", "a neve", "снег", "雪", "xuě", "雪", "yuki"),
              w("it's hot", "hace calor", "il fait chaud", "es ist heiß", "fa caldo", "está calor", "жарко", "很热", "hěn rè", "暑いです", "atsui desu"),
              w("it's cold", "hace frío", "il fait froid", "es ist kalt", "fa freddo", "está frio", "холодно", "很冷", "hěn lěng", "寒いです", "samui desu"),
            ],
          },
          {
            title: { en: "Nature", es: "Naturaleza" },
            items: [
              w("tree", "el árbol", "l'arbre", "der Baum", "l'albero", "a árvore", "дерево", "树", "shù", "木", "ki"),
              w("sea", "el mar", "la mer", "das Meer", "il mare", "o mar", "море", "海", "hǎi", "海", "umi"),
              w("mountain", "la montaña", "la montagne", "der Berg", "la montagna", "a montanha", "гора", "山", "shān", "山", "yama"),
              w("river", "el río", "la rivière", "der Fluss", "il fiume", "o rio", "река", "河", "hé", "川", "kawa"),
              w("flower", "la flor", "la fleur", "die Blume", "il fiore", "a flor", "цветок", "花", "huā", "花", "hana"),
              w("sky", "el cielo", "le ciel", "der Himmel", "il cielo", "o céu", "небо", "天空", "tiānkōng", "空", "sora"),
            ],
          },
        ],
      },
      {
        title: { en: "Feelings & Time", es: "Emociones y tiempo" },
        icon: "heart",
        lessons: [
          {
            title: { en: "Feelings", es: "Emociones" },
            items: [
              w("happy", "feliz", "heureux", "glücklich", "felice", "feliz", "счастливый", "高兴", "gāoxìng", "うれしい", "ureshii"),
              w("sad", "triste", "triste", "traurig", "triste", "triste", "грустный", "难过", "nánguò", "悲しい", "kanashii"),
              w("tired", "cansado", "fatigué", "müde", "stanco", "cansado", "уставший", "累", "lèi", "疲れた", "tsukareta"),
              w("angry", "enfadado", "en colère", "wütend", "arrabbiato", "com raiva", "сердитый", "生气", "shēngqì", "怒った", "okotta"),
              w("worried", "preocupado", "inquiet", "besorgt", "preoccupato", "preocupado", "обеспокоенный", "担心", "dānxīn", "心配", "shinpai"),
              w("nervous", "nervioso", "nerveux", "nervös", "nervoso", "nervoso", "нервный", "紧张", "jǐnzhāng", "緊張した", "kinchō shita"),
            ],
          },
          {
            title: { en: "When?", es: "¿Cuándo?" },
            items: [
              w("last week", "la semana pasada", "la semaine dernière", "letzte Woche", "la settimana scorsa", "a semana passada", "на прошлой неделе", "上个星期", "shàng ge xīngqī", "先週", "senshū"),
              w("next year", "el año que viene", "l'année prochaine", "nächstes Jahr", "l'anno prossimo", "o ano que vem", "в следующем году", "明年", "míngnián", "来年", "rainen"),
              w("always", "siempre", "toujours", "immer", "sempre", "sempre", "всегда", "总是", "zǒngshì", "いつも", "itsumo"),
              w("sometimes", "a veces", "parfois", "manchmal", "a volte", "às vezes", "иногда", "有时候", "yǒushíhou", "時々", "tokidoki"),
              w("never", "nunca", "jamais", "nie", "mai", "nunca", "никогда", "从不", "cóngbù", "決して", "kesshite"),
              w("already", "ya", "déjà", "schon", "già", "já", "уже", "已经", "yǐjīng", "もう", "mō"),
            ],
          },
        ],
      },
    ],
  },
  // B1 and B2 have no lessons yet: the path lists them as "coming soon".
  {
    id: "B1",
    title: { en: "Intermediate", es: "Intermedio" },
    description: {
      en: "Stories, opinions, plans and everyday problems.",
      es: "Historias, opiniones, planes y problemas cotidianos.",
    },
    units: [],
  },
  {
    id: "B2",
    title: { en: "Upper Intermediate", es: "Intermedio alto" },
    description: {
      en: "News, debates and longer conversations.",
      es: "Noticias, debates y conversaciones más largas.",
    },
    units: [],
  },
];
