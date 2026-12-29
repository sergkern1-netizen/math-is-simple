/** День начинается в четыре утра: занятие после полуночи относится к прошедшему дню. */
const DAY_STARTS_AT = 4 * 3_600_000

/** Номер дня по местному времени. offset — сдвиг пояса в минутах, как его отдаёт getTimezoneOffset. */
export const dayNumber = (at: number, offset: number): number => Math.floor((at - offset * 60_000 - DAY_STARTS_AT) / 86_400_000)
