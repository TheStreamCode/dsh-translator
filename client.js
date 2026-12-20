window.__ModuleLoader__.load({
  id: '@thestreamcode/dsh-translator',
  factory(require) {
    const React = require('react')
    const { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } = React
    const h = React.createElement

    const API_BASE = 'api/dsh-translator'
    const DEFAULT_FROM = 'zh'
    const DEFAULT_TO = 'en'
    const FALLBACK_LANGUAGES = Object.freeze([
      Object.freeze({ code: 'zh', name: 'Chinese' }),
      Object.freeze({ code: 'en', name: 'English' }),
    ])
    const LOCALE_NS = 'dsh-translator'

    // Client UI dictionaries for every locale the shipped DSH Web GUI offers.
    // The slot `locale` seat and ctx.locale.bind read this namespace.
    const MESSAGES = {
      en: {
        'title': 'Translator',
        'languages.group': 'Translation languages',
        'language.from.aria': 'Input language: {name}. Click to change.',
        'language.from.title': 'Change input language',
        'language.to.aria': 'Output language: {name}. Click to change.',
        'language.to.title': 'Change output language',
        'swap.aria': 'Swap input and output languages',
        'swap.title': 'Swap languages',
        'picker.input': 'Choose input language',
        'picker.output': 'Choose output language',
        'picker.search': 'Search languages',
        'picker.list': 'Languages',
        'picker.empty': 'No language matches "{query}".',
        'picker.unavailable': 'The full language catalog did not load. Only Chinese and English are available.',
        'picker.retry': 'Retry',
        'empty.title': 'Type in {name}.',
        'empty.text': 'The {name} translation appears here. Each message is translated on its own.',
        'history.limit': 'Rolling history limit',
        'clear': 'Clear',
        'log.label': 'Translations',
        'input.label': 'Text to translate',
        'input.placeholder': 'Write in {name}…',
        'send.label': 'Translate',
        'send.title': 'Translate',
        'stop.label': 'Stop translation',
        'stop.title': 'Stop',
        'hint.enter': 'Enter to translate · Shift+Enter for a new line',
        'hint.translating': 'Translating…',
        'hint.loading': 'Loading history…',
        'status.ready': 'Translation ready.',
        'status.stopped': 'Translation stopped.',
        'status.copied': 'Translation copied.',
        'status.copyFailed': 'Copy failed. Select the translation text to copy it.',
        'status.clearFailed': 'The history could not be cleared. Reloading the previous history.',
        'announce.input': 'Input language: {name}.',
        'announce.output': 'Output language: {name}.',
        'announce.swapped': 'Languages swapped: {from} → {to}.',
        'retry': 'Try again',
        'copy.label': 'Copy translation',
        'copy.copiedLabel': 'Translation copied',
        'copy.action': 'Copy',
        'copy.copied': 'Copied',
        'error.generic': 'Translation failed. Try again.',
        'error.connectionEnded': 'The connection ended before the translation finished.',
        'error.modelUnavailable': 'Translation failed. Check that the active model is available and try again.',
        'error.translationFailed': 'Translation failed. Check that the active model is available and try again.',
        'error.lengthLimit': 'The translation was cut off because it reached the length limit. Try a shorter text.',
        'error.emptyOutput': 'The model returned no translation. Try again.',
        'error.incomplete': 'The translation ended unexpectedly. Try again.',
        'error.bodyTooLarge': 'The request is too large.',
        'error.invalidJson': 'The request body must be JSON.',
        'error.ownerOnly': 'Translator is available only to the owner of this DSH Host.',
        'error.emptyText': 'Type something to translate.',
        'error.textTooLong': 'Text is too long (max {max} characters).',
        'error.sameLanguage': 'Choose two different languages.',
        'error.unknownSource': 'Choose a source language from the list.',
        'error.unknownTarget': 'Choose a target language from the list.',
      },
      zh: {
        'title': '翻译',
        'languages.group': '翻译语言',
        'language.from.aria': '输入语言：{name}。点击更改。',
        'language.from.title': '更改输入语言',
        'language.to.aria': '输出语言：{name}。点击更改。',
        'language.to.title': '更改输出语言',
        'swap.aria': '交换输入和输出语言',
        'swap.title': '交换语言',
        'picker.input': '选择输入语言',
        'picker.output': '选择输出语言',
        'picker.search': '搜索语言',
        'picker.list': '语言',
        'picker.empty': '没有与“{query}”匹配的语言。',
        'picker.unavailable': '完整语言目录未加载。仅中文和英语可用。',
        'picker.retry': '重试',
        'empty.title': '用{name}输入。',
        'empty.text': '{name}翻译将显示在这里。每条消息单独翻译。',
        'history.limit': '滚动历史上限',
        'clear': '清除',
        'log.label': '翻译记录',
        'input.label': '要翻译的文本',
        'input.placeholder': '用{name}书写…',
        'send.label': '翻译',
        'send.title': '翻译',
        'stop.label': '停止翻译',
        'stop.title': '停止',
        'hint.enter': 'Enter 翻译 · Shift+Enter 换行',
        'hint.translating': '正在翻译…',
        'hint.loading': '正在加载历史…',
        'status.ready': '翻译就绪。',
        'status.stopped': '翻译已停止。',
        'status.copied': '已复制翻译。',
        'status.copyFailed': '复制失败。请选中翻译文本进行复制。',
        'status.clearFailed': '无法清除历史。正在重新加载之前的历史。',
        'announce.input': '输入语言：{name}。',
        'announce.output': '输出语言：{name}。',
        'announce.swapped': '已交换语言：{from} → {to}。',
        'retry': '重试',
        'copy.label': '复制翻译',
        'copy.copiedLabel': '已复制翻译',
        'copy.action': '复制',
        'copy.copied': '已复制',
        'error.generic': '翻译失败。请重试。',
        'error.connectionEnded': '连接在翻译完成前中断。',
        'error.modelUnavailable': '翻译失败。请检查当前模型是否可用后重试。',
        'error.translationFailed': '翻译失败。请检查当前模型是否可用后重试。',
        'error.lengthLimit': '翻译已达到长度上限而被截断。请尝试更短的文本。',
        'error.emptyOutput': '模型未返回翻译。请重试。',
        'error.incomplete': '翻译意外结束。请重试。',
        'error.bodyTooLarge': '请求过大。',
        'error.invalidJson': '请求主文必须是 JSON。',
        'error.ownerOnly': '翻译仅对此 DSH Host 的所有者可用。',
        'error.emptyText': '请输入要翻译的内容。',
        'error.textTooLong': '文本过长（最多 {max} 个字符）。',
        'error.sameLanguage': '请选择两种不同的语言。',
        'error.unknownSource': '请从列表中选择源语言。',
        'error.unknownTarget': '请从列表中选择目标语言。',
      },
      ja: {
        'title': '翻訳',
        'languages.group': '翻訳言語',
        'language.from.aria': '入力言語：{name}。クリックして変更。',
        'language.from.title': '入力言語を変更',
        'language.to.aria': '出力言語：{name}。クリックして変更。',
        'language.to.title': '出力言語を変更',
        'swap.aria': '入力言語と出力言語を入れ替える',
        'swap.title': '言語を入れ替える',
        'picker.input': '入力言語を選択',
        'picker.output': '出力言語を選択',
        'picker.search': '言語を検索',
        'picker.list': '言語',
        'picker.empty': '「{query}」に一致する言語はありません。',
        'picker.unavailable': '言語カタログ全体を読み込めませんでした。中国語と英語のみ利用できます。',
        'picker.retry': '再試行',
        'empty.title': '{name}で入力してください。',
        'empty.text': '{name}の翻訳がここに表示されます。各メッセージは個別に翻訳されます。',
        'history.limit': '履歴の保持上限',
        'clear': 'クリア',
        'log.label': '翻訳履歴',
        'input.label': '翻訳するテキスト',
        'input.placeholder': '{name}で入力…',
        'send.label': '翻訳',
        'send.title': '翻訳',
        'stop.label': '翻訳を停止',
        'stop.title': '停止',
        'hint.enter': 'Enter で翻訳 · Shift+Enter で改行',
        'hint.translating': '翻訳中…',
        'hint.loading': '履歴を読み込み中…',
        'status.ready': '翻訳の準備ができました。',
        'status.stopped': '翻訳を停止しました。',
        'status.copied': '翻訳をコピーしました。',
        'status.copyFailed': 'コピーに失敗しました。翻訳テキストを選択してコピーしてください。',
        'status.clearFailed': '履歴をクリアできませんでした。前の履歴を再読み込みしています。',
        'announce.input': '入力言語：{name}。',
        'announce.output': '出力言語：{name}。',
        'announce.swapped': '言語を入れ替えました：{from} → {to}。',
        'retry': '再試行',
        'copy.label': '翻訳をコピー',
        'copy.copiedLabel': '翻訳をコピーしました',
        'copy.action': 'コピー',
        'copy.copied': 'コピー済み',
        'error.generic': '翻訳に失敗しました。もう一度お試しください。',
        'error.connectionEnded': '翻訳が完了する前に接続が切れました。',
        'error.modelUnavailable': '翻訳に失敗しました。現在のモデルが利用可能か確認して、もう一度お試しください。',
        'error.translationFailed': '翻訳に失敗しました。現在のモデルが利用可能か確認して、もう一度お試しください。',
        'error.lengthLimit': '長さの上限に達したため翻訳が途中で切れました。短いテキストをお試しください。',
        'error.emptyOutput': 'モデルから翻訳が返されませんでした。もう一度お試しください。',
        'error.incomplete': '翻訳が予期せず終了しました。もう一度お試しください。',
        'error.bodyTooLarge': 'リクエストが大きすぎます。',
        'error.invalidJson': 'リクエスト本文は JSON である必要があります。',
        'error.ownerOnly': '翻訳はこの DSH Host の所有者のみ利用できます。',
        'error.emptyText': '翻訳するテキストを入力してください。',
        'error.textTooLong': 'テキストが長すぎます（最大 {max} 文字）。',
        'error.sameLanguage': '異なる言語を 2 つ選択してください。',
        'error.unknownSource': 'リストから元の言語を選択してください。',
        'error.unknownTarget': 'リストから訳先の言語を選択してください。',
      },
      es: {
        'title': 'Traductor',
        'languages.group': 'Idiomas de traducción',
        'language.from.aria': 'Idioma de entrada: {name}. Haz clic para cambiar.',
        'language.from.title': 'Cambiar idioma de entrada',
        'language.to.aria': 'Idioma de salida: {name}. Haz clic para cambiar.',
        'language.to.title': 'Cambiar idioma de salida',
        'swap.aria': 'Intercambiar los idiomas de entrada y salida',
        'swap.title': 'Intercambiar idiomas',
        'picker.input': 'Elegir idioma de entrada',
        'picker.output': 'Elegir idioma de salida',
        'picker.search': 'Buscar idiomas',
        'picker.list': 'Idiomas',
        'picker.empty': 'Ningún idioma coincide con «{query}».',
        'picker.unavailable': 'No se cargó el catálogo completo de idiomas. Solo están disponibles chino e inglés.',
        'picker.retry': 'Reintentar',
        'empty.title': 'Escribe en {name}.',
        'empty.text': 'La traducción al {name} aparecerá aquí. Cada mensaje se traduce de forma independiente.',
        'history.limit': 'Límite del historial rotativo',
        'clear': 'Borrar',
        'log.label': 'Traducciones',
        'input.label': 'Texto para traducir',
        'input.placeholder': 'Escribe en {name}…',
        'send.label': 'Traducir',
        'send.title': 'Traducir',
        'stop.label': 'Detener traducción',
        'stop.title': 'Detener',
        'hint.enter': 'Intro para traducir · Mayús+Intro para una nueva línea',
        'hint.translating': 'Traduciendo…',
        'hint.loading': 'Cargando historial…',
        'status.ready': 'Traducción lista.',
        'status.stopped': 'Traducción detenida.',
        'status.copied': 'Traducción copiada.',
        'status.copyFailed': 'No se pudo copiar. Selecciona el texto de la traducción para copiarlo.',
        'status.clearFailed': 'No se pudo borrar el historial. Se está volviendo a cargar el historial anterior.',
        'announce.input': 'Idioma de entrada: {name}.',
        'announce.output': 'Idioma de salida: {name}.',
        'announce.swapped': 'Idiomas intercambiados: {from} → {to}.',
        'retry': 'Reintentar',
        'copy.label': 'Copiar traducción',
        'copy.copiedLabel': 'Traducción copiada',
        'copy.action': 'Copiar',
        'copy.copied': 'Copiado',
        'error.generic': 'La traducción falló. Inténtalo de nuevo.',
        'error.connectionEnded': 'La conexión terminó antes de que finalizara la traducción.',
        'error.modelUnavailable': 'La traducción falló. Comprueba que el modelo activo esté disponible e inténtalo de nuevo.',
        'error.translationFailed': 'La traducción falló. Comprueba que el modelo activo esté disponible e inténtalo de nuevo.',
        'error.lengthLimit': 'La traducción se cortó al alcanzar el límite de longitud. Prueba con un texto más corto.',
        'error.emptyOutput': 'El modelo no devolvió ninguna traducción. Inténtalo de nuevo.',
        'error.incomplete': 'La traducción terminó inesperadamente. Inténtalo de nuevo.',
        'error.bodyTooLarge': 'La solicitud es demasiado grande.',
        'error.invalidJson': 'El cuerpo de la solicitud debe ser JSON.',
        'error.ownerOnly': 'El traductor solo está disponible para el propietario de este DSH Host.',
        'error.emptyText': 'Escribe algo que traducir.',
        'error.textTooLong': 'El texto es demasiado largo (máximo {max} caracteres).',
        'error.sameLanguage': 'Elige dos idiomas diferentes.',
        'error.unknownSource': 'Elige un idioma de origen de la lista.',
        'error.unknownTarget': 'Elige un idioma de destino de la lista.',
      },
      fr: {
        'title': 'Traducteur',
        'languages.group': 'Langues de traduction',
        'language.from.aria': 'Langue d’entrée : {name}. Cliquez pour modifier.',
        'language.from.title': 'Modifier la langue d’entrée',
        'language.to.aria': 'Langue de sortie : {name}. Cliquez pour modifier.',
        'language.to.title': 'Modifier la langue de sortie',
        'swap.aria': 'Inverser les langues d’entrée et de sortie',
        'swap.title': 'Inverser les langues',
        'picker.input': 'Choisir la langue d’entrée',
        'picker.output': 'Choisir la langue de sortie',
        'picker.search': 'Rechercher des langues',
        'picker.list': 'Langues',
        'picker.empty': 'Aucune langue ne correspond à « {query} ».',
        'picker.unavailable': 'Le catalogue complet des langues n’a pas été chargé. Seuls le chinois et l’anglais sont disponibles.',
        'picker.retry': 'Réessayer',
        'empty.title': 'Saisissez du texte en {name}.',
        'empty.text': 'La traduction en {name} apparaîtra ici. Chaque message est traduit séparément.',
        'history.limit': 'Limite de l’historique glissant',
        'clear': 'Effacer',
        'log.label': 'Traductions',
        'input.label': 'Texte à traduire',
        'input.placeholder': 'Écrire en {name}…',
        'send.label': 'Traduire',
        'send.title': 'Traduire',
        'stop.label': 'Arrêter la traduction',
        'stop.title': 'Arrêter',
        'hint.enter': 'Entrée pour traduire · Maj+Entrée pour un saut de ligne',
        'hint.translating': 'Traduction…',
        'hint.loading': 'Chargement de l’historique…',
        'status.ready': 'Traduction prête.',
        'status.stopped': 'Traduction arrêtée.',
        'status.copied': 'Traduction copiée.',
        'status.copyFailed': 'Échec de la copie. Sélectionnez le texte de la traduction pour le copier.',
        'status.clearFailed': 'Impossible d’effacer l’historique. Rechargement de l’historique précédent.',
        'announce.input': 'Langue d’entrée : {name}.',
        'announce.output': 'Langue de sortie : {name}.',
        'announce.swapped': 'Langues inversées : {from} → {to}.',
        'retry': 'Réessayer',
        'copy.label': 'Copier la traduction',
        'copy.copiedLabel': 'Traduction copiée',
        'copy.action': 'Copier',
        'copy.copied': 'Copié',
        'error.generic': 'La traduction a échoué. Réessayez.',
        'error.connectionEnded': 'La connexion s’est terminée avant la fin de la traduction.',
        'error.modelUnavailable': 'La traduction a échoué. Vérifiez que le modèle actif est disponible, puis réessayez.',
        'error.translationFailed': 'La traduction a échoué. Vérifiez que le modèle actif est disponible, puis réessayez.',
        'error.lengthLimit': 'La traduction a été coupée car elle a atteint la limite de longueur. Essayez un texte plus court.',
        'error.emptyOutput': 'Le modèle n’a renvoyé aucune traduction. Réessayez.',
        'error.incomplete': 'La traduction s’est terminée de façon inattendue. Réessayez.',
        'error.bodyTooLarge': 'La requête est trop volumineuse.',
        'error.invalidJson': 'Le corps de la requête doit être du JSON.',
        'error.ownerOnly': 'Le traducteur est réservé au propriétaire de cet hôte DSH.',
        'error.emptyText': 'Saisissez du texte à traduire.',
        'error.textTooLong': 'Le texte est trop long (maximum {max} caractères).',
        'error.sameLanguage': 'Choisissez deux langues différentes.',
        'error.unknownSource': 'Choisissez une langue source dans la liste.',
        'error.unknownTarget': 'Choisissez une langue cible dans la liste.',
      },
      de: {
        'title': 'Übersetzer',
        'languages.group': 'Übersetzungssprachen',
        'language.from.aria': 'Eingabesprache: {name}. Zum Ändern klicken.',
        'language.from.title': 'Eingabesprache ändern',
        'language.to.aria': 'Ausgabesprache: {name}. Zum Ändern klicken.',
        'language.to.title': 'Ausgabesprache ändern',
        'swap.aria': 'Eingabe- und Ausgabesprache tauschen',
        'swap.title': 'Sprachen tauschen',
        'picker.input': 'Eingabesprache wählen',
        'picker.output': 'Ausgabesprache wählen',
        'picker.search': 'Sprachen suchen',
        'picker.list': 'Sprachen',
        'picker.empty': 'Keine Sprache passt zu „{query}“.',
        'picker.unavailable': 'Der vollständige Sprachkatalog wurde nicht geladen. Nur Chinesisch und Englisch sind verfügbar.',
        'picker.retry': 'Erneut versuchen',
        'empty.title': 'Gib auf {name} ein.',
        'empty.text': 'Die Übersetzung ins {name} erscheint hier. Jede Nachricht wird einzeln übersetzt.',
        'history.limit': 'Limit des rollierenden Verlaufs',
        'clear': 'Leeren',
        'log.label': 'Übersetzungen',
        'input.label': 'Zu übersetzender Text',
        'input.placeholder': 'Auf {name} schreiben…',
        'send.label': 'Übersetzen',
        'send.title': 'Übersetzen',
        'stop.label': 'Übersetzung stoppen',
        'stop.title': 'Stoppen',
        'hint.enter': 'Eingabe zum Übersetzen · Umschalt+Eingabe für eine neue Zeile',
        'hint.translating': 'Wird übersetzt…',
        'hint.loading': 'Verlauf wird geladen…',
        'status.ready': 'Übersetzung bereit.',
        'status.stopped': 'Übersetzung gestoppt.',
        'status.copied': 'Übersetzung kopiert.',
        'status.copyFailed': 'Kopieren fehlgeschlagen. Wähle den Übersetzungstext aus, um ihn zu kopieren.',
        'status.clearFailed': 'Der Verlauf konnte nicht geleert werden. Der vorherige Verlauf wird neu geladen.',
        'announce.input': 'Eingabesprache: {name}.',
        'announce.output': 'Ausgabesprache: {name}.',
        'announce.swapped': 'Sprachen getauscht: {from} → {to}.',
        'retry': 'Erneut versuchen',
        'copy.label': 'Übersetzung kopieren',
        'copy.copiedLabel': 'Übersetzung kopiert',
        'copy.action': 'Kopieren',
        'copy.copied': 'Kopiert',
        'error.generic': 'Übersetzung fehlgeschlagen. Versuche es erneut.',
        'error.connectionEnded': 'Die Verbindung wurde beendet, bevor die Übersetzung fertig war.',
        'error.modelUnavailable': 'Übersetzung fehlgeschlagen. Prüfe, ob das aktive Modell verfügbar ist, und versuche es erneut.',
        'error.translationFailed': 'Übersetzung fehlgeschlagen. Prüfe, ob das aktive Modell verfügbar ist, und versuche es erneut.',
        'error.lengthLimit': 'Die Übersetzung wurde gekürzt, weil das Längenlimit erreicht wurde. Versuche es mit einem kürzeren Text.',
        'error.emptyOutput': 'Das Modell hat keine Übersetzung zurückgegeben. Versuche es erneut.',
        'error.incomplete': 'Die Übersetzung wurde unerwartet beendet. Versuche es erneut.',
        'error.bodyTooLarge': 'Die Anfrage ist zu groß.',
        'error.invalidJson': 'Der Anfragetext muss JSON sein.',
        'error.ownerOnly': 'Der Übersetzer ist nur für den Eigentümer dieses DSH-Hosts verfügbar.',
        'error.emptyText': 'Gib etwas zum Übersetzen ein.',
        'error.textTooLong': 'Der Text ist zu lang (maximal {max} Zeichen).',
        'error.sameLanguage': 'Wähle zwei verschiedene Sprachen.',
        'error.unknownSource': 'Wähle eine Ausgangssprache aus der Liste.',
        'error.unknownTarget': 'Wähle eine Zielsprache aus der Liste.',
      },
      ru: {
        'title': 'Переводчик',
        'languages.group': 'Языки перевода',
        'language.from.aria': 'Язык ввода: {name}. Нажмите, чтобы изменить.',
        'language.from.title': 'Изменить язык ввода',
        'language.to.aria': 'Язык вывода: {name}. Нажмите, чтобы изменить.',
        'language.to.title': 'Изменить язык вывода',
        'swap.aria': 'Поменять языки ввода и вывода местами',
        'swap.title': 'Поменять языки',
        'picker.input': 'Выберите язык ввода',
        'picker.output': 'Выберите язык вывода',
        'picker.search': 'Поиск языков',
        'picker.list': 'Языки',
        'picker.empty': 'Нет языков, соответствующих «{query}».',
        'picker.unavailable': 'Полный каталог языков не загрузился. Доступны только китайский и английский.',
        'picker.retry': 'Повторить',
        'empty.title': 'Введите текст на языке «{name}».',
        'empty.text': 'Здесь появится перевод на языке «{name}». Каждое сообщение переводится отдельно.',
        'history.limit': 'Лимит хранимой истории',
        'clear': 'Очистить',
        'log.label': 'Переводы',
        'input.label': 'Текст для перевода',
        'input.placeholder': 'Введите текст на языке «{name}»…',
        'send.label': 'Перевести',
        'send.title': 'Перевести',
        'stop.label': 'Остановить перевод',
        'stop.title': 'Остановить',
        'hint.enter': 'Enter — перевести · Shift+Enter — новая строка',
        'hint.translating': 'Перевод…',
        'hint.loading': 'Загрузка истории…',
        'status.ready': 'Перевод готов.',
        'status.stopped': 'Перевод остановлен.',
        'status.copied': 'Перевод скопирован.',
        'status.copyFailed': 'Не удалось скопировать. Выделите текст перевода, чтобы скопировать его.',
        'status.clearFailed': 'Не удалось очистить историю. Загружается предыдущая история.',
        'announce.input': 'Язык ввода: {name}.',
        'announce.output': 'Язык вывода: {name}.',
        'announce.swapped': 'Языки поменяны местами: {from} → {to}.',
        'retry': 'Повторить',
        'copy.label': 'Скопировать перевод',
        'copy.copiedLabel': 'Перевод скопирован',
        'copy.action': 'Копировать',
        'copy.copied': 'Скопировано',
        'error.generic': 'Не удалось перевести. Попробуйте ещё раз.',
        'error.connectionEnded': 'Соединение прервалось до завершения перевода.',
        'error.modelUnavailable': 'Не удалось перевести. Проверьте, доступна ли активная модель, и попробуйте ещё раз.',
        'error.translationFailed': 'Не удалось перевести. Проверьте, доступна ли активная модель, и попробуйте ещё раз.',
        'error.lengthLimit': 'Перевод обрезан из-за достижения лимита длины. Попробуйте более короткий текст.',
        'error.emptyOutput': 'Модель не вернула перевод. Попробуйте ещё раз.',
        'error.incomplete': 'Перевод завершился неожиданно. Попробуйте ещё раз.',
        'error.bodyTooLarge': 'Запрос слишком большой.',
        'error.invalidJson': 'Тело запроса должно быть JSON.',
        'error.ownerOnly': 'Переводчик доступен только владельцу этого DSH Host.',
        'error.emptyText': 'Введите текст для перевода.',
        'error.textTooLong': 'Текст слишком длинный (максимум {max} символов).',
        'error.sameLanguage': 'Выберите два разных языка.',
        'error.unknownSource': 'Выберите исходный язык из списка.',
        'error.unknownTarget': 'Выберите целевой язык из списка.',
      },
      pt: {
        'title': 'Tradutor',
        'languages.group': 'Idiomas de tradução',
        'language.from.aria': 'Idioma de entrada: {name}. Clique para alterar.',
        'language.from.title': 'Alterar idioma de entrada',
        'language.to.aria': 'Idioma de saída: {name}. Clique para alterar.',
        'language.to.title': 'Alterar idioma de saída',
        'swap.aria': 'Trocar os idiomas de entrada e saída',
        'swap.title': 'Trocar idiomas',
        'picker.input': 'Escolher idioma de entrada',
        'picker.output': 'Escolher idioma de saída',
        'picker.search': 'Pesquisar idiomas',
        'picker.list': 'Idiomas',
        'picker.empty': 'Nenhum idioma corresponde a “{query}”.',
        'picker.unavailable': 'O catálogo completo de idiomas não foi carregado. Apenas chinês e inglês estão disponíveis.',
        'picker.retry': 'Tentar novamente',
        'empty.title': 'Digite em {name}.',
        'empty.text': 'A tradução para {name} aparece aqui. Cada mensagem é traduzida separadamente.',
        'history.limit': 'Limite do histórico contínuo',
        'clear': 'Limpar',
        'log.label': 'Traduções',
        'input.label': 'Texto para traduzir',
        'input.placeholder': 'Escreva em {name}…',
        'send.label': 'Traduzir',
        'send.title': 'Traduzir',
        'stop.label': 'Parar tradução',
        'stop.title': 'Parar',
        'hint.enter': 'Enter para traduzir · Shift+Enter para uma nova linha',
        'hint.translating': 'Traduzindo…',
        'hint.loading': 'Carregando histórico…',
        'status.ready': 'Tradução pronta.',
        'status.stopped': 'Tradução interrompida.',
        'status.copied': 'Tradução copiada.',
        'status.copyFailed': 'Falha ao copiar. Selecione o texto da tradução para copiá-lo.',
        'status.clearFailed': 'Não foi possível limpar o histórico. Recarregando o histórico anterior.',
        'announce.input': 'Idioma de entrada: {name}.',
        'announce.output': 'Idioma de saída: {name}.',
        'announce.swapped': 'Idiomas trocados: {from} → {to}.',
        'retry': 'Tentar novamente',
        'copy.label': 'Copiar tradução',
        'copy.copiedLabel': 'Tradução copiada',
        'copy.action': 'Copiar',
        'copy.copied': 'Copiado',
        'error.generic': 'A tradução falhou. Tente novamente.',
        'error.connectionEnded': 'A conexão terminou antes de a tradução ser concluída.',
        'error.modelUnavailable': 'A tradução falhou. Verifique se o modelo ativo está disponível e tente novamente.',
        'error.translationFailed': 'A tradução falhou. Verifique se o modelo ativo está disponível e tente novamente.',
        'error.lengthLimit': 'A tradução foi cortada porque atingiu o limite de comprimento. Tente um texto mais curto.',
        'error.emptyOutput': 'O modelo não retornou uma tradução. Tente novamente.',
        'error.incomplete': 'A tradução terminou inesperadamente. Tente novamente.',
        'error.bodyTooLarge': 'A solicitação é muito grande.',
        'error.invalidJson': 'O corpo da solicitação deve ser JSON.',
        'error.ownerOnly': 'O tradutor está disponível apenas para o proprietário deste DSH Host.',
        'error.emptyText': 'Digite algo para traduzir.',
        'error.textTooLong': 'O texto é muito longo (máximo de {max} caracteres).',
        'error.sameLanguage': 'Escolha dois idiomas diferentes.',
        'error.unknownSource': 'Escolha um idioma de origem na lista.',
        'error.unknownTarget': 'Escolha um idioma de destino na lista.',
      },
    }

    /** Map a server or stream error code to a localized message. */
    function errorMessageFor(failure, t, fallback) {
      const code = failure && typeof failure === 'object' ? (failure.error ?? failure.code) : undefined
      const key = typeof code === 'string' ? ERROR_KEYS[code] : undefined
      if (key === undefined) {
        return failure && typeof failure.message === 'string' && failure.message.length > 0
          ? failure.message
          : fallback
      }
      if (code === 'text-too-long') {
        if (typeof failure.limit === 'number') return t(key, { max: failure.limit })
        return typeof failure.message === 'string' && failure.message.length > 0 ? failure.message : t(key)
      }
      if (code === 'unknown-language') {
        if (failure.field === 'to') return t('error.unknownTarget')
        if (failure.field === 'from') return t('error.unknownSource')
        return typeof failure.message === 'string' && failure.message.length > 0 ? failure.message : t('error.unknownSource')
      }
      return t(key)
    }

    const ERROR_KEYS = {
      'empty-text': 'error.emptyText',
      'text-too-long': 'error.textTooLong',
      'unknown-language': 'error.unknownSource',
      'same-language': 'error.sameLanguage',
      'body-too-large': 'error.bodyTooLarge',
      'invalid-json': 'error.invalidJson',
      'owner-only': 'error.ownerOnly',
      'model-unavailable': 'error.modelUnavailable',
      'translation-failed': 'error.translationFailed',
      'length-limit': 'error.lengthLimit',
      'empty-output': 'error.emptyOutput',
      'incomplete': 'error.incomplete',
    }

    /** True while an IME is committing text, including browsers reporting keyCode 229. */
    function isComposingKey(event) {
      return event.nativeEvent?.isComposing === true
        || event.keyCode === 229
        || event.nativeEvent?.keyCode === 229
    }

    function apiUrl(endpoint) {
      try {
        return new URL(`${API_BASE}/${endpoint}`, document.baseURI).toString()
      } catch {
        return `/${API_BASE}/${endpoint}`
      }
    }

    function normalizeSearch(value) {
      try {
        return String(value).normalize('NFKD').replace(/\p{M}+/gu, '').toLowerCase()
      } catch {
        return String(value).toLowerCase()
      }
    }

    const CSS = `
.dt-page {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-base);
  font-family: inherit;
  font-size: 14px;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}
.dt-page * { box-sizing: border-box; }
.dt-header {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  width: 100%;
  max-width: 780px;
  margin: 0 auto;
  padding: 26px 32px 14px;
}
.dt-header-title { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 10px; min-width: 0; }
.dt-title { margin: 0; font-size: 16px; font-weight: 600; letter-spacing: -0.015em; line-height: 1.2; }
.dt-language-pair { display: inline-flex; align-items: center; flex-wrap: wrap; gap: 1px; min-width: 0; }
.dt-language-wrap { position: relative; display: inline-flex; min-width: 0; }
.dt-language {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  max-width: 230px;
  padding: 4px 7px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.25;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color .15s ease;
}
.dt-language:hover, .dt-language[aria-expanded='true'] { background: var(--dsw-alias-interactive-bg-hover); }
.dt-language-caret { flex: none; color: var(--dsw-alias-label-secondary); font-size: 10px; line-height: 1; }
.dt-swap {
  display: grid;
  place-items: center;
  flex: none;
  width: 26px;
  height: 26px;
  padding: 0;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 16px;
  line-height: 1;
  cursor: pointer;
  transition: color .15s ease, background-color .15s ease;
}
.dt-swap:hover:not(:disabled) { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-interactive-bg-hover); }
.dt-swap:disabled { opacity: .35; cursor: default; }
.dt-picker {
  position: absolute;
  z-index: 40;
  top: calc(100% + 6px);
  left: 0;
  display: flex;
  flex-direction: column;
  width: 300px;
  max-width: calc(100vw - 36px);
  max-height: calc(100vh - 16px);
  overflow: hidden;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 12px;
  background: var(--dsw-alias-bg-layer-1);
}
.dt-picker-backdrop { position: fixed; inset: 0; z-index: 39; background: transparent; }
.dt-picker-search {
  width: 100%;
  flex: none;
  padding: 11px 13px;
  border: none;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
  border-radius: 0;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 13px;
  outline: none;
}
.dt-picker-search::placeholder { color: var(--dsw-alias-label-secondary); }
.dt-picker-list { margin: 0; padding: 5px; list-style: none; min-height: 0; max-height: 292px; overflow-y: auto; }
.dt-language-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  padding: 7px 9px;
  border: none;
  border-radius: 7px;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 13px;
  line-height: 1.35;
  text-align: left;
  cursor: pointer;
}
.dt-language-option.active { background: var(--dsw-alias-interactive-bg-hover); }
.dt-language-option[aria-selected='true'] .dt-language-code { color: var(--dsw-alias-state-business-primary); }
.dt-language-code { flex: none; color: var(--dsw-alias-label-secondary); font-size: 11px; }
.dt-picker-empty { margin: 0; padding: 16px 13px; color: var(--dsw-alias-label-secondary); font-size: 12.5px; }
.dt-picker-note { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 8px; margin: 0; padding: 8px 12px; border-top: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 1.45; }
.dt-picker-retry { border: none; border-radius: 6px; padding: 3px 7px; background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 11.5px; text-decoration: underline; cursor: pointer; }
.dt-picker-retry:hover { background: var(--dsw-alias-interactive-bg-hover); }
.dt-header-actions { display: flex; align-items: center; gap: 4px; flex: none; }
.dt-count { padding-right: 6px; color: var(--dsw-alias-label-secondary); font-size: 12px; font-variant-numeric: tabular-nums; }
.dt-clear, .dt-copy, .dt-retry {
  font: inherit;
  cursor: pointer;
  border: none;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  border-radius: 8px;
  transition: color .15s ease, background-color .15s ease;
}
.dt-clear { font-size: 12.5px; padding: 5px 10px; }
.dt-clear:hover, .dt-copy:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-interactive-bg-hover); }
.dt-clear:focus-visible, .dt-copy:focus-visible, .dt-retry:focus-visible, .dt-send:focus-visible,
.dt-language:focus-visible, .dt-swap:focus-visible, .dt-language-option:focus-visible, .dt-picker-search:focus-visible,
.dt-picker-retry:focus-visible {
  outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
}
.dt-scroll { flex: 1; min-height: 0; overflow-y: auto; overflow-x: hidden; }
.dt-column {
  display: flex;
  flex-direction: column;
  gap: 36px;
  width: 100%;
  max-width: 780px;
  margin: 0 auto;
  padding: 14px 32px 36px;
}
.dt-exchange { display: flex; flex-direction: column; gap: 10px; }
.dt-exchange-direction { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 1.4; }
.dt-source {
  margin: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 14.5px;
  line-height: 1.55;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.dt-result { display: flex; align-items: flex-start; gap: 16px; }
.dt-translation {
  flex: 1;
  min-width: 0;
  margin: 0;
  color: var(--dsw-alias-label-primary);
  font-size: 21px;
  font-weight: 450;
  line-height: 1.5;
  letter-spacing: -0.005em;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.dt-copy { flex: none; margin-top: 6px; padding: 4px 9px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.dt-caret {
  display: inline-block;
  width: 2px;
  height: 1.05em;
  margin-left: 3px;
  vertical-align: -0.16em;
  border-radius: 1px;
  background: var(--dsw-alias-brand-primary);
  animation: dt-blink 1.05s linear infinite;
}
@keyframes dt-blink {
  0%, 49% { opacity: 1; }
  50%, 100% { opacity: 0; }
}
.dt-error { display: flex; align-items: center; flex-wrap: wrap; gap: 12px; }
.dt-error-text { margin: 0; color: var(--dsw-alias-state-error-primary); font-size: 14px; line-height: 1.5; }
.dt-retry {
  font-size: 12.5px;
  padding: 5px 10px;
  border: 1px solid var(--dsw-alias-border-l1);
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-layer-1);
}
.dt-retry:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
.dt-retry:disabled { opacity: .45; cursor: default; }
.dt-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100%;
  padding: 24px 32px 104px;
  text-align: center;
}
.dt-emblem { display: flex; align-items: center; gap: 16px; margin-bottom: 28px; line-height: 1; user-select: none; }
.dt-emblem-lead, .dt-emblem-trail {
  font-size: clamp(42px, 6.4vw, 68px);
  font-weight: 600;
  line-height: 0.9;
  letter-spacing: -0.045em;
}
.dt-emblem-lead { color: var(--dsw-alias-label-primary); }
.dt-emblem-trail { color: var(--dsw-alias-label-tertiary); }
.dt-emblem-arrow { width: clamp(40px, 5.4vw, 60px); height: auto; color: var(--dsw-alias-brand-primary); }
.dt-empty-title { margin: 0 0 8px; color: var(--dsw-alias-label-primary); font-size: 15px; font-weight: 500; }
.dt-empty-text { margin: 0; max-width: 36ch; color: var(--dsw-alias-label-secondary); font-size: 13.5px; line-height: 1.6; }
.dt-composer-wrap { flex: none; width: 100%; max-width: 780px; margin: 0 auto; padding: 0 32px 22px; }
.dt-composer {
  display: flex;
  align-items: flex-end;
  gap: 10px;
  padding: 9px 10px 9px 18px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 24px;
  background: var(--dsw-alias-bg-layer-1);
  transition: border-color .15s ease;
}
.dt-composer:focus-within { border-color: var(--dsw-alias-state-business-primary); }
.dt-input {
  flex: 1;
  min-width: 0;
  max-height: 168px;
  padding: 5px 0;
  overflow-y: auto;
  resize: none;
  border: none;
  outline: none;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 15px;
  line-height: 1.55;
}
.dt-input::placeholder { color: var(--dsw-alias-label-secondary); opacity: 1; }
.dt-send {
  flex: none;
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: var(--dsw-alias-button-info-fill);
  color: var(--dsw-alias-label-on-color);
  cursor: pointer;
  transition: background-color .15s ease, opacity .15s ease;
}
.dt-send:hover:not(:disabled) { background: var(--dsw-alias-button-info-hover); }
.dt-send:disabled { opacity: .32; cursor: default; }
.dt-hint { margin: 9px 0 0; text-align: center; color: var(--dsw-alias-label-secondary); font-size: 12px; }
.dt-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}
[data-platform='darwin'] .dt-header { padding-top: calc(26px + var(--dsh-frame-top-clearance, 0px)); }
@media (max-width: 640px) {
  .dt-header { padding: 18px 16px 10px; }
  .dt-column { gap: 28px; padding: 10px 16px 28px; }
  .dt-translation { font-size: 19px; }
  .dt-composer-wrap { padding: 0 16px 14px; }
  .dt-header { flex-wrap: wrap; row-gap: 10px; }
  .dt-header-title { flex-basis: 100%; }
  .dt-header-actions { margin-left: auto; }
  [data-platform='darwin'] .dt-header { padding-top: calc(18px + var(--dsh-frame-top-clearance, 0px)); }
}
@media (pointer: coarse) {
  .dt-input { font-size: 16px; }
  .dt-send { width: 40px; height: 40px; }
  .dt-language, .dt-swap { min-height: 36px; }
  .dt-clear, .dt-copy, .dt-retry { min-height: 36px; padding-top: 8px; padding-bottom: 8px; }
}
@media (prefers-reduced-motion: reduce) {
  .dt-caret { animation: none; }
  .dt-send, .dt-clear, .dt-copy, .dt-retry, .dt-composer, .dt-language, .dt-swap { transition: none; }
}
`

    function TranslatorIcon({ size }) {
      const edge = typeof size === 'number' ? size : 18
      return h('svg', {
        width: edge,
        height: edge,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
      },
        h('path', { d: 'M4.5 9h14M15 5.5 18.5 9 15 12.5' }),
        h('path', { d: 'M19.5 15h-14M9 11.5 5.5 15 9 18.5' }),
      )
    }

    function SendIcon() {
      return h('svg', {
        width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
      }, h('path', { d: 'M12 19V5M6 11l6-6 6 6' }))
    }

    function StopIcon() {
      return h('svg', { width: 16, height: 16, viewBox: '0 0 24 24', 'aria-hidden': true },
        h('rect', { x: 6.5, y: 6.5, width: 11, height: 11, rx: 2.4, fill: 'currentColor' }),
      )
    }

    function LanguagePicker({
      side,
      currentCode,
      languages,
      onChoose,
      onClose,
      anchorRef,
      catalogUnavailable = false,
      onRetryLanguages,
      t,
    }) {
      const [query, setQuery] = useState('')
      const [activeCode, setActiveCode] = useState(currentCode)
      const [placement, setPlacement] = useState(null)
      const searchRef = useRef(null)
      const listRef = useRef(null)
      const dialogRef = useRef(null)
      const normalizedQuery = normalizeSearch(query.trim())
      const filtered = languages.filter((language) => (
        normalizedQuery.length === 0
        || normalizeSearch(language.name).includes(normalizedQuery)
        || language.code.toLowerCase().includes(normalizedQuery)
      ))
      const selectedIndex = filtered.findIndex((language) => language.code === activeCode)
      const active = selectedIndex >= 0
        ? selectedIndex
        : (filtered.length > 0 ? 0 : -1)

      useEffect(() => {
        try { searchRef.current?.focus() } catch { /* The picker may have closed. */ }
      }, [])

      useLayoutEffect(() => {
        const anchor = anchorRef?.current
        if (!anchor) return undefined
        const place = () => {
          const rect = anchor.getBoundingClientRect()
          const width = Math.min(300, Math.max(0, window.innerWidth - 16))
          const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8))
          const panel = dialogRef.current
          const height = panel ? panel.offsetHeight : 0
          let top = rect.bottom + 6
          if (height > 0 && top + height > window.innerHeight - 8) {
            top = Math.max(8, rect.top - height - 6)
          }
          setPlacement({ left, top, width })
        }
        place()
        window.addEventListener('resize', place)
        return () => window.removeEventListener('resize', place)
      }, [anchorRef, filtered.length])

      useEffect(() => {
        const el = listRef.current?.querySelector('[data-active="true"]')
        if (el && typeof el.scrollIntoView === 'function') el.scrollIntoView({ block: 'nearest' })
      }, [active, query])

      const changeQuery = useCallback((event) => {
        setQuery(event.target.value)
        setActiveCode('')
      }, [])

      const onKeyDown = useCallback((event) => {
        if (isComposingKey(event)) return
        if (event.key === 'Escape') {
          event.preventDefault()
          onClose()
          return
        }
        if (event.key === 'Tab') {
          const dialog = dialogRef.current
          if (!dialog) return
          const focusable = [...dialog.querySelectorAll('input:not([disabled]), button:not([disabled]):not([tabindex="-1"])')]
          if (focusable.length === 0) return
          event.preventDefault()
          const index = focusable.indexOf(document.activeElement)
          const next = event.shiftKey
            ? focusable[(index <= 0 ? focusable.length : index) - 1]
            : focusable[(index + 1) % focusable.length]
          next?.focus()
          return
        }
        if (event.target !== searchRef.current || filtered.length === 0) return
        if (event.key === 'ArrowDown') {
          event.preventDefault()
          setActiveCode(filtered[(active + 1) % filtered.length].code)
        } else if (event.key === 'ArrowUp') {
          event.preventDefault()
          setActiveCode(filtered[(active - 1 + filtered.length) % filtered.length].code)
        } else if (event.key === 'Enter') {
          event.preventDefault()
          if (filtered[active]) onChoose(filtered[active])
        }
      }, [active, filtered, onChoose, onClose])

      return h('div', { className: 'dt-picker-layer' },
        h('div', { className: 'dt-picker-backdrop', onClick: onClose }),
        h('div', {
          ref: dialogRef,
          className: 'dt-picker',
          style: placement === null
            ? { visibility: 'hidden' }
            : { position: 'fixed', left: `${placement.left}px`, top: `${placement.top}px`, width: `${placement.width}px`, maxWidth: 'none', right: 'auto', bottom: 'auto' },
          role: 'dialog',
          'aria-modal': 'true',
          'aria-label': t(side === 'from' ? 'picker.input' : 'picker.output'),
          onKeyDown,
        },
          h('input', {
            ref: searchRef,
            className: 'dt-picker-search',
            type: 'search',
            role: 'combobox',
            value: query,
            onChange: changeQuery,
            placeholder: t('picker.search'),
            'aria-label': t('picker.search'),
            'aria-controls': 'dt-language-listbox',
            'aria-expanded': true,
            'aria-autocomplete': 'list',
            'aria-haspopup': 'listbox',
            'aria-activedescendant': active >= 0 ? `dt-language-option-${active}` : undefined,
            autoComplete: 'off',
            spellCheck: false,
          }),
          h('div', {
            ref: listRef,
            id: 'dt-language-listbox',
            className: 'dt-picker-list',
            role: 'listbox',
            'aria-label': t('picker.list'),
          },
            filtered.length === 0
              ? h('p', { className: 'dt-picker-empty' }, t('picker.empty', { query: query.trim() }))
              : filtered.map((language, index) => h('button', {
                  key: language.code,
                  id: `dt-language-option-${index}`,
                  type: 'button',
                  role: 'option',
                  tabIndex: -1,
                  'aria-selected': language.code === currentCode,
                  'data-active': index === active ? 'true' : 'false',
                  className: `dt-language-option${index === active ? ' active' : ''}`,
                  onMouseEnter: () => setActiveCode(language.code),
                  onClick: () => onChoose(language),
                },
                  h('span', null, language.name),
                  h('span', { className: 'dt-language-code' }, language.code.toUpperCase()),
            )),
          ),
          catalogUnavailable && typeof onRetryLanguages === 'function'
            ? h('div', { className: 'dt-picker-note', role: 'status' },
                h('span', null, t('picker.unavailable')),
                h('button', { type: 'button', className: 'dt-picker-retry', onClick: onRetryLanguages }, t('picker.retry')),
              )
            : null,
        ),
      )
    }

    function EmptyState({ sourceLanguage, targetLanguage, t }) {
      return h('div', { className: 'dt-empty' },
        h('div', { className: 'dt-emblem', 'aria-hidden': true },
          h('span', { className: 'dt-emblem-lead' }, sourceLanguage.code.toUpperCase()),
          h('svg', {
            className: 'dt-emblem-arrow', viewBox: '0 0 72 24', fill: 'none', stroke: 'currentColor',
            strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round',
          }, h('path', { d: 'M6 12h60M59 5l7 7-7 7' })),
          h('span', { className: 'dt-emblem-trail' }, targetLanguage.code.toUpperCase()),
        ),
        h('p', { className: 'dt-empty-title' }, t('empty.title', { name: sourceLanguage.name })),
        h('p', { className: 'dt-empty-text' }, t('empty.text', { name: targetLanguage.name })),
      )
    }

    function Exchange({ item, copied, onCopy, onRetry, retryDisabled, languageName, t }) {
      const streaming = item.status === 'streaming'
      const failed = item.status === 'error'
      return h('article', { className: 'dt-exchange', 'aria-busy': streaming ? 'true' : undefined },
        h('p', { className: 'dt-exchange-direction' }, `${languageName(item.from)} → ${languageName(item.to)}`),
        h('p', { className: 'dt-source', dir: 'auto', lang: item.from }, item.source),
        failed
          ? h('div', { className: 'dt-error', role: 'alert' },
              h('p', { className: 'dt-error-text' }, item.error || t('error.generic')),
              h('button', {
                type: 'button',
                className: 'dt-retry',
                disabled: retryDisabled === true,
                onClick: () => onRetry(item),
              }, t('retry')),
            )
          : h('div', { className: 'dt-result' },
              h('p', { className: 'dt-translation', dir: 'auto', lang: item.to },
                item.translation,
                streaming ? h('span', { className: 'dt-caret', 'aria-hidden': true }) : null,
              ),
              !streaming
                ? h('button', {
                    type: 'button',
                    className: 'dt-copy',
                    'aria-label': copied ? t('copy.copiedLabel') : t('copy.label'),
                    onClick: () => onCopy(item),
                  }, copied ? t('copy.copied') : t('copy.action'))
                : null,
            ),
      )
    }

    function TranslatorPage({ t }) {
      const [items, setItems] = useState([])
      const [draft, setDraft] = useState('')
      const [maxHistory, setMaxHistory] = useState(20)
      const [activeId, setActiveId] = useState(null)
      const [copiedId, setCopiedId] = useState(null)
      const [announcement, setAnnouncement] = useState('')
      const [languages, setLanguages] = useState(FALLBACK_LANGUAGES)
      const [fromCode, setFromCode] = useState(DEFAULT_FROM)
      const [toCode, setToCode] = useState(DEFAULT_TO)
      const [pickerSide, setPickerSide] = useState(null)
      const [languageCatalogError, setLanguageCatalogError] = useState(false)
      const [languageReloadKey, setLanguageReloadKey] = useState(0)
      const [historyReady, setHistoryReady] = useState(false)
      const abortRef = useRef(null)
      const abortIntentRef = useRef(null)
      const mountedRef = useRef(true)
      const scrollRef = useRef(null)
      const inputRef = useRef(null)
      const fromButtonRef = useRef(null)
      const toButtonRef = useRef(null)
      const stickRef = useRef(true)
      const copyTimerRef = useRef(null)
      const maxHistoryRef = useRef(20)
      const historyTouchedRef = useRef(false)
      const historyReadyRef = useRef(false)

      useEffect(() => {
        mountedRef.current = true
        let alive = true
        fetch(apiUrl('history'), { headers: { accept: 'application/json' } })
          .then((response) => (response.ok ? response.json() : null))
          .then((data) => {
            if (!alive || !data || data.ok !== true || !Array.isArray(data.history)) return
            if (typeof data.maxHistory === 'number' && data.maxHistory > 0) {
              maxHistoryRef.current = data.maxHistory
              setMaxHistory(data.maxHistory)
            }
            if (!historyTouchedRef.current) {
                setItems(data.history.map((entry) => ({
                  ...entry,
                  status: 'done',
                  from: typeof entry.from === 'string' ? entry.from : DEFAULT_FROM,
                  to: typeof entry.to === 'string' ? entry.to : DEFAULT_TO,
                })))
            }
          })
          .catch(() => {})
          .finally(() => {
            if (!alive) return
            historyReadyRef.current = true
            setHistoryReady(true)
          })
        return () => {
          alive = false
          mountedRef.current = false
          abortIntentRef.current = 'unmount'
          abortRef.current?.abort()
          if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
        }
      }, [])

      useEffect(() => {
        let alive = true
        setLanguageCatalogError(false)
        fetch(apiUrl('languages'), { headers: { accept: 'application/json' } })
          .then((response) => {
            if (!response.ok) throw new Error('The language catalog request failed.')
            return response.json()
          })
          .then((data) => {
            if (!data || data.ok !== true || !Array.isArray(data.languages)) throw new Error('The language catalog response is invalid.')
            const clean = data.languages
              .filter((language) => language && typeof language.code === 'string' && typeof language.name === 'string')
              .map((language) => ({ code: language.code, name: language.name }))
            if (clean.length === 0) throw new Error('The language catalog is empty.')
            if (alive) setLanguages(clean)
          })
          .catch(() => {
            if (alive) setLanguageCatalogError(true)
          })
        return () => { alive = false }
      }, [languageReloadKey])

      const retryLanguages = useCallback(() => {
        setLanguageReloadKey((value) => value + 1)
      }, [])

      useLayoutEffect(() => {
        if (!stickRef.current) return
        const el = scrollRef.current
        if (el) el.scrollTop = el.scrollHeight
      }, [items])

      useLayoutEffect(() => {
        const el = inputRef.current
        if (!el) return
        el.style.height = 'auto'
        el.style.height = `${Math.min(el.scrollHeight, 168)}px`
      }, [draft])

      const handleScroll = useCallback(() => {
        const el = scrollRef.current
        if (!el) return
        stickRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80
      }, [])

      const languageByCode = useMemo(() => new Map(languages.map((language) => [language.code, language])), [languages])
      const pickerLanguages = useMemo(() => [...languages].sort((a, b) => a.name.localeCompare(b.name, 'en')), [languages])
      const languageName = useCallback((code) => languageByCode.get(code)?.name ?? String(code ?? '').toUpperCase(), [languageByCode])
      const sourceLanguage = languageByCode.get(fromCode) ?? { code: fromCode, name: fromCode.toUpperCase() }
      const targetLanguage = languageByCode.get(toCode) ?? { code: toCode, name: toCode.toUpperCase() }

      const send = useCallback(async (rawText, sourceCode, targetCode) => {
        const text = typeof rawText === 'string' ? rawText : ''
        if (text.trim().length === 0 || abortRef.current !== null || !historyReadyRef.current) return
        historyTouchedRef.current = true
        const controller = new AbortController()
        abortRef.current = controller
        abortIntentRef.current = null
        const id = `pending-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
        stickRef.current = true
        setActiveId(id)
        setAnnouncement('')
        setDraft('')
        setItems((previous) => [...previous, {
          id, source: text, translation: '', createdAt: Date.now(), status: 'streaming',
          from: sourceCode, to: targetCode,
        }])
        try {
          const response = await fetch(apiUrl('translate'), {
            method: 'POST',
            headers: { 'content-type': 'application/json', accept: 'application/x-ndjson' },
            body: JSON.stringify({ text, from: sourceCode, to: targetCode }),
            signal: controller.signal,
          })
          if (!response.ok || response.body === null) {
            let message = t('error.generic')
            try {
              const failure = await response.json()
              message = errorMessageFor(failure, t, message)
            } catch {
              // Keep the generic message for non-JSON failures.
            }
            throw new Error(message)
          }
          const reader = response.body.getReader()
          const decoder = new TextDecoder()
          let buffer = ''
          let completed = false
          while (!completed) {
            const { value, done } = await reader.read()
            if (done) break
            buffer += decoder.decode(value, { stream: true })
            let newline = buffer.indexOf('\n')
            while (newline !== -1) {
              const line = buffer.slice(0, newline).trim()
              buffer = buffer.slice(newline + 1)
              newline = buffer.indexOf('\n')
              if (line === '') continue
              let event
              try {
                event = JSON.parse(line)
              } catch {
                continue
              }
              if (event.type === 'delta' && typeof event.text === 'string') {
                const delta = event.text
                if (mountedRef.current) {
                  setItems((previous) => previous.map((item) => (
                    item.id === id ? { ...item, translation: item.translation + delta } : item
                  )))
                }
              } else if (event.type === 'done' && event.exchange) {
                completed = true
                const exchange = event.exchange
                const hasLimit = typeof event.maxHistory === 'number' && event.maxHistory > 0
                const limit = hasLimit ? event.maxHistory : maxHistoryRef.current
                if (mountedRef.current) {
                  if (hasLimit) {
                    maxHistoryRef.current = event.maxHistory
                    setMaxHistory(event.maxHistory)
                  }
                  setItems((previous) => {
                    const next = previous.map((item) => (
                      item.id === id
                        ? {
                            id: exchange.id,
                            source: exchange.source,
                            translation: exchange.translation,
                            createdAt: exchange.createdAt,
                            status: 'done',
                            from: typeof exchange.from === 'string' ? exchange.from : sourceCode,
                            to: typeof exchange.to === 'string' ? exchange.to : targetCode,
                          }
                        : item
                    ))
                    let overflow = next.filter((item) => item.status === 'done').length - limit
                    if (overflow <= 0) return next
                    return next.filter((item) => {
                      if (item.status !== 'done') return true
                      if (overflow > 0) {
                        overflow -= 1
                        return false
                      }
                      return true
                    })
                  })
                  setAnnouncement(t('status.ready'))
                }
              } else if (event.type === 'error') {
                completed = true
                throw new Error(errorMessageFor(event, t, t('error.generic')))
              }
            }
          }
          if (!completed) throw new Error(t('error.connectionEnded'))
        } catch (error) {
          if (controller.signal.aborted) {
            if (abortIntentRef.current === 'stop' && mountedRef.current) {
              setItems((previous) => previous.filter((item) => item.id !== id))
              setDraft((current) => (current === '' ? text : `${text}\n${current}`))
              setAnnouncement(t('status.stopped'))
              window.requestAnimationFrame(() => {
                try { inputRef.current?.focus() } catch { /* The page may have unmounted. */ }
              })
            }
            return
          }
          if (mountedRef.current) {
            const message = error instanceof Error && error.message ? error.message : t('error.generic')
            setItems((previous) => previous.map((item) => (
              item.id === id ? { ...item, status: 'error', error: message } : item
            )))
          }
        } finally {
          if (abortRef.current === controller) abortRef.current = null
          if (mountedRef.current) setActiveId((current) => (current === id ? null : current))
        }
      }, [t])

      const retry = useCallback((item) => {
        setItems((previous) => previous.filter((entry) => entry.id !== item.id))
        setAnnouncement('')
        window.requestAnimationFrame(() => {
          try { inputRef.current?.focus() } catch { /* The page may have unmounted. */ }
        })
        void send(item.source, item.from ?? DEFAULT_FROM, item.to ?? DEFAULT_TO)
      }, [send])

      const finishPicker = useCallback((side) => {
        setPickerSide(null)
        window.requestAnimationFrame(() => {
          const target = side === 'from' ? fromButtonRef.current : toButtonRef.current
          try { target?.focus() } catch { /* The page may have unmounted. */ }
        })
      }, [])

      const openPicker = useCallback((side) => setPickerSide(side), [])

      const chooseLanguage = useCallback((side, language) => {
        if (!language || typeof language.code !== 'string') return
        if (side === 'from') {
          if (language.code === toCode) {
            setFromCode(toCode)
            setToCode(fromCode)
            setAnnouncement(t('announce.swapped', { from: language.name, to: languageName(fromCode) }))
          } else {
            setFromCode(language.code)
            setAnnouncement(t('announce.input', { name: language.name }))
          }
        } else if (language.code === fromCode) {
          setFromCode(toCode)
          setToCode(fromCode)
          setAnnouncement(t('announce.swapped', { from: languageName(toCode), to: language.name }))
        } else {
          setToCode(language.code)
          setAnnouncement(t('announce.output', { name: language.name }))
        }
        finishPicker(side)
      }, [finishPicker, fromCode, languageName, t, toCode])

      const swapLanguages = useCallback(() => {
        if (fromCode === toCode) return
        const previousFrom = fromCode
        const previousTo = toCode
        setFromCode(previousTo)
        setToCode(previousFrom)
        setAnnouncement(t('announce.swapped', { from: languageName(previousTo), to: languageName(previousFrom) }))
      }, [fromCode, languageName, t, toCode])

      const stop = useCallback(() => {
        if (abortRef.current === null) return
        abortIntentRef.current = 'stop'
        abortRef.current.abort()
      }, [])

      const clear = useCallback(() => {
        if (abortRef.current !== null) {
          abortIntentRef.current = 'clear'
          abortRef.current.abort()
        }
        historyTouchedRef.current = true
        setItems([])
        setAnnouncement('')
        stickRef.current = true
        window.requestAnimationFrame(() => {
          try { inputRef.current?.focus() } catch { /* The page may have unmounted. */ }
        })
        fetch(apiUrl('history'), { method: 'DELETE' })
          .then((response) => {
            if (!response.ok) throw new Error('The history could not be cleared.')
          })
          .catch(() => {
            if (!mountedRef.current) return
            setAnnouncement(t('status.clearFailed'))
            fetch(apiUrl('history'), { headers: { accept: 'application/json' } })
              .then((response) => (response.ok ? response.json() : null))
              .then((data) => {
                if (!mountedRef.current || !data || data.ok !== true || !Array.isArray(data.history)) return
                setItems(data.history.map((entry) => ({
                  ...entry,
                  status: 'done',
                  from: typeof entry.from === 'string' ? entry.from : DEFAULT_FROM,
                  to: typeof entry.to === 'string' ? entry.to : DEFAULT_TO,
                })))
              })
              .catch(() => {})
          })
      }, [t])

      const copy = useCallback(async (item) => {
        try {
          await navigator.clipboard.writeText(item.translation)
          if (!mountedRef.current) return
          setCopiedId(item.id)
          setAnnouncement(t('status.copied'))
          if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
          copyTimerRef.current = window.setTimeout(() => {
            if (mountedRef.current) setCopiedId((current) => (current === item.id ? null : current))
          }, 1600)
        } catch {
          // Clipboard access may be unavailable; the translation stays selectable.
          if (mountedRef.current) setAnnouncement(t('status.copyFailed'))
        }
      }, [t])

      const submit = useCallback(() => {
        if (abortRef.current !== null) return
        void send(draft, fromCode, toCode)
      }, [draft, fromCode, send, toCode])

      const onChange = useCallback((event) => setDraft(event.target.value), [])

      const onKeyDown = useCallback((event) => {
        if (event.key !== 'Enter' || event.shiftKey || isComposingKey(event)) return
        if (abortRef.current !== null || !historyReady || draft.trim().length === 0) return
        event.preventDefault()
        void send(draft, fromCode, toCode)
      }, [draft, fromCode, historyReady, send, toCode])

      const streaming = activeId !== null
      const canSend = draft.trim().length > 0 && !streaming && historyReady
      const completedCount = items.filter((item) => item.status === 'done').length
      const languageButton = (side, language, ref) => h('div', { className: 'dt-language-wrap' },
        h('button', {
          ref,
          type: 'button',
          className: 'dt-language',
          'aria-haspopup': 'dialog',
          'aria-expanded': pickerSide === side,
          'aria-label': t(side === 'from' ? 'language.from.aria' : 'language.to.aria', { name: language.name }),
          title: t(side === 'from' ? 'language.from.title' : 'language.to.title'),
          onClick: () => openPicker(side),
        },
          language.name,
          h('span', { className: 'dt-language-caret', 'aria-hidden': true }, '▾'),
        ),
        pickerSide === side
          ? h(LanguagePicker, {
              side,
              currentCode: side === 'from' ? fromCode : toCode,
              languages: pickerLanguages,
              onChoose: (language) => chooseLanguage(side, language),
              onClose: () => finishPicker(side),
              anchorRef: ref,
              catalogUnavailable: languageCatalogError,
              onRetryLanguages: retryLanguages,
              t,
            })
          : null,
      )

      return h('section', { className: 'dt-page', 'aria-label': t('title') },
        h('style', null, CSS),
        h('header', { className: 'dt-header' },
          h('div', { className: 'dt-header-title' },
            h('h1', { className: 'dt-title' }, t('title')),
            h('div', { className: 'dt-language-pair', role: 'group', 'aria-label': t('languages.group') },
              languageButton('from', sourceLanguage, fromButtonRef),
              h('button', {
                type: 'button',
                className: 'dt-swap',
                title: t('swap.title'),
                'aria-label': t('swap.aria'),
                disabled: fromCode === toCode,
                onClick: swapLanguages,
              }, h('span', { 'aria-hidden': true }, '⇄')),
              languageButton('to', targetLanguage, toButtonRef),
            ),
          ),
          items.length > 0
            ? h('div', { className: 'dt-header-actions' },
                h('span', { className: 'dt-count', title: t('history.limit') }, `${completedCount} / ${maxHistory}`),
                h('button', { type: 'button', className: 'dt-clear', onClick: clear }, t('clear')),
              )
            : null,
        ),
        h('div', { className: 'dt-scroll', ref: scrollRef, onScroll: handleScroll },
          items.length === 0
            ? h(EmptyState, { sourceLanguage, targetLanguage, t })
            : h('div', { className: 'dt-column', role: 'log', 'aria-label': t('log.label') },
                items.map((item) => h(Exchange, {
                  key: item.id,
                  item,
                  copied: copiedId === item.id,
                  onCopy: copy,
                  onRetry: retry,
                  retryDisabled: streaming,
                  languageName,
                  t,
                })),
              ),
        ),
        h('div', { className: 'dt-composer-wrap' },
          h('div', { className: 'dt-composer' },
            h('textarea', {
              ref: inputRef,
              className: 'dt-input',
              value: draft,
              onChange,
              onKeyDown,
              dir: 'auto',
              lang: sourceLanguage.code,
              placeholder: t('input.placeholder', { name: sourceLanguage.name }),
              rows: 1,
              'aria-label': t('input.label'),
              spellCheck: false,
              autoFocus: typeof window !== 'undefined' && typeof window.matchMedia === 'function'
                ? window.matchMedia('(pointer: fine)').matches
                : true,
            }),
            streaming
              ? h('button', {
                  type: 'button', className: 'dt-send', 'aria-label': t('stop.label'), title: t('stop.title'), onClick: stop,
                }, h(StopIcon))
              : h('button', {
                  type: 'button', className: 'dt-send', 'aria-label': t('send.label'), title: t('send.title'), disabled: !canSend, onClick: submit,
                }, h(SendIcon)),
          ),
          h('p', { className: 'dt-hint' }, streaming
            ? t('hint.translating')
            : historyReady
              ? t('hint.enter')
              : t('hint.loading')),
        ),
        h('span', { className: 'dt-sr', role: 'status', 'aria-live': 'polite' }, announcement),
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(LOCALE_NS, MESSAGES), 'dsh-translator: locale dictionaries')
        const t = ctx.locale.bind(LOCALE_NS)
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: 'translator',
          order: 25,
          label: () => t('title'),
        }, TranslatorIcon))
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: 'translator',
          locale: LOCALE_NS,
        }, TranslatorPage))
      },
    }
  },
})
