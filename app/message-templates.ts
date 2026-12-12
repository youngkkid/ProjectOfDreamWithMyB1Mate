export const messageTemplates = {
  invite: {
    label: "Приглашение",
    description: "Ссылка на подключение к боту",
    text: "Здравствуйте, {получатель}! Это {преподаватель}. Чтобы получать напоминания о занятиях в Telegram, откройте: {ссылка}",
  },
  reminder: {
    label: "Напоминание об уроке",
    description: "За 24 часа и за 2 часа до занятия",
    text: "Здравствуйте, {получатель}! Напоминаю, что {дата} в {время} — {услуга} ({ученик}). {преподаватель}",
  },
  move: {
    label: "Перенос",
    description: "После переноса занятия",
    text: "Здравствуйте, {получатель}! Занятие «{услуга}» ({ученик}) переносится на {дата} в {время}. {преподаватель}",
  },
  cancel: {
    label: "Отмена",
    description: "После отмены занятия",
    text: "Здравствуйте, {получатель}! Занятие «{услуга}» ({ученик}) {дата} в {время} отменено. {преподаватель}",
  },
  debt: {
    label: "Напоминание об оплате",
    description: "Вручную из карточки или списка должников",
    text: "Здравствуйте, {получатель}! Напоминаю, что за занятия ({ученик}) осталось оплатить {сумма}. Спасибо! {преподаватель}",
  },
} as const;

export type TemplateKey = keyof typeof messageTemplates;
export const templateSample = {
  получатель: "Ольга",
  ученик: "Маша",
  дата: "18 декабря",
  время: "16:00",
  услуга: "Английский",
  сумма: "3 000 ₽",
  преподаватель: "Анна Смирнова",
  ссылка: "Демоссылка приглашения",
};

export function renderTemplate(text: string, values: typeof templateSample) {
  const source = values.получатель === values.ученик
    ? text.replace(/\s*\(\{ученик\}\)/g, "")
    : text;
  return source.replace(/\{([^{}]+)\}/g, (whole, name: string) =>
    Object.hasOwn(values, name) ? values[name as keyof typeof values] : whole,
  );
}
