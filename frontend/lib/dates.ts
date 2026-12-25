// Today as YYYY-MM-DD in the person's own time zone. toISOString() uses UTC,
// which is still yesterday in India until 5:30 in the morning.
export function localDate(date = new Date()) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}
