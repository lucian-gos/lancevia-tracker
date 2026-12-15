const minutesPart = (minutes: number) => String(minutes % 60).padStart(2, "0");

export function hoursAndMinutes(minutes: number) {
  return `${Math.floor(minutes / 60)}:${minutesPart(minutes)}`;
}

export function sessionLength(minutes: number) {
  return `${Math.floor(minutes / 60)}hr ${minutesPart(minutes)}m`;
}
