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
          {
            title: { en: "Being Polite", es: "Cortesía" },
            items: [
              w("see you later", "hasta luego", "à plus tard", "bis später", "a dopo", "até logo", "до встречи", "回头见", "huítóu jiàn", "またあとで", "mata ato de"),
              w("see you tomorrow", "hasta mañana", "à demain", "bis morgen", "a domani", "até amanhã", "до завтра", "明天见", "míngtiān jiàn", "また明日", "mata ashita"),
              w("welcome", "bienvenido", "bienvenue", "willkommen", "benvenuto", "bem-vindo", "добро пожаловать", "欢迎", "huānyíng", "ようこそ", "yōkoso"),
              w("you're welcome", "de nada", "de rien", "gern geschehen", "prego", "de nada", "не за что", "不客气", "bú kèqi", "どういたしまして", "dō itashimashite"),
              w("thank you very much", "muchas gracias", "merci beaucoup", "vielen Dank", "grazie mille", "muito obrigado", "большое спасибо", "非常感谢", "fēicháng gǎnxiè", "どうもありがとうございます", "dōmo arigatō gozaimasu"),
              w("have a nice day", "que tengas un buen día", "bonne journée", "schönen Tag noch", "buona giornata", "tenha um bom dia", "хорошего дня", "祝你今天愉快", "zhù nǐ jīntiān yúkuài", "よい一日を", "yoi ichinichi o"),
            ],
          },
          {
            title: { en: "Getting to Know You", es: "Conocerse" },
            items: [
              w("what's your name?", "¿cómo te llamas?", "comment tu t'appelles ?", "wie heißt du?", "come ti chiami?", "qual é o seu nome?", "как тебя зовут?", "你叫什么名字？", "nǐ jiào shénme míngzi?", "お名前は何ですか？", "o-namae wa nan desu ka?"),
              w("where are you from?", "¿de dónde eres?", "tu viens d'où ?", "woher kommst du?", "di dove sei?", "de onde você é?", "откуда ты?", "你是哪国人？", "nǐ shì nǎ guó rén?", "どこから来ましたか？", "doko kara kimashita ka?"),
              w("I'm from…", "soy de…", "je viens de…", "ich komme aus…", "vengo da…", "eu sou de…", "я из…", "我来自…", "wǒ láizì…", "…から来ました", "… kara kimashita"),
              w("I live in…", "vivo en…", "j'habite à…", "ich wohne in…", "abito a…", "eu moro em…", "я живу в…", "我住在…", "wǒ zhù zài…", "…に住んでいます", "… ni sunde imasu"),
              w("how old are you?", "¿cuántos años tienes?", "quel âge as-tu ?", "wie alt bist du?", "quanti anni hai?", "quantos anos você tem?", "сколько тебе лет?", "你多大了？", "nǐ duō dà le?", "何歳ですか？", "nansai desu ka?"),
              w("and you?", "¿y tú?", "et toi ?", "und du?", "e tu?", "e você?", "а ты?", "你呢？", "nǐ ne?", "あなたは？", "anata wa?"),
            ],
          },
          {
            title: { en: "Questions", es: "Preguntas" },
            items: [
              w("who?", "¿quién?", "qui ?", "wer?", "chi?", "quem?", "кто?", "谁？", "shéi?", "誰？", "dare?"),
              w("what?", "¿qué?", "quoi ?", "was?", "che cosa?", "o quê?", "что?", "什么？", "shénme?", "何？", "nani?"),
              w("when?", "¿cuándo?", "quand ?", "wann?", "quando?", "quando?", "когда?", "什么时候？", "shénme shíhou?", "いつ？", "itsu?"),
              w("why?", "¿por qué?", "pourquoi ?", "warum?", "perché?", "por quê?", "почему?", "为什么？", "wèishénme?", "なぜ？", "naze?"),
              w("how?", "¿cómo?", "comment ?", "wie?", "come?", "como?", "как?", "怎么？", "zěnme?", "どうやって？", "dō yatte?"),
              w("how much?", "¿cuánto?", "combien ?", "wie viel?", "quanto?", "quanto?", "сколько?", "多少？", "duōshao?", "いくら？", "ikura?"),
            ],
          },
          {
            title: { en: "Small Words", es: "Palabras pequeñas" },
            items: [
              w("of course", "por supuesto", "bien sûr", "natürlich", "certo", "com certeza", "конечно", "当然", "dāngrán", "もちろん", "mochiron"),
              w("maybe", "quizás", "peut-être", "vielleicht", "forse", "talvez", "может быть", "也许", "yěxǔ", "たぶん", "tabun"),
              w("and", "y", "et", "und", "e", "e", "и", "和", "hé", "そして", "soshite"),
              w("or", "o", "ou", "oder", "o", "ou", "или", "或者", "huòzhě", "または", "mata wa"),
              w("with", "con", "avec", "mit", "con", "com", "с", "跟", "gēn", "と一緒に", "to issho ni"),
              w("without", "sin", "sans", "ohne", "senza", "sem", "без", "没有", "méiyǒu", "なしで", "nashi de"),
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
          {
            title: { en: "Relatives", es: "Parientes" },
            items: [
              w("grandfather", "el abuelo", "le grand-père", "der Großvater", "il nonno", "o avô", "дедушка", "爷爷", "yéye", "祖父", "sofu"),
              w("grandmother", "la abuela", "la grand-mère", "die Großmutter", "la nonna", "a avó", "бабушка", "奶奶", "nǎinai", "祖母", "sobo"),
              w("uncle", "el tío", "l'oncle", "der Onkel", "lo zio", "o tio", "дядя", "叔叔", "shūshu", "おじ", "oji"),
              w("aunt", "la tía", "la tante", "die Tante", "la zia", "a tia", "тётя", "阿姨", "āyí", "おば", "oba"),
              w("cousin", "el primo", "le cousin", "der Cousin", "il cugino", "o primo", "двоюродный брат", "表哥", "biǎogē", "いとこ", "itoko"),
              w("family", "la familia", "la famille", "die Familie", "la famiglia", "a família", "семья", "家庭", "jiātíng", "家族", "kazoku"),
            ],
          },
          {
            title: { en: "At Home Together", es: "En casa juntos" },
            items: [
              w("husband", "el esposo", "le mari", "der Ehemann", "il marito", "o marido", "муж", "丈夫", "zhàngfu", "夫", "otto"),
              w("wife", "la esposa", "l'épouse", "die Ehefrau", "la moglie", "a esposa", "жена", "妻子", "qīzi", "妻", "tsuma"),
              w("parents", "los padres", "les parents", "die Eltern", "i genitori", "os pais", "родители", "父母", "fùmǔ", "両親", "ryōshin"),
              w("grandparents", "los abuelos", "les grands-parents", "die Großeltern", "i nonni", "os avós", "бабушка и дедушка", "祖父母", "zǔfùmǔ", "祖父母", "sofubo"),
              w("baby", "el bebé", "le bébé", "das Baby", "il bebè", "o bebê", "малыш", "婴儿", "yīng'ér", "赤ちゃん", "akachan"),
              w("people", "la gente", "les gens", "die Leute", "la gente", "as pessoas", "люди", "人们", "rénmen", "人々", "hitobito"),
            ],
          },
          {
            title: { en: "Describing People", es: "Cómo son" },
            items: [
              w("young", "joven", "jeune", "jung", "giovane", "jovem", "молодой", "年轻", "niánqīng", "若い", "wakai"),
              w("old", "viejo", "vieux", "alt", "vecchio", "velho", "старый", "老", "lǎo", "年を取った", "toshi o totta"),
              w("beautiful", "hermoso", "beau", "schön", "bello", "bonito", "красивый", "漂亮", "piàoliang", "美しい", "utsukushii"),
              w("kind", "amable", "gentil", "freundlich", "gentile", "gentil", "добрый", "善良", "shànliáng", "親切", "shinsetsu"),
              w("strong", "fuerte", "fort", "stark", "forte", "forte", "сильный", "强壮", "qiángzhuàng", "強い", "tsuyoi"),
              w("smart", "inteligente", "intelligent", "klug", "intelligente", "inteligente", "умный", "聪明", "cōngming", "頭がいい", "atama ga ii"),
            ],
          },
          {
            title: { en: "Talking About Family", es: "Hablar de la familia" },
            items: [
              w("this is my mother", "esta es mi madre", "c'est ma mère", "das ist meine Mutter", "questa è mia madre", "esta é a minha mãe", "это моя мама", "这是我妈妈", "zhè shì wǒ māma", "こちらは母です", "kochira wa haha desu"),
              w("I have two brothers", "tengo dos hermanos", "j'ai deux frères", "ich habe zwei Brüder", "ho due fratelli", "eu tenho dois irmãos", "у меня два брата", "我有两个兄弟", "wǒ yǒu liǎng ge xiōngdì", "兄弟が二人います", "kyōdai ga futari imasu"),
              w("do you have children?", "¿tienes hijos?", "tu as des enfants ?", "hast du Kinder?", "hai figli?", "você tem filhos?", "у тебя есть дети?", "你有孩子吗？", "nǐ yǒu háizi ma?", "お子さんはいますか？", "o-kosan wa imasu ka?"),
              w("my father is a teacher", "mi padre es profesor", "mon père est professeur", "mein Vater ist Lehrer", "mio padre è insegnante", "meu pai é professor", "мой отец — учитель", "我爸爸是老师", "wǒ bàba shì lǎoshī", "父は教師です", "chichi wa kyōshi desu"),
              w("I love my family", "quiero a mi familia", "j'aime ma famille", "ich liebe meine Familie", "amo la mia famiglia", "eu amo a minha família", "я люблю свою семью", "我爱我的家人", "wǒ ài wǒ de jiārén", "家族が大好きです", "kazoku ga daisuki desu"),
              w("she is my wife", "ella es mi esposa", "c'est ma femme", "das ist meine Frau", "lei è mia moglie", "ela é minha esposa", "это моя жена", "她是我的妻子", "tā shì wǒ de qīzi", "彼女は私の妻です", "kanojo wa watashi no tsuma desu"),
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
          {
            title: { en: "Six to Twelve", es: "Del seis al doce" },
            items: [
              w("six", "seis", "six", "sechs", "sei", "seis", "шесть", "六", "liù", "六", "roku"),
              w("seven", "siete", "sept", "sieben", "sette", "sete", "семь", "七", "qī", "七", "nana"),
              w("eight", "ocho", "huit", "acht", "otto", "oito", "восемь", "八", "bā", "八", "hachi"),
              w("nine", "nueve", "neuf", "neun", "nove", "nove", "девять", "九", "jiǔ", "九", "kyū"),
              w("eleven", "once", "onze", "elf", "undici", "onze", "одиннадцать", "十一", "shíyī", "十一", "jūichi"),
              w("twelve", "doce", "douze", "zwölf", "dodici", "doze", "двенадцать", "十二", "shí'èr", "十二", "jūni"),
            ],
          },
          {
            title: { en: "Bigger Numbers", es: "Números más grandes" },
            items: [
              w("fifteen", "quince", "quinze", "fünfzehn", "quindici", "quinze", "пятнадцать", "十五", "shíwǔ", "十五", "jūgo"),
              w("twenty", "veinte", "vingt", "zwanzig", "venti", "vinte", "двадцать", "二十", "èrshí", "二十", "nijū"),
              w("thirty", "treinta", "trente", "dreißig", "trenta", "trinta", "тридцать", "三十", "sānshí", "三十", "sanjū"),
              w("fifty", "cincuenta", "cinquante", "fünfzig", "cinquanta", "cinquenta", "пятьдесят", "五十", "wǔshí", "五十", "gojū"),
              w("one hundred", "cien", "cent", "hundert", "cento", "cem", "сто", "一百", "yìbǎi", "百", "hyaku"),
              w("one thousand", "mil", "mille", "tausend", "mille", "mil", "тысяча", "一千", "yìqiān", "千", "sen"),
            ],
          },
          {
            title: { en: "The Rest of the Week", es: "El resto de la semana" },
            items: [
              w("Tuesday", "el martes", "mardi", "Dienstag", "martedì", "terça-feira", "вторник", "星期二", "xīngqī'èr", "火曜日", "kayōbi"),
              w("Wednesday", "el miércoles", "mercredi", "Mittwoch", "mercoledì", "quarta-feira", "среда", "星期三", "xīngqīsān", "水曜日", "suiyōbi"),
              w("Thursday", "el jueves", "jeudi", "Donnerstag", "giovedì", "quinta-feira", "четверг", "星期四", "xīngqīsì", "木曜日", "mokuyōbi"),
              w("Friday", "el viernes", "vendredi", "Freitag", "venerdì", "sexta-feira", "пятница", "星期五", "xīngqīwǔ", "金曜日", "kin'yōbi"),
              w("Saturday", "el sábado", "samedi", "Samstag", "sabato", "sábado", "суббота", "星期六", "xīngqīliù", "土曜日", "doyōbi"),
              w("Sunday", "el domingo", "dimanche", "Sonntag", "domenica", "domingo", "воскресенье", "星期日", "xīngqīrì", "日曜日", "nichiyōbi"),
            ],
          },
          {
            title: { en: "What Time Is It?", es: "¿Qué hora es?" },
            items: [
              w("what time is it?", "¿qué hora es?", "quelle heure est-il ?", "wie spät ist es?", "che ore sono?", "que horas são?", "который час?", "现在几点？", "xiànzài jǐ diǎn?", "今何時ですか？", "ima nanji desu ka?"),
              w("it's three o'clock", "son las tres", "il est trois heures", "es ist drei Uhr", "sono le tre", "são três horas", "сейчас три часа", "现在三点", "xiànzài sān diǎn", "三時です", "sanji desu"),
              w("now", "ahora", "maintenant", "jetzt", "adesso", "agora", "сейчас", "现在", "xiànzài", "今", "ima"),
              w("hour", "la hora", "l'heure", "die Stunde", "l'ora", "a hora", "час", "小时", "xiǎoshí", "時間", "jikan"),
              w("month", "el mes", "le mois", "der Monat", "il mese", "o mês", "месяц", "月", "yuè", "月", "tsuki"),
              w("year", "el año", "l'année", "das Jahr", "l'anno", "o ano", "год", "年", "nián", "年", "toshi"),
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
          {
            title: { en: "At the Market", es: "En el mercado" },
            items: [
              w("egg", "el huevo", "l'œuf", "das Ei", "l'uovo", "o ovo", "яйцо", "鸡蛋", "jīdàn", "卵", "tamago"),
              w("chicken", "el pollo", "le poulet", "das Hähnchen", "il pollo", "o frango", "курица", "鸡肉", "jīròu", "鶏肉", "toriniku"),
              w("rice", "el arroz", "le riz", "der Reis", "il riso", "o arroz", "рис", "米饭", "mǐfàn", "ご飯", "gohan"),
              w("meat", "la carne", "la viande", "das Fleisch", "la carne", "a carne", "мясо", "肉", "ròu", "肉", "niku"),
              w("fish", "el pescado", "le poisson", "der Fisch", "il pesce", "o peixe", "рыба", "鱼", "yú", "魚", "sakana"),
              w("vegetables", "las verduras", "les légumes", "das Gemüse", "le verdure", "os legumes", "овощи", "蔬菜", "shūcài", "野菜", "yasai"),
            ],
          },
          {
            title: { en: "Fruit & Sweets", es: "Frutas y dulces" },
            items: [
              w("banana", "el plátano", "la banane", "die Banane", "la banana", "a banana", "банан", "香蕉", "xiāngjiāo", "バナナ", "banana"),
              w("orange", "la naranja", "l'orange", "die Orange", "l'arancia", "a laranja", "апельсин", "橙子", "chéngzi", "オレンジ", "orenji"),
              w("fruit", "la fruta", "le fruit", "das Obst", "la frutta", "a fruta", "фрукты", "水果", "shuǐguǒ", "果物", "kudamono"),
              w("sugar", "el azúcar", "le sucre", "der Zucker", "lo zucchero", "o açúcar", "сахар", "糖", "táng", "砂糖", "satō"),
              w("chocolate", "el chocolate", "le chocolat", "die Schokolade", "il cioccolato", "o chocolate", "шоколад", "巧克力", "qiǎokèlì", "チョコレート", "chokorēto"),
              w("cake", "el pastel", "le gâteau", "der Kuchen", "la torta", "o bolo", "торт", "蛋糕", "dàngāo", "ケーキ", "kēki"),
            ],
          },
          {
            title: { en: "Lunch Time", es: "La hora del almuerzo" },
            items: [
              w("lunch", "el almuerzo", "le déjeuner", "das Mittagessen", "il pranzo", "o almoço", "обед", "午饭", "wǔfàn", "昼ごはん", "hirugohan"),
              w("soup", "la sopa", "la soupe", "die Suppe", "la zuppa", "a sopa", "суп", "汤", "tāng", "スープ", "sūpu"),
              w("salad", "la ensalada", "la salade", "der Salat", "l'insalata", "a salada", "салат", "沙拉", "shālā", "サラダ", "sarada"),
              w("salt", "la sal", "le sel", "das Salz", "il sale", "o sal", "соль", "盐", "yán", "塩", "shio"),
              w("tea", "el té", "le thé", "der Tee", "il tè", "o chá", "чай", "茶", "chá", "お茶", "ocha"),
              w("juice", "el zumo", "le jus", "der Saft", "il succo", "o suco", "сок", "果汁", "guǒzhī", "ジュース", "jūsu"),
            ],
          },
          {
            title: { en: "Ordering Food", es: "Pedir comida" },
            items: [
              w("I'm thirsty", "tengo sed", "j'ai soif", "ich habe Durst", "ho sete", "estou com sede", "я хочу пить", "我渴了", "wǒ kě le", "のどがかわきました", "nodo ga kawakimashita"),
              w("a coffee, please", "un café, por favor", "un café, s'il vous plaît", "einen Kaffee, bitte", "un caffè, per favore", "um café, por favor", "кофе, пожалуйста", "请给我一杯咖啡", "qǐng gěi wǒ yì bēi kāfēi", "コーヒーをお願いします", "kōhī o onegaishimasu"),
              w("a glass of water, please", "un vaso de agua, por favor", "un verre d'eau, s'il vous plaît", "ein Glas Wasser, bitte", "un bicchiere d'acqua, per favore", "um copo de água, por favor", "стакан воды, пожалуйста", "请给我一杯水", "qǐng gěi wǒ yì bēi shuǐ", "水を一杯お願いします", "mizu o ippai onegaishimasu"),
              w("I don't eat meat", "no como carne", "je ne mange pas de viande", "ich esse kein Fleisch", "non mangio carne", "eu não como carne", "я не ем мясо", "我不吃肉", "wǒ bù chī ròu", "肉は食べません", "niku wa tabemasen"),
              w("what do you want to eat?", "¿qué quieres comer?", "qu'est-ce que tu veux manger ?", "was möchtest du essen?", "cosa vuoi mangiare?", "o que você quer comer?", "что ты хочешь съесть?", "你想吃什么？", "nǐ xiǎng chī shénme?", "何を食べたいですか？", "nani o tabetai desu ka?"),
              w("do you have bread?", "¿tienes pan?", "tu as du pain ?", "hast du Brot?", "hai del pane?", "você tem pão?", "у тебя есть хлеб?", "你有面包吗？", "nǐ yǒu miànbāo ma?", "パンはありますか？", "pan wa arimasu ka?"),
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
          {
            title: { en: "More Colors", es: "Más colores" },
            items: [
              w("pink", "rosa", "rose", "rosa", "rosa", "rosa", "розовый", "粉色", "fěnsè", "ピンク", "pinku"),
              w("brown", "marrón", "marron", "braun", "marrone", "marrom", "коричневый", "棕色", "zōngsè", "茶色", "chairo"),
              w("gray", "gris", "gris", "grau", "grigio", "cinza", "серый", "灰色", "huīsè", "灰色", "haiiro"),
              w("purple", "morado", "violet", "lila", "viola", "roxo", "фиолетовый", "紫色", "zǐsè", "紫", "murasaki"),
              w("light blue", "azul claro", "bleu clair", "hellblau", "azzurro", "azul-claro", "голубой", "浅蓝色", "qiǎnlánsè", "水色", "mizuiro"),
              w("dark blue", "azul oscuro", "bleu foncé", "dunkelblau", "blu scuro", "azul-escuro", "тёмно-синий", "深蓝色", "shēnlánsè", "紺色", "kon'iro"),
            ],
          },
          {
            title: { en: "Rooms & Furniture", es: "Cuartos y muebles" },
            items: [
              w("kitchen", "la cocina", "la cuisine", "die Küche", "la cucina", "a cozinha", "кухня", "厨房", "chúfáng", "台所", "daidokoro"),
              w("bathroom", "el baño", "la salle de bain", "das Badezimmer", "il bagno", "o banheiro", "ванная", "浴室", "yùshì", "浴室", "yokushitsu"),
              w("bedroom", "el dormitorio", "la chambre", "das Schlafzimmer", "la camera da letto", "o quarto", "спальня", "卧室", "wòshì", "寝室", "shinshitsu"),
              w("bed", "la cama", "le lit", "das Bett", "il letto", "a cama", "кровать", "床", "chuáng", "ベッド", "beddo"),
              w("chair", "la silla", "la chaise", "der Stuhl", "la sedia", "a cadeira", "стул", "椅子", "yǐzi", "いす", "isu"),
              w("window", "la ventana", "la fenêtre", "das Fenster", "la finestra", "a janela", "окно", "窗户", "chuānghu", "窓", "mado"),
            ],
          },
          {
            title: { en: "Clothes", es: "Ropa" },
            items: [
              w("shirt", "la camisa", "la chemise", "das Hemd", "la camicia", "a camisa", "рубашка", "衬衫", "chènshān", "シャツ", "shatsu"),
              w("shoes", "los zapatos", "les chaussures", "die Schuhe", "le scarpe", "os sapatos", "обувь", "鞋子", "xiézi", "靴", "kutsu"),
              w("pants", "los pantalones", "le pantalon", "die Hose", "i pantaloni", "a calça", "брюки", "裤子", "kùzi", "ズボン", "zubon"),
              w("dress", "el vestido", "la robe", "das Kleid", "il vestito", "o vestido", "платье", "连衣裙", "liányīqún", "ワンピース", "wanpīsu"),
              w("coat", "el abrigo", "le manteau", "der Mantel", "il cappotto", "o casaco", "пальто", "大衣", "dàyī", "コート", "kōto"),
              w("hat", "el sombrero", "le chapeau", "der Hut", "il cappello", "o chapéu", "шляпа", "帽子", "màozi", "帽子", "bōshi"),
            ],
          },
          {
            title: { en: "Animals, Big & Small", es: "Animales grandes y pequeños" },
            items: [
              w("dog", "el perro", "le chien", "der Hund", "il cane", "o cachorro", "собака", "狗", "gǒu", "犬", "inu"),
              w("cat", "el gato", "le chat", "die Katze", "il gatto", "o gato", "кошка", "猫", "māo", "猫", "neko"),
              w("bird", "el pájaro", "l'oiseau", "der Vogel", "l'uccello", "o pássaro", "птица", "鸟", "niǎo", "鳥", "tori"),
              w("horse", "el caballo", "le cheval", "das Pferd", "il cavallo", "o cavalo", "лошадь", "马", "mǎ", "馬", "uma"),
              w("big", "grande", "grand", "groß", "grande", "grande", "большой", "大", "dà", "大きい", "ōkii"),
              w("small", "pequeño", "petit", "klein", "piccolo", "pequeno", "маленький", "小", "xiǎo", "小さい", "chiisai"),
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
          {
            title: { en: "Every Day", es: "Todos los días" },
            items: [
              w("to go", "ir", "aller", "gehen", "andare", "ir", "идти", "去", "qù", "行く", "iku"),
              w("to come", "venir", "venir", "kommen", "venire", "vir", "приходить", "来", "lái", "来る", "kuru"),
              w("to live", "vivir", "vivre", "leben", "vivere", "viver", "жить", "住", "zhù", "住む", "sumu"),
              w("to cook", "cocinar", "cuisiner", "kochen", "cucinare", "cozinhar", "готовить", "做饭", "zuòfàn", "料理する", "ryōri suru"),
              w("to walk", "caminar", "marcher", "zu Fuß gehen", "camminare", "caminhar", "ходить пешком", "走路", "zǒulù", "歩く", "aruku"),
              w("to listen", "escuchar", "écouter", "zuhören", "ascoltare", "escutar", "слушать", "听", "tīng", "聞く", "kiku"),
            ],
          },
          {
            title: { en: "Useful Verbs", es: "Verbos útiles" },
            items: [
              w("to see", "ver", "voir", "sehen", "vedere", "ver", "видеть", "看见", "kànjiàn", "見る", "miru"),
              w("to do", "hacer", "faire", "machen", "fare", "fazer", "делать", "做", "zuò", "する", "suru"),
              w("to give", "dar", "donner", "geben", "dare", "dar", "давать", "给", "gěi", "あげる", "ageru"),
              w("to open", "abrir", "ouvrir", "öffnen", "aprire", "abrir", "открывать", "打开", "dǎkāi", "開ける", "akeru"),
              w("to close", "cerrar", "fermer", "schließen", "chiudere", "fechar", "закрывать", "关", "guān", "閉める", "shimeru"),
              w("to help", "ayudar", "aider", "helfen", "aiutare", "ajudar", "помогать", "帮助", "bāngzhù", "手伝う", "tetsudau"),
            ],
          },
          {
            title: { en: "I Can, I Need", es: "Puedo y necesito" },
            items: [
              w("I need", "necesito", "j'ai besoin de", "ich brauche", "ho bisogno di", "eu preciso de", "мне нужно", "我需要", "wǒ xūyào", "必要です", "hitsuyō desu"),
              w("I can", "puedo", "je peux", "ich kann", "posso", "eu posso", "я могу", "我可以", "wǒ kěyǐ", "できます", "dekimasu"),
              w("I can't", "no puedo", "je ne peux pas", "ich kann nicht", "non posso", "eu não posso", "я не могу", "我不能", "wǒ bù néng", "できません", "dekimasen"),
              w("I know", "lo sé", "je sais", "ich weiß", "lo so", "eu sei", "я знаю", "我知道", "wǒ zhīdào", "知っています", "shitte imasu"),
              w("I don't know", "no lo sé", "je ne sais pas", "ich weiß nicht", "non lo so", "eu não sei", "я не знаю", "我不知道", "wǒ bù zhīdào", "知りません", "shirimasen"),
              w("I don't like it", "no me gusta", "je n'aime pas ça", "das mag ich nicht", "non mi piace", "eu não gosto disso", "мне это не нравится", "我不喜欢", "wǒ bù xǐhuan", "好きではありません", "suki dewa arimasen"),
            ],
          },
          {
            title: { en: "Asking for Help", es: "Pedir ayuda" },
            items: [
              w("can you help me?", "¿puedes ayudarme?", "tu peux m'aider ?", "kannst du mir helfen?", "puoi aiutarmi?", "você pode me ajudar?", "ты можешь мне помочь?", "你能帮我吗？", "nǐ néng bāng wǒ ma?", "手伝ってくれますか？", "tetsudatte kuremasu ka?"),
              w("can you repeat that?", "¿puedes repetirlo?", "tu peux répéter ?", "kannst du das wiederholen?", "puoi ripetere?", "você pode repetir?", "можешь повторить?", "你能再说一遍吗？", "nǐ néng zài shuō yí biàn ma?", "もう一度言ってくれますか？", "mō ichido itte kuremasu ka?"),
              w("more slowly, please", "más despacio, por favor", "plus lentement, s'il vous plaît", "langsamer, bitte", "più lentamente, per favore", "mais devagar, por favor", "медленнее, пожалуйста", "请慢一点", "qǐng màn yìdiǎn", "もっとゆっくりお願いします", "motto yukkuri onegaishimasu"),
              w("what does it mean?", "¿qué significa?", "qu'est-ce que ça veut dire ?", "was bedeutet das?", "che cosa significa?", "o que significa?", "что это значит?", "这是什么意思？", "zhè shì shénme yìsi?", "どういう意味ですか？", "dō iu imi desu ka?"),
              w("how do you say…?", "¿cómo se dice…?", "comment dit-on… ?", "wie sagt man…?", "come si dice…?", "como se diz…?", "как сказать…?", "…怎么说？", "… zěnme shuō?", "…は何と言いますか？", "… wa nan to iimasu ka?"),
              w("let's go", "vamos", "allons-y", "los geht's", "andiamo", "vamos", "пойдём", "我们走吧", "wǒmen zǒu ba", "行きましょう", "ikimashō"),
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
