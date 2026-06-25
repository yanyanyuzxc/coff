/** 默认周期：上一个完整自然周（周日~周六），与门店结算口径一致。 */
export function getLastWeekDates(): { start: Date; end: Date } {
  const today = new Date();
  const dayOfWeek = today.getDay();
  const endDate = new Date(today);
  endDate.setDate(today.getDate() - dayOfWeek);
  const startDate = new Date(endDate);
  startDate.setDate(endDate.getDate() - 6);
  return { start: startDate, end: endDate };
}
